"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useApolloClient, useMutation, useQuery } from "@apollo/client";
import { toast } from "sonner";
import { Trash2, X } from "lucide-react";
import { CREATE_PRODUCT, SET_PRODUCT_IMAGE, UPDATE_PRODUCT } from "@/graphql/mutations";
import { GET_CATALOG_PLATFORMS, GET_PRODUCT_GAMES } from "@/graphql/queries";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogBody, DialogFooter } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { GameCombobox } from "@/components/ui/game-combobox";
import { Input } from "@/components/ui/input";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getMutationMessage } from "@/lib/mutation-utils";
import { FORMATS, REGIONS } from "@/lib/product-labels";
import { AppImage } from "./AppImage";
import { CatalogSelectField } from "./CatalogFilterPanel";

/** A release as ProductReleaseFields selects it */
export interface ProductRelease {
  id: string;
  coverUrl?: string | null;
  platform: { id: string; slug: string; name: string };
  edition: {
    name: string;
    game: { id: string; slug: string; title: string; coverUrl?: string | null; dlcs: { id: string; name: string }[] };
  };
}

/** What the edit form starts from */
export interface EditableProduct {
  id: string;
  name: string;
  format: string;
  region: string;
  variant?: string | null;
  serial?: string | null;
  barcode?: string | null;
  platform: { id: string };
  releases: ProductRelease[];
  includedDlcs: { id: string }[];
  frontImageUrl?: string | null;
  backImageUrl?: string | null;
}

/** The saved product, as the copy step shows it */
export interface SavedProduct {
  id: string;
  name: string;
  format: string;
  region: string;
  variant: string | null;
  platform?: { id: string; slug: string; name: string };
}

interface Result {
  success: boolean;
  id?: string | null;
  error: { message: string } | null;
}

interface SearchGame {
  id: string;
  title: string;
  coverUrl: string | null;
  releases: ProductRelease[];
}

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PHOTO_MAX_SIDE = 1600;
// The product-images bucket's limit
const PHOTO_MAX_BYTES = 5_242_880;
const SIDES = [
  { side: "FRONT", label: "Front photo", field: "frontImageUrl" },
  { side: "BACK", label: "Back photo", field: "backImageUrl" },
] as const;
type Side = (typeof SIDES)[number]["side"];

export const releaseLabel = (release: ProductRelease) =>
  `${release.edition.game.title} · ${release.platform.name} · ${release.edition.name}`;

const encode = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn’t read that image."))), type, 0.85),
  );

// Scales a box photo down, like the profile picture, so phone photos fit the bucket's 5 MB limit
async function toPhotoBlob(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const webp = await encode(canvas, "image/webp");
  // Safari can't encode WebP and quietly hands back a PNG, which can run past the limit
  return webp.type === "image/webp" ? webp : encode(canvas, "image/jpeg");
}

/**
 * Adds a product, or edits one, with its front and back photos. It renders a
 * dialog's body and footer. onSaved runs once the product is saved, even when
 * a photo didn't upload: a toast says so and the photos can be added later.
 * Editing, each saved photo can be removed on its own, which deletes its file.
 */
export function ProductForm({
  product,
  release,
  barcode: givenBarcode,
  onSaved,
  onCancel,
  onSavingChange,
}: {
  product?: EditableProduct;
  // A new product holds this release to start with
  release?: ProductRelease;
  barcode?: string;
  onSaved: (saved: SavedProduct) => void;
  onCancel: () => void;
  // Tells the dialog around it when a save starts and ends, so it can stay open meanwhile
  onSavingChange?: (saving: boolean) => void;
}) {
  const id = useId();
  const [name, setName] = useState(product?.name ?? release?.edition.game.title ?? "");
  const [platformId, setPlatformId] = useState(product?.platform.id ?? release?.platform.id ?? "");
  const [format, setFormat] = useState(product?.format ?? "");
  const [region, setRegion] = useState(product?.region ?? "");
  const [variant, setVariant] = useState(product?.variant ?? "");
  const [serial, setSerial] = useState(product?.serial ?? "");
  const [barcode, setBarcode] = useState(product?.barcode ?? givenBarcode ?? "");
  const [releases, setReleases] = useState<ProductRelease[]>(product?.releases ?? (release ? [release] : []));
  const [dlcIds, setDlcIds] = useState<string[]>(product?.includedDlcs.map((dlc) => dlc.id) ?? []);
  // Photos are shrunk and checked when picked, so a bad one is caught before anything saves
  const [photos, setPhotos] = useState<Partial<Record<Side, Blob>>>({});
  const [photoError, setPhotoError] = useState<Partial<Record<Side, string>>>({});
  const [reading, setReading] = useState(0);
  // The saved photos, less any removed here; the side whose removal is being confirmed
  const [savedPhotos, setSavedPhotos] = useState<Partial<Record<Side, string | null>>>({
    FRONT: product?.frontImageUrl,
    BACK: product?.backImageUrl,
  });
  const [confirmingRemove, setConfirmingRemove] = useState<Side>();
  const removeRefs = useRef<Partial<Record<Side, HTMLButtonElement | null>>>({});
  // The button that opened the confirm is out of reach, so focus moves to its Cancel
  const keepRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (confirmingRemove) keepRef.current?.focus();
  }, [confirmingRemove]);
  const [busy, setBusy] = useState(false);
  const saving = (value: boolean) => {
    setBusy(value);
    onSavingChange?.(value);
  };

  // Release picker: a game by title, then one of its releases
  const [pickedGame, setPickedGame] = useState<SearchGame & { platform: { name: string } }>();
  const [pickedReleaseId, setPickedReleaseId] = useState("");
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  const { data: gamesData, loading: gamesLoading } = useQuery<{ games: { edges: { node: SearchGame }[] } }>(
    GET_PRODUCT_GAMES,
    { variables: { search: term }, skip: term === "" },
  );
  // The picker shows each game's platforms under its title
  const found =
    term === ""
      ? []
      : (gamesData?.games.edges ?? []).map(({ node }) => ({
          ...node,
          platform: { name: [...new Set(node.releases.map((r) => r.platform.name))].join(", ") },
        }));
  const addable = pickedGame?.releases.filter((r) => !releases.some((chosen) => chosen.id === r.id)) ?? [];

  const { data: platformsData } = useQuery<{
    platforms: { id: string; slug: string; name: string; hasReleases: boolean }[];
  }>(GET_CATALOG_PLATFORMS);
  // The list /products filters by, so every product can be found there. Devices
  // with no releases of their own (MiSTer, Steam Deck) play games but don't sell them.
  const platforms = (platformsData?.platforms ?? []).filter((platform) => platform.hasReleases);

  // Only DLC of the chosen releases' games can be included
  const dlcOptions = [...new Map(releases.flatMap((r) => r.edition.game.dlcs).map((dlc) => [dlc.id, dlc])).values()];

  const { cache } = useApolloClient();
  const [createProduct] = useMutation<{ createProduct: Result }>(CREATE_PRODUCT);
  const [updateProduct] = useMutation<{ updateProduct: Result }>(UPDATE_PRODUCT);
  const [setProductImage] = useMutation<{ setProductImage: Result }>(SET_PRODUCT_IMAGE);

  // One side at a time: setProductImage clears the folder of every file it isn't
  // saving, so a second upload saved after it would already be gone
  const savePhotos = async (productId: string) => {
    let saved = true;
    for (const { side } of SIDES) {
      const blob = photos[side];
      if (!blob) continue;
      try {
        const extension = blob.type === "image/webp" ? "webp" : "jpg";
        const path = `${productId}/${side.toLowerCase()}-${crypto.randomUUID()}.${extension}`;
        const { error } = await getSupabaseBrowserClient()
          .storage.from("product-images")
          .upload(path, blob, { contentType: blob.type });
        if (error) throw new Error(error.message);
        const { data } = await setProductImage({ variables: { productId, side, path } });
        if (!data?.setProductImage.success) throw new Error(getMutationMessage(data?.setProductImage.error));
      } catch {
        saved = false;
      }
    }
    return saved;
  };

  const save = async () => {
    const input = {
      name: name.trim(),
      platformId,
      format,
      region,
      variant: variant.trim() || null,
      serial: serial.trim() || null,
      barcode: barcode.trim() || null,
      releaseIds: releases.map((r) => r.id),
      includedDlcIds: dlcIds.filter((dlcId) => dlcOptions.some((dlc) => dlc.id === dlcId)),
    };
    const failure = product ? "Couldn’t save the product." : "Couldn’t add the product.";
    saving(true);
    try {
      const result = product
        ? (await updateProduct({ variables: { id: product.id, input } })).data?.updateProduct
        : (await createProduct({ variables: { input } })).data?.createProduct;
      if (!result?.success || !result.id) {
        toast.error(result?.error?.message || failure);
        return;
      }
      // The products of its releases, and product searches, are out of date: each refetches when next shown
      for (const releaseId of new Set([...input.releaseIds, ...(product?.releases.map((r) => r.id) ?? [])])) {
        cache.evict({ id: cache.identify({ __typename: "Release", id: releaseId }), fieldName: "products" });
      }
      cache.evict({ id: "ROOT_QUERY", fieldName: "products" });
      cache.gc();
      if (!(await savePhotos(result.id))) {
        toast.error(
          product
            ? "The product was saved, but its photos didn’t upload. Try adding them again."
            : "The product was added, but its photos didn’t upload. You can add them later from the product page.",
        );
      }
      onSaved({ ...input, id: result.id, platform: platforms.find((platform) => platform.id === platformId) });
    } catch (error) {
      toast.error((error as Error).message || failure);
    } finally {
      saving(false);
    }
  };

  const pickPhoto = async (side: Side, input: HTMLInputElement) => {
    const file = input.files?.[0];
    const show = (photo?: Blob, error?: string) => {
      setPhotos((current) => ({ ...current, [side]: photo }));
      setPhotoError((current) => ({ ...current, [side]: error }));
      if (error) input.value = "";
    };
    if (!file) return show();
    if (!PHOTO_TYPES.includes(file.type)) return show(undefined, "Use a JPEG, PNG or WebP image.");
    setReading((count) => count + 1);
    try {
      const blob = await toPhotoBlob(file);
      const tooBig = blob.size > PHOTO_MAX_BYTES;
      show(
        tooBig ? undefined : blob,
        tooBig ? "That photo is still over 5 MB after shrinking it. Try a smaller one." : undefined,
      );
    } catch {
      show(undefined, "Couldn’t read that image. Try another one.");
    } finally {
      setReading((count) => count - 1);
    }
  };

  // Removing deletes the file now, not on save, so the page shows it gone even after Cancel
  const removePhoto = async (side: Side) => {
    if (!product) return;
    saving(true);
    try {
      const { data } = await setProductImage({ variables: { productId: product.id, side, path: null } });
      if (!data?.setProductImage.success) throw new Error(getMutationMessage(data?.setProductImage.error));
      const field = SIDES.find((s) => s.side === side)!.field;
      cache.modify({ id: cache.identify({ __typename: "Product", id: product.id }), fields: { [field]: () => null } });
      setSavedPhotos((current) => ({ ...current, [side]: null }));
      setConfirmingRemove(undefined);
      // The Remove button went with the photo; the side's file input stays
      document.getElementById(`${id}-${side}`)?.focus();
    } catch (error) {
      toast.error((error as Error).message || "Couldn’t remove the photo.");
    } finally {
      saving(false);
    }
  };

  const addRelease = () => {
    const picked = addable.find((r) => r.id === pickedReleaseId) ?? addable[0];
    if (!picked) return;
    setReleases((current) => [...current, picked]);
    setPickedGame(undefined);
    setPickedReleaseId("");
  };

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <DialogBody className="flex flex-col gap-5">
        <FormField label="Name" htmlFor={`${id}-name`} required>
          <Input id={`${id}-name`} value={name} required onChange={(event) => setName(event.target.value)} />
        </FormField>

        <FormField label="Platform" htmlFor={`${id}-platform`} required>
          <CatalogSelectField
            id={`${id}-platform`}
            value={platformId}
            required
            onChange={(event) => setPlatformId(event.target.value)}
          >
            <option value="">Pick a platform</option>
            {platforms.map((platform) => (
              <option key={platform.id} value={platform.id}>
                {platform.name}
              </option>
            ))}
          </CatalogSelectField>
        </FormField>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Format" htmlFor={`${id}-format`} required>
            <CatalogSelectField
              id={`${id}-format`}
              value={format}
              required
              onChange={(event) => setFormat(event.target.value)}
            >
              <option value="">Pick a format</option>
              {Object.entries(FORMATS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </CatalogSelectField>
          </FormField>
          <FormField label="Region" htmlFor={`${id}-region`} required>
            <CatalogSelectField
              id={`${id}-region`}
              value={region}
              required
              onChange={(event) => setRegion(event.target.value)}
            >
              <option value="">Pick a region</option>
              {Object.entries(REGIONS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </CatalogSelectField>
          </FormField>
        </div>

        <FormField label="Variant" htmlFor={`${id}-variant`} hint="Such as Nintendo Selects or Greatest Hits">
          <Input id={`${id}-variant`} value={variant} onChange={(event) => setVariant(event.target.value)} />
        </FormField>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Serial" htmlFor={`${id}-serial`}>
            <Input id={`${id}-serial`} value={serial} onChange={(event) => setSerial(event.target.value)} />
          </FormField>
          <FormField label="Barcode" htmlFor={`${id}-barcode`}>
            <Input
              id={`${id}-barcode`}
              inputMode="numeric"
              value={barcode}
              onChange={(event) => setBarcode(event.target.value)}
            />
          </FormField>
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 flex items-center gap-1.5 text-sm font-medium text-fg">
            Releases it holds
            <span className="text-fg-2" aria-hidden="true">
              *
            </span>
          </legend>
          {releases.length === 0 ? (
            <p className="text-sm text-fg-3">Add at least one release.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line text-sm">
              {releases.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0 text-fg">{releaseLabel(r)}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${releaseLabel(r)}`}
                    onClick={() => setReleases((current) => current.filter((chosen) => chosen.id !== r.id))}
                  >
                    <X size={14} />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <GameCombobox
            label="Add a release"
            games={pickedGame ? [pickedGame, ...found.filter((g) => g.id !== pickedGame.id)] : found}
            value={pickedGame?.id ?? ""}
            onChange={(gameId) => {
              setPickedGame(found.find((g) => g.id === gameId) ?? (gameId ? pickedGame : undefined));
              setPickedReleaseId("");
            }}
            onSearchChange={setSearch}
            loading={gamesLoading || search.trim() !== term}
            placeholder="Search for a game..."
          />
          {pickedGame &&
            (addable.length === 0 ? (
              <p className="text-sm text-fg-3">Every release of {pickedGame.title} is already here.</p>
            ) : (
              <div className="flex flex-wrap items-end gap-3">
                <FormField label="Release" htmlFor={`${id}-release`} className="min-w-0 flex-1">
                  <CatalogSelectField
                    id={`${id}-release`}
                    value={pickedReleaseId || addable[0].id}
                    onChange={(event) => setPickedReleaseId(event.target.value)}
                  >
                    {addable.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.platform.name} · {r.edition.name}
                      </option>
                    ))}
                  </CatalogSelectField>
                </FormField>
                <Button type="button" variant="secondary" onClick={addRelease}>
                  Add release
                </Button>
              </div>
            ))}
        </fieldset>

        {dlcOptions.length > 0 && (
          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2 text-sm font-medium text-fg">Included DLC</legend>
            {dlcOptions.map((dlc) => (
              <label key={dlc.id} className="flex items-center gap-3 text-sm text-fg">
                <Checkbox
                  checked={dlcIds.includes(dlc.id)}
                  onCheckedChange={(checked) =>
                    setDlcIds((current) =>
                      checked ? [...current, dlc.id] : current.filter((dlcId) => dlcId !== dlc.id),
                    )
                  }
                />
                {dlc.name}
              </label>
            ))}
          </fieldset>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          {SIDES.map(({ side, label }) => (
            <FormField key={side} label={label} htmlFor={`${id}-${side}`} error={photoError[side]}>
              {savedPhotos[side] && (
                <div className="mb-2 flex items-center gap-3">
                  <AppImage src={savedPhotos[side]} className="h-16 w-12 rounded-sm object-cover ring-1 ring-line" />
                  <Button
                    ref={(button) => {
                      removeRefs.current[side] = button;
                    }}
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => setConfirmingRemove(side)}
                  >
                    <Trash2 size={16} />
                    Remove photo<span className="sr-only">: {label}</span>
                  </Button>
                </div>
              )}
              <input
                id={`${id}-${side}`}
                type="file"
                accept={PHOTO_TYPES.join(",")}
                onChange={(event) => pickPhoto(side, event.target)}
                className="rounded-md text-sm text-fg-2 file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-line-strong file:bg-transparent file:px-3 file:py-1.5 file:text-sm file:text-fg focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              />
            </FormField>
          ))}
        </div>
      </DialogBody>

      <DialogFooter>
        {confirmingRemove ? (
          <>
            <p id={`${id}-confirm`} className="text-sm text-fg-2 sm:mr-auto sm:self-center">
              Remove the {confirmingRemove === "FRONT" ? "front" : "back"} photo? This deletes the file, and it can’t
              be undone.
            </p>
            <Button
              type="button"
              variant="secondary"
              ref={keepRef}
              aria-describedby={`${id}-confirm`}
              disabled={busy}
              onClick={() => {
                setConfirmingRemove(undefined);
                removeRefs.current[confirmingRemove]?.focus();
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              aria-describedby={`${id}-confirm`}
              loading={busy}
              onClick={() => removePhoto(confirmingRemove)}
            >
              Remove
            </Button>
          </>
        ) : (
          <>
            <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>
              {product ? "Cancel" : "Back"}
            </Button>
            <Button type="submit" loading={busy} disabled={releases.length === 0 || reading > 0}>
              {product ? "Save" : "Add product"}
            </Button>
          </>
        )}
      </DialogFooter>
    </form>
  );
}

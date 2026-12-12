"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useLazyQuery, useMutation, useQuery } from "@apollo/client";
import { toast } from "sonner";
import { BookOpen, Disc, Gift, Lock, Package, Plus, Trash2 } from "lucide-react";
import { ADD_COPY, REMOVE_COPY, UPDATE_COPY } from "@/graphql/mutations";
import { GET_COPY_RELEASE, GET_MY_COPIES, GET_PRODUCTS, GET_PRODUCT_BY_BARCODE } from "@/graphql/queries";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { SelectableButton } from "@/components/ui/selectable-button";
import { Textarea } from "@/components/ui/textarea";
import { CONDITIONS, mediumLabel, productLine } from "@/lib/product-labels";
import { CatalogSelectField } from "./CatalogFilterPanel";
import { PageSkeleton } from "./PageSkeleton";
import { ProductForm, type ProductRelease } from "./ProductForm";
import { fromDay, toDay } from "./RunDialog";

/** A product as ProductCardFields selects it, plus its releases' covers */
export interface CopyProduct {
  id: string;
  name: string;
  format?: string | null;
  region?: string | null;
  variant?: string | null;
  frontImageUrl?: string | null;
  platform?: { id: string; slug: string; name: string } | null;
  releases?: { id: string; coverUrl?: string | null }[];
}

/** A copy as CopyFields selects it */
export interface Copy {
  id: string;
  condition?: string | null;
  hasBox: boolean;
  hasDisc: boolean;
  hasManual: boolean;
  hasExtras: boolean;
  isSealed: boolean;
  purchasePrice?: number | null;
  purchasedAt?: string | null;
  notes?: string | null;
  product: CopyProduct & { releases: { id: string; coverUrl?: string | null }[] };
}

interface Result {
  success: boolean;
  copy?: Copy | null;
  error: { message: string } | null;
}

type Step = "find" | "create" | "details";

const NOTES_MAX_LENGTH = 2000;

const productRowClass =
  "flex w-full flex-col items-start rounded-sm px-2 py-2.5 text-left transition-colors duration-150 hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fg";

function ProductList({ products, onPick }: { products: CopyProduct[]; onPick: (product: CopyProduct) => void }) {
  return (
    <ul className="-mx-2 flex flex-col divide-y divide-line">
      {products.map((product) => (
        <li key={product.id}>
          <button type="button" className={productRowClass} onClick={() => onPick(product)}>
            <span className="text-sm text-fg">{product.name}</span>
            <span className="text-[13px] text-fg-3">
              {[product.platform?.name, productLine(product)].filter(Boolean).join(" · ")}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Adds a copy to the viewer's collection: find the product by barcode or
 * search (a release's own products first), add the product when it's
 * missing, then the copy's details. With product it starts at the details;
 * with copy it edits or removes that copy. Every write updates MyCopies.
 * onAdded runs after a new copy is added, before onDone. After a removal,
 * focus goes to focusAfterRemove, since the button that opened the dialog
 * went with the copy; it's tabIndex -1 or holds a tabbable element.
 */
export function AddCopyFlow({
  releaseId,
  product: givenProduct,
  copy,
  onAdded,
  onDone,
  focusAfterRemove,
}: {
  // Lists this release's products first; a new product holds it
  releaseId?: string;
  product?: CopyProduct;
  copy?: Copy;
  onAdded?: () => void;
  onDone: () => void;
  focusAfterRemove?: React.RefObject<HTMLElement | null>;
}) {
  const id = useId();
  const [step, setStep] = useState<Step>(copy || givenProduct ? "details" : "find");
  const [product, setProduct] = useState(copy?.product ?? givenProduct);
  const [newBarcode, setNewBarcode] = useState<string>();
  const [productSaving, setProductSaving] = useState(false);
  // A new step's title takes focus, so keyboard and screen reader users land on it
  const titleRef = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    titleRef.current?.focus();
  }, [step]);
  const pick = (picked: CopyProduct) => {
    setProduct(picked);
    setStep("details");
  };

  // Find: a typed barcode, or a search
  const [barcode, setBarcode] = useState("");
  const [findBarcode, barcodeLookup] = useLazyQuery<{ productByBarcode: CopyProduct | null }>(GET_PRODUCT_BY_BARCODE, {
    fetchPolicy: "network-only",
  });
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  const { data: searchData, error: searchError } = useQuery<{ products: CopyProduct[] }>(GET_PRODUCTS, {
    variables: { search: term },
    skip: term === "",
  });
  const { data: releaseData, error: releaseError } = useQuery<{
    release: (ProductRelease & { products: CopyProduct[] }) | null;
  }>(GET_COPY_RELEASE, { variables: { id: releaseId }, skip: !releaseId || step === "details" });
  const release = releaseData?.release ?? undefined;

  const lookUp = async () => {
    const code = barcode.trim();
    if (!code) return;
    const { data } = await findBarcode({ variables: { barcode: code } });
    if (data?.productByBarcode) pick(data.productByBarcode);
  };
  const looked = barcodeLookup.variables?.barcode as string | undefined;
  const barcodeMessage = barcodeLookup.loading
    ? ""
    : barcodeLookup.error
      ? "Couldn’t look up that barcode. Try again in a moment."
      : barcodeLookup.data && !barcodeLookup.data.productByBarcode
        ? `No product has the barcode ${looked} yet.`
        : "";

  // Details
  const [condition, setCondition] = useState(copy?.condition ?? "");
  const [hasDisc, setHasDisc] = useState(copy?.hasDisc ?? true);
  const [hasBox, setHasBox] = useState(copy?.hasBox ?? false);
  const [hasManual, setHasManual] = useState(copy?.hasManual ?? false);
  const [hasExtras, setHasExtras] = useState(copy?.hasExtras ?? false);
  const [isSealed, setIsSealed] = useState(copy?.isSealed ?? false);
  const [price, setPrice] = useState(copy?.purchasePrice == null ? "" : String(copy.purchasePrice));
  const [purchasedOn, setPurchasedOn] = useState(toDay(copy?.purchasedAt));
  const [notes, setNotes] = useState(copy?.notes ?? "");
  const [busy, setBusy] = useState(false);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const removedRef = useRef(false);
  // The button that opened the confirm is gone, so focus moves to its Cancel
  const keepRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (confirmingRemove) keepRef.current?.focus();
  }, [confirmingRemove]);

  const [addCopy] = useMutation<{ addCopy: Result }>(ADD_COPY, {
    // A new copy joins the top of the list, as myCollection orders it
    update: (cache, { data }) => {
      const added = data?.addCopy.copy;
      if (!data?.addCopy.success || !added) return;
      cache.updateQuery<{ myCollection: Copy[] | null }>({ query: GET_MY_COPIES }, (current) =>
        current?.myCollection ? { myCollection: [added, ...current.myCollection] } : undefined,
      );
    },
  });
  const [updateCopy] = useMutation<{ updateCopy: Result }>(UPDATE_COPY);
  const [removeCopy] = useMutation<{ removeCopy: Result }>(REMOVE_COPY, {
    update: (cache, { data }) => {
      if (!data?.removeCopy.success || !copy) return;
      cache.updateQuery<{ myCollection: Copy[] | null }>({ query: GET_MY_COPIES }, (current) =>
        current?.myCollection ? { myCollection: current.myCollection.filter((c) => c.id !== copy.id) } : undefined,
      );
    },
  });

  // A failed write shows a toast and leaves the cache as the server last said
  const attempt = async (write: () => Promise<Result | null | undefined>, failure: string) => {
    setBusy(true);
    try {
      const result = await write();
      if (result?.success) return result;
      toast.error(result?.error?.message || failure);
    } catch (error) {
      toast.error((error as Error).message || failure);
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  // A digital product has nothing to hold, so its copy has no parts
  const physical = product?.format !== "DIGITAL";
  const save = async () => {
    if (!product) return;
    const input = {
      condition: condition || null,
      hasDisc: physical && hasDisc,
      hasBox: physical && hasBox,
      hasManual: physical && hasManual,
      hasExtras: physical && hasExtras,
      isSealed: physical && isSealed,
      purchasePrice: price === "" ? null : Number(price),
      purchasedAt: fromDay(purchasedOn),
      notes: notes.trim() || null,
    };
    if (copy) {
      const saved = await attempt(
        async () => (await updateCopy({ variables: { id: copy.id, input } })).data?.updateCopy,
        "Couldn’t save the copy.",
      );
      if (saved) onDone();
    } else {
      const added = await attempt(
        async () => (await addCopy({ variables: { input: { productId: product.id, ...input } } })).data?.addCopy,
        "Couldn’t add the copy.",
      );
      if (added) {
        toast.success("Added to your collection.");
        onAdded?.();
        onDone();
      }
    }
  };

  const remove = async () => {
    if (!copy) return;
    const removed = await attempt(
      async () => (await removeCopy({ variables: { id: copy.id } })).data?.removeCopy,
      "Couldn’t remove the copy.",
    );
    if (removed) {
      removedRef.current = true;
      toast.success("Removed from your collection.");
      onDone();
    }
  };

  const parts = [
    { label: mediumLabel(product?.format), Icon: Disc, value: hasDisc, set: setHasDisc },
    { label: "Box", Icon: Package, value: hasBox, set: setHasBox },
    { label: "Manual", Icon: BookOpen, value: hasManual, set: setHasManual },
    { label: "Extras", Icon: Gift, value: hasExtras, set: setHasExtras },
  ];
  const searching = search.trim() !== "";
  const searchSettled = search.trim() === term && searchData;

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && !productSaving && onDone()}>
      <DialogContent
        className="sm:max-w-[560px]"
        finalFocus={() => (removedRef.current && focusAfterRemove?.current) || true}
      >
        <DialogHeader>
          <DialogTitle ref={titleRef} tabIndex={-1} className="outline-none">
            {step === "create" ? "Add a product" : copy ? "Edit copy" : "Add to collection"}
          </DialogTitle>
          {step === "details" && product && (
            <DialogDescription>
              {[product.name, product.platform?.name, productLine(product)].filter(Boolean).join(" · ")}
            </DialogDescription>
          )}
        </DialogHeader>

        {step === "find" && (
          <>
            <DialogBody className="flex flex-col gap-5">
              <div>
                <form
                  className="flex items-end gap-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    lookUp();
                  }}
                >
                  <FormField label="Barcode" htmlFor={`${id}-barcode`} className="min-w-0 flex-1">
                    <Input
                      id={`${id}-barcode`}
                      inputMode="numeric"
                      autoComplete="off"
                      value={barcode}
                      onChange={(event) => setBarcode(event.target.value)}
                    />
                  </FormField>
                  <Button type="submit" variant="secondary" loading={barcodeLookup.loading} disabled={!barcode.trim()}>
                    Find
                  </Button>
                </form>
                <p role="status" className="text-sm text-fg-2 [&:not(:empty)]:mt-2">
                  {barcodeMessage}
                </p>
                {barcodeMessage && looked && !barcodeLookup.error && (
                  <Button
                    variant="link"
                    className="mt-1 h-auto p-0"
                    onClick={() => {
                      setNewBarcode(looked);
                      setStep("create");
                    }}
                  >
                    Add it as a new product
                  </Button>
                )}
              </div>

              <FormField label="Search products" htmlFor={`${id}-search`}>
                <Input
                  id={`${id}-search`}
                  type="search"
                  autoComplete="off"
                  placeholder="Name or serial"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </FormField>

              {searching ? (
                searchError ? (
                  <p className="text-sm text-fg-2">Couldn’t search the products. Try again in a moment.</p>
                ) : !searchSettled ? (
                  <PageSkeleton variant="rows" header={false} count={3} label="Searching products" />
                ) : searchData.products.length === 0 ? (
                  <p className="text-sm text-fg-2">No products match “{term}”.</p>
                ) : (
                  <ProductList products={searchData.products} onPick={pick} />
                )
              ) : (
                releaseId &&
                (releaseError ? (
                  <p className="text-sm text-fg-2">Couldn’t load this release’s products. Try a search instead.</p>
                ) : !release ? (
                  <PageSkeleton variant="rows" header={false} count={3} label="Loading products" />
                ) : release.products.length === 0 ? (
                  <p className="text-sm text-fg-2">
                    No products of {release.edition.game.title} on {release.platform.name} yet.
                  </p>
                ) : (
                  <section aria-labelledby={`${id}-release-products`}>
                    <h3 id={`${id}-release-products`} className="mb-1 text-sm text-fg-2">
                      {release.edition.game.title} on {release.platform.name}
                    </h3>
                    <ProductList products={release.products} onPick={pick} />
                  </section>
                ))
              )}
            </DialogBody>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                className="sm:mr-auto"
                // A release's details prefill the new product, so wait for them
                disabled={Boolean(releaseId) && !release && !releaseError}
                onClick={() => {
                  setNewBarcode(undefined);
                  setStep("create");
                }}
              >
                <Plus size={16} />
                Add a new product
              </Button>
              <Button type="button" variant="secondary" onClick={onDone}>
                Cancel
              </Button>
            </DialogFooter>
          </>
        )}

        {step === "create" && (
          <ProductForm
            release={release}
            barcode={newBarcode}
            onSaved={pick}
            onCancel={() => setStep("find")}
            onSavingChange={setProductSaving}
          />
        )}

        {step === "details" && product && (
          <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <DialogBody className="flex flex-col gap-5">
              {physical && (
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 text-sm font-medium text-fg">What you have</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {parts.map(({ label, Icon, value, set }) => (
                      <SelectableButton
                        key={label}
                        selected={value}
                        onClick={() => set(!value)}
                        icon={<Icon size={16} />}
                      >
                        {label}
                      </SelectableButton>
                    ))}
                  </div>
                  <SelectableButton
                    selected={isSealed}
                    onClick={() => setIsSealed(!isSealed)}
                    icon={<Lock size={16} />}
                  >
                    Sealed
                  </SelectableButton>
                </fieldset>
              )}

              <FormField label="Condition" htmlFor={`${id}-condition`}>
                <CatalogSelectField
                  id={`${id}-condition`}
                  value={condition}
                  onChange={(event) => setCondition(event.target.value)}
                >
                  <option value="">Not set</option>
                  {Object.entries(CONDITIONS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </CatalogSelectField>
              </FormField>

              <div className="grid gap-5 sm:grid-cols-2">
                <FormField label="Price paid" htmlFor={`${id}-price`}>
                  <Input
                    id={`${id}-price`}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={0.01}
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                  />
                </FormField>
                <FormField label="Bought on" htmlFor={`${id}-purchased`}>
                  <Input
                    id={`${id}-purchased`}
                    type="date"
                    value={purchasedOn}
                    onChange={(event) => setPurchasedOn(event.target.value)}
                  />
                </FormField>
              </div>

              <FormField label="Notes" htmlFor={`${id}-notes`}>
                <Textarea
                  id={`${id}-notes`}
                  className="min-h-[88px]"
                  rows={3}
                  maxLength={NOTES_MAX_LENGTH}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </FormField>
            </DialogBody>

            <DialogFooter>
              {confirmingRemove ? (
                <>
                  <p id={`${id}-confirm`} className="text-sm text-fg-2 sm:mr-auto sm:self-center">
                    Remove this copy from your collection? Runs played from it keep going without it.
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    ref={keepRef}
                    aria-describedby={`${id}-confirm`}
                    disabled={busy}
                    onClick={() => setConfirmingRemove(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    aria-describedby={`${id}-confirm`}
                    loading={busy}
                    onClick={remove}
                  >
                    Remove
                  </Button>
                </>
              ) : (
                <>
                  {copy && (
                    <Button
                      type="button"
                      variant="ghost"
                      className="sm:mr-auto"
                      disabled={busy}
                      onClick={() => setConfirmingRemove(true)}
                    >
                      <Trash2 size={16} />
                      Remove copy
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={busy}
                    // Back to the search when the flow found the product, else out
                    onClick={() => (copy || givenProduct ? onDone() : setStep("find"))}
                  >
                    {copy || givenProduct ? "Cancel" : "Back"}
                  </Button>
                  <Button type="submit" loading={busy}>
                    {copy ? "Save" : "Add to collection"}
                  </Button>
                </>
              )}
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

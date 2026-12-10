"use client";

import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@apollo/client";
import { toast } from "sonner";
import { Disc, Package, BookOpen, Gift, Lock, Cloud } from "lucide-react";
import { ADD_TO_COLLECTION, UPDATE_COLLECTION_ITEM } from "@/graphql/mutations";
import { GET_MY_COLLECTION, GET_COLLECTION_STATS } from "@/graphql/queries";
import { GET_PLATFORMS } from "@/graphql/admin_queries";
import { AppImage } from "./AppImage";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/ui/form-field";
import { SelectableButton } from "@/components/ui/selectable-button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";

const NO_PLATFORM = "__none__";

export type GameRegion = "NTSC_U" | "PAL" | "NTSC_J" | "OTHER";

const REGION_OPTIONS: { value: GameRegion; label: string }[] = [
  { value: "NTSC_U", label: "NTSC-U (North America)" },
  { value: "PAL", label: "PAL (Europe/Australia)" },
  { value: "NTSC_J", label: "NTSC-J (Japan)" },
  { value: "OTHER", label: "Other" },
];

interface Platform {
  id: string;
  name: string;
  slug: string;
}

interface Game {
  id: string;
  title: string;
  coverUrl?: string | null;
}

interface GameVersion {
  id: string;
  name: string;
  isDefault: boolean;
  digitalOnly?: boolean;
}

interface CollectionItem {
  id: string;
  platformId?: string | null;
  gameVersionId?: string | null;
  hasDisc: boolean;
  hasBox: boolean;
  hasManual: boolean;
  hasExtras: boolean;
  isDigital: boolean;
  isSealed: boolean;
  region: GameRegion;
  notes?: string | null;
}

interface AddToCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  game: Game;
  versions?: GameVersion[];
  editingItem?: CollectionItem | null;
}

export function AddToCollectionModal({
  isOpen,
  onClose,
  game,
  versions = [],
  editingItem,
}: AddToCollectionModalProps) {
  const [platformId, setPlatformId] = useState<string>("");
  const [gameVersionId, setGameVersionId] = useState<string>("");
  const [hasDisc, setHasDisc] = useState(false);
  const [hasBox, setHasBox] = useState(false);
  const [hasManual, setHasManual] = useState(false);
  const [hasExtras, setHasExtras] = useState(false);
  const [isDigital, setIsDigital] = useState(false);
  const [isSealed, setIsSealed] = useState(false);
  const [region, setRegion] = useState<GameRegion>("NTSC_U");
  const [notes, setNotes] = useState("");

  const { data: platformsData } = useQuery(GET_PLATFORMS);
  const platforms: Platform[] = platformsData?.platforms ?? [];

  const [addToCollection, { loading: adding }] = useMutation(ADD_TO_COLLECTION, {
    refetchQueries: [
      { query: GET_MY_COLLECTION },
      { query: GET_COLLECTION_STATS },
    ],
    onCompleted: (data) => {
      if (data.addToCollection.success) {
        onClose();
        resetForm();
        toast.success("Added to collection.");
      } else {
        toast.error(data.addToCollection.error?.message || "Failed to add to collection.");
      }
    },
    onError: (error) => toast.error(error.message || "Failed to add to collection."),
  });

  const [updateCollectionItem, { loading: updating }] = useMutation(
    UPDATE_COLLECTION_ITEM,
    {
      refetchQueries: [
        { query: GET_MY_COLLECTION },
        { query: GET_COLLECTION_STATS },
      ],
      onCompleted: (data) => {
        if (data.updateCollectionItem.success) {
          onClose();
          toast.success("Collection item updated.");
        } else {
          toast.error(data.updateCollectionItem.error?.message || "Failed to update item.");
        }
      },
      onError: (error) => toast.error(error.message || "Failed to update item."),
    }
  );

  const loading = adding || updating;

  // Get the selected version object
  const selectedVersion = versions.find((v) => v.id === gameVersionId);
  const isDigitalOnlyVersion = selectedVersion?.digitalOnly ?? false;

  // Check if form is valid (version required when versions exist)
  const isFormValid = versions.length === 0 || gameVersionId !== "";

  // Initialize form when editing
  useEffect(() => {
    if (editingItem) {
      setPlatformId(editingItem.platformId ?? "");
      setGameVersionId(editingItem.gameVersionId ?? "");
      setHasDisc(editingItem.hasDisc);
      setHasBox(editingItem.hasBox);
      setHasManual(editingItem.hasManual);
      setHasExtras(editingItem.hasExtras);
      setIsDigital(editingItem.isDigital);
      setIsSealed(editingItem.isSealed);
      setRegion(editingItem.region);
      setNotes(editingItem.notes ?? "");
    } else {
      resetForm();
    }
  }, [editingItem]);

  // Auto-select version: if only one version, select it; otherwise select default
  useEffect(() => {
    if (editingItem) return; // Don't auto-select when editing
    if (gameVersionId) return; // Don't override existing selection

    if (versions.length === 1) {
      setGameVersionId(versions[0].id);
    } else if (versions.length > 1) {
      const defaultVersion = versions.find((v) => v.isDefault);
      if (defaultVersion) {
        setGameVersionId(defaultVersion.id);
      }
    }
  }, [versions, editingItem, gameVersionId]);

  // Enforce isDigital when a digital-only version is selected
  useEffect(() => {
    if (isDigitalOnlyVersion && !isDigital) {
      setIsDigital(true);
    }
  }, [isDigitalOnlyVersion, isDigital]);

  const resetForm = () => {
    setPlatformId("");
    setGameVersionId("");
    setHasDisc(false);
    setHasBox(false);
    setHasManual(false);
    setHasExtras(false);
    setIsDigital(false);
    setIsSealed(false);
    setRegion("NTSC_U");
    setNotes("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    const input = {
      platformId: platformId || null,
      gameVersionId: gameVersionId || null,
      hasDisc: isDigital ? false : hasDisc,
      hasBox: isDigital ? false : hasBox,
      hasManual: isDigital ? false : hasManual,
      hasExtras: isDigital ? false : hasExtras,
      isDigital,
      isSealed: isDigital ? false : isSealed,
      region,
      notes: notes || null,
    };

    if (editingItem) {
      await updateCollectionItem({
        variables: { id: editingItem.id, input },
      });
    } else {
      await addToCollection({
        variables: {
          input: {
            gameId: game.id,
            ...input,
          },
        },
      });
    }
  };

  const selectedPlatformName = platforms.find((p) => p.id === platformId)?.name;
  const versionLabel = (version: GameVersion) =>
    `${version.name}${version.isDefault ? " (Default)" : ""}${version.digitalOnly ? " - Digital Only" : ""}`;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[520px]">
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? "Edit Collection Item" : "Add to Collection"}
            </DialogTitle>
            <div className="mt-3 flex items-center gap-3">
              <AppImage
                src={game.coverUrl}
                alt={game.title}
                className="h-16 w-12 shrink-0 rounded-sm object-cover"
              />
              <p className="text-sm font-semibold text-fg">{game.title}</p>
            </div>
          </DialogHeader>

          <DialogBody className="flex flex-col gap-5">
            <FormField label="Platform">
              <Select
                value={platformId || NO_PLATFORM}
                onValueChange={(value) =>
                  setPlatformId(!value || value === NO_PLATFORM ? "" : value)
                }
              >
                <SelectTrigger>
                  <span className="flex-1 truncate">
                    {selectedPlatformName ?? "Select platform..."}
                  </span>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  <SelectItem value={NO_PLATFORM}>Select platform...</SelectItem>
                  {platforms.map((platform) => (
                    <SelectItem key={platform.id} value={platform.id}>
                      {platform.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            {versions.length > 0 && (
              <FormField label="Version" required>
                {versions.length === 1 ? (
                  <p className="rounded-md border border-line px-4 py-2.5 text-[15px] text-fg-2">
                    {versions[0].name}
                    {versions[0].digitalOnly && " (Digital Only)"}
                  </p>
                ) : (
                  <Select
                    value={gameVersionId}
                    onValueChange={(value) => value && setGameVersionId(value)}
                  >
                    <SelectTrigger>
                      <span className="flex-1 truncate">
                        {selectedVersion ? versionLabel(selectedVersion) : "Select version..."}
                      </span>
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                      {versions.map((version) => (
                        <SelectItem key={version.id} value={version.id}>
                          {versionLabel(version)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </FormField>
            )}

            <FormField
              label="Format"
              hint={
                isDigitalOnlyVersion
                  ? "This version is only available as a digital copy."
                  : isDigital
                    ? "Physical components are not applicable for digital copies."
                    : undefined
              }
            >
              <SelectableButton
                selected={isDigital}
                onClick={() => !isDigitalOnlyVersion && setIsDigital(!isDigital)}
                disabled={isDigitalOnlyVersion}
                icon={<Cloud size={16} />}
              >
                Digital Copy
              </SelectableButton>
            </FormField>

            <FormField label="Components">
              <div className="grid grid-cols-2 gap-2">
                <SelectableButton
                  selected={hasDisc}
                  onClick={() => !isDigital && setHasDisc(!hasDisc)}
                  disabled={isDigital}
                  icon={<Disc size={16} />}
                  className="disabled:opacity-50"
                >
                  Disc
                </SelectableButton>
                <SelectableButton
                  selected={hasBox}
                  onClick={() => !isDigital && setHasBox(!hasBox)}
                  disabled={isDigital}
                  icon={<Package size={16} />}
                  className="disabled:opacity-50"
                >
                  Box
                </SelectableButton>
                <SelectableButton
                  selected={hasManual}
                  onClick={() => !isDigital && setHasManual(!hasManual)}
                  disabled={isDigital}
                  icon={<BookOpen size={16} />}
                  className="disabled:opacity-50"
                >
                  Manual
                </SelectableButton>
                <SelectableButton
                  selected={hasExtras}
                  onClick={() => !isDigital && setHasExtras(!hasExtras)}
                  disabled={isDigital}
                  icon={<Gift size={16} />}
                  className="disabled:opacity-50"
                >
                  Extras
                </SelectableButton>
              </div>
              <SelectableButton
                selected={isSealed}
                onClick={() => !isDigital && setIsSealed(!isSealed)}
                disabled={isDigital}
                icon={<Lock size={16} />}
                className="disabled:opacity-50"
              >
                Sealed / Factory Sealed
              </SelectableButton>
            </FormField>

            <FormField label="Region">
              <Select
                value={region}
                onValueChange={(value) => value && setRegion(value as GameRegion)}
              >
                <SelectTrigger>
                  <span className="flex-1 truncate">
                    {REGION_OPTIONS.find((o) => o.value === region)?.label}
                  </span>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  {REGION_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Notes (optional)">
              <Textarea
                className="min-h-[88px]"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any notes about this item..."
                rows={3}
              />
            </FormField>
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !isFormValid}>
              {loading
                ? "Saving..."
                : editingItem
                  ? "Save Changes"
                  : "Add to Collection"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

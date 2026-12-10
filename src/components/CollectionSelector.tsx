"use client";

import { useState, useRef } from "react";
import { Popover } from "@base-ui/react/popover";
import { useMutation, useQuery } from "@apollo/client";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import {
  Package,
  Plus,
  ChevronDown,
  Check,
  Trash2,
  Disc,
  BookOpen,
  Gift,
  Lock,
} from "lucide-react";
import { ADD_TO_COLLECTION, REMOVE_FROM_COLLECTION } from "@/graphql/mutations";
import { GET_MY_COLLECTION_FOR_GAME, GET_MY_COLLECTION, GET_COLLECTION_STATS } from "@/graphql/queries";
import { GET_PLATFORMS } from "@/graphql/admin_queries";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/ui/form-field";
import { SelectableButton } from "@/components/ui/selectable-button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";

const NO_PLATFORM = "__none__";

export type GameRegion = "NTSC_U" | "PAL" | "NTSC_J" | "OTHER";

const REGION_OPTIONS: { value: GameRegion; label: string }[] = [
  { value: "NTSC_U", label: "NTSC-U" },
  { value: "PAL", label: "PAL" },
  { value: "NTSC_J", label: "NTSC-J" },
  { value: "OTHER", label: "Other" },
];

interface Platform {
  id: string;
  name: string;
  slug: string;
}

interface CollectionItem {
  id: string;
  gameId: string;
  platformId?: string | null;
  platform?: { id: string; name: string } | null;
  hasDisc: boolean;
  hasBox: boolean;
  hasManual: boolean;
  hasExtras: boolean;
  isSealed: boolean;
  region: GameRegion;
  notes?: string | null;
}

interface Game {
  id: string;
  title: string;
  coverUrl?: string | null;
}

interface CollectionSelectorProps {
  game: Game;
  variant?: "default" | "compact";
  className?: string;
}

export function CollectionSelector({
  game,
  variant = "default",
  className = "",
}: CollectionSelectorProps) {
  const { isSignedIn } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);

  // Form state
  const [platformId, setPlatformId] = useState<string>("");
  const [hasDisc, setHasDisc] = useState(true);
  const [hasBox, setHasBox] = useState(false);
  const [hasManual, setHasManual] = useState(false);
  const [hasExtras, setHasExtras] = useState(false);
  const [isSealed, setIsSealed] = useState(false);
  const [region, setRegion] = useState<GameRegion>("NTSC_U");
  const [notes, setNotes] = useState("");

  const { data, loading: queryLoading } = useQuery(GET_MY_COLLECTION_FOR_GAME, {
    variables: { gameId: game.id },
    skip: !isSignedIn,
  });

  const { data: platformsData } = useQuery(GET_PLATFORMS, {
    skip: !isSignedIn,
  });

  const platforms: Platform[] = platformsData?.platforms ?? [];
  const collectionItems: CollectionItem[] = data?.myCollectionForGame ?? [];
  const isInCollection = collectionItems.length > 0;

  const [addToCollection, { loading: adding }] = useMutation(ADD_TO_COLLECTION, {
    refetchQueries: [
      { query: GET_MY_COLLECTION_FOR_GAME, variables: { gameId: game.id } },
      { query: GET_MY_COLLECTION },
      { query: GET_COLLECTION_STATS },
    ],
    onCompleted: (result) => {
      if (result.addToCollection.success) {
        setIsOpen(false);
        resetForm();
        toast.success("Added to collection.");
      } else {
        toast.error(result.addToCollection.error?.message || "Failed to add to collection.");
      }
    },
    onError: (error) => toast.error(error.message || "Failed to add to collection."),
  });

  const [removeFromCollection, { loading: removing }] = useMutation(
    REMOVE_FROM_COLLECTION,
    {
      refetchQueries: [
        { query: GET_MY_COLLECTION_FOR_GAME, variables: { gameId: game.id } },
        { query: GET_MY_COLLECTION },
        { query: GET_COLLECTION_STATS },
      ],
      onCompleted: () => toast.success("Removed from collection."),
      onError: (error) => toast.error(error.message || "Failed to remove from collection."),
    }
  );

  const resetForm = () => {
    setPlatformId("");
    setHasDisc(true);
    setHasBox(false);
    setHasManual(false);
    setHasExtras(false);
    setIsSealed(false);
    setRegion("NTSC_U");
    setNotes("");
  };

  const handleAdd = async () => {
    if (adding || removing) return;

    const input = {
      gameId: game.id,
      platformId: platformId || null,
      hasDisc,
      hasBox,
      hasManual,
      hasExtras,
      isSealed,
      region,
      notes: notes.trim() || null,
    };

    await addToCollection({ variables: { input } });
  };

  const handleRemove = async (itemId: string) => {
    if (adding || removing) return;
    await removeFromCollection({ variables: { id: itemId } });
  };

  if (!isSignedIn) {
    return null;
  }

  const loading = queryLoading || adding || removing;
  const selectedPlatformName = platforms.find((p) => p.id === platformId)?.name;

  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger
        disabled={loading}
        render={
          <Button
            variant="secondary"
            size={variant === "compact" ? "sm" : "md"}
            className={className}
          />
        }
      >
        <Package size={16} />
        <span>
          {isInCollection
            ? `In Collection (${collectionItems.length})`
            : "Add to Collection"}
        </span>
        <ChevronDown size={14} className="text-fg-3" />
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner
          side="bottom"
          align="start"
          sideOffset={4}
          className="isolate z-50 outline-none"
        >
          <Popover.Popup ref={popupRef} initialFocus={popupRef} className="w-80 max-w-[calc(100vw-1.5rem)] max-h-[var(--available-height)] overflow-y-auto rounded-lg border border-line bg-surface p-4 text-fg shadow-[0_12px_32px_rgba(0,0,0,0.5)] outline-none duration-150 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0">
            {isInCollection && (
              <div className="mb-4 flex flex-col border-b border-line pb-2">
                <p className="mb-1 flex items-center gap-2 text-sm text-fg-2">
                  <Check size={16} />
                  <span>
                    {collectionItems.length === 1
                      ? "1 copy in collection"
                      : `${collectionItems.length} copies in collection`}
                  </span>
                </p>
                {collectionItems.map((item, index) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 py-1.5 text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Package size={14} className="shrink-0 text-fg-3" />
                      <span className="truncate">
                        {item.platform?.name || `Copy ${index + 1}`}
                      </span>
                      {item.region && (
                        <span className="text-fg-3">
                          {item.region.replace("_", "-")}
                        </span>
                      )}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-fg-2 hover:text-destructive"
                      onClick={() => handleRemove(item.id)}
                      disabled={loading}
                      title="Remove from collection"
                      aria-label="Remove from collection"
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-4">
              {isInCollection && (
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Plus size={14} />
                  <span>Add another copy</span>
                </p>
              )}

              <FormField label="Platform">
                <Select
                  value={platformId || NO_PLATFORM}
                  onValueChange={(value) =>
                    setPlatformId(!value || value === NO_PLATFORM ? "" : value)
                  }
                  disabled={loading}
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

              <FormField label="Components">
                <div className="grid grid-cols-2 gap-2">
                  <SelectableButton
                    selected={hasDisc}
                    onClick={() => setHasDisc(!hasDisc)}
                    disabled={loading}
                    icon={<Disc size={14} />}
                  >
                    Disc
                  </SelectableButton>
                  <SelectableButton
                    selected={hasBox}
                    onClick={() => setHasBox(!hasBox)}
                    disabled={loading}
                    icon={<Package size={14} />}
                  >
                    Box
                  </SelectableButton>
                  <SelectableButton
                    selected={hasManual}
                    onClick={() => setHasManual(!hasManual)}
                    disabled={loading}
                    icon={<BookOpen size={14} />}
                  >
                    Manual
                  </SelectableButton>
                  <SelectableButton
                    selected={hasExtras}
                    onClick={() => setHasExtras(!hasExtras)}
                    disabled={loading}
                    icon={<Gift size={14} />}
                  >
                    Extras
                  </SelectableButton>
                </div>
                <SelectableButton
                  selected={isSealed}
                  onClick={() => setIsSealed(!isSealed)}
                  disabled={loading}
                  icon={<Lock size={14} />}
                >
                  Factory Sealed
                </SelectableButton>
              </FormField>

              <FormField label="Region">
                <div className="grid grid-cols-2 gap-2">
                  {REGION_OPTIONS.map((option) => (
                    <SelectableButton
                      key={option.value}
                      selected={region === option.value}
                      onClick={() => setRegion(option.value)}
                      disabled={loading}
                    >
                      {option.label}
                    </SelectableButton>
                  ))}
                </div>
              </FormField>

              <FormField label="Notes (optional)">
                <Textarea
                  className="min-h-0"
                  placeholder="Condition, purchase info, etc."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  disabled={loading}
                />
              </FormField>

              <Button onClick={handleAdd} disabled={loading}>
                <Plus size={16} />
                <span>{isInCollection ? "Add Copy" : "Add to Collection"}</span>
              </Button>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

"use client";

import { useState, useEffect, useRef } from "react";
import { Popover } from "@base-ui/react/popover";
import { useMutation, useQuery } from "@apollo/client";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import {
  ShoppingCart,
  Plus,
  ChevronDown,
  Check,
  Trash2,
} from "lucide-react";
import { ADD_TO_BUYLIST, REMOVE_FROM_BUYLIST } from "@/graphql/mutations";
import { IS_IN_BUYLIST, GET_MY_BUYLIST } from "@/graphql/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/ui/form-field";
import { SelectableButton } from "@/components/ui/selectable-button";

export type BuylistPriority = "HIGH" | "MEDIUM" | "LOW";

interface PriorityConfig {
  label: string;
}

const PRIORITY_CONFIG: Record<BuylistPriority, PriorityConfig> = {
  HIGH: { label: "High" },
  MEDIUM: { label: "Medium" },
  LOW: { label: "Low" },
};

interface BuylistSelectorProps {
  gameId?: string;
  dlcId?: string;
  bundleId?: string;
  variant?: "default" | "compact";
  className?: string;
}

export function BuylistSelector({
  gameId,
  dlcId,
  bundleId,
  variant = "default",
  className = "",
}: BuylistSelectorProps) {
  const itemId = gameId || dlcId || bundleId;
  const itemType = gameId ? "game" : dlcId ? "DLC" : "bundle";
  const { isSignedIn } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const [isInBuylist, setIsInBuylist] = useState(false);
  const [buylistItemId, setBuylistItemId] = useState<string | null>(null);
  const [selectedPriority, setSelectedPriority] = useState<BuylistPriority>("MEDIUM");
  const [estimatedPrice, setEstimatedPrice] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  const { data, loading: queryLoading } = useQuery(IS_IN_BUYLIST, {
    variables: { gameId, dlcId, bundleId },
    skip: !isSignedIn || !itemId,
  });

  // Also fetch the buylist to get the item ID if it exists
  const { data: buylistData } = useQuery(GET_MY_BUYLIST, {
    skip: !isSignedIn || !data?.isInBuylist,
  });

  const [addToBuylist, { loading: adding }] = useMutation(ADD_TO_BUYLIST, {
    refetchQueries: [
      { query: IS_IN_BUYLIST, variables: { gameId, dlcId, bundleId } },
      { query: GET_MY_BUYLIST },
    ],
    onCompleted: (result) => {
      if (result.addToBuylist.success) {
        setIsInBuylist(true);
        setBuylistItemId(result.addToBuylist.buylistItem?.id || null);
        setIsOpen(false);
        // Reset form
        setEstimatedPrice("");
        setNotes("");
        setSelectedPriority("MEDIUM");
        toast.success("Added to buylist.");
      } else {
        toast.error(result.addToBuylist.error?.message || "Failed to add to buylist.");
      }
    },
    onError: (error) => toast.error(error.message || "Failed to add to buylist."),
  });

  const [removeFromBuylist, { loading: removing }] = useMutation(REMOVE_FROM_BUYLIST, {
    refetchQueries: [
      { query: IS_IN_BUYLIST, variables: { gameId, dlcId, bundleId } },
      { query: GET_MY_BUYLIST },
    ],
    onCompleted: (result) => {
      if (result.removeFromBuylist.success) {
        setIsInBuylist(false);
        setBuylistItemId(null);
        setIsOpen(false);
        toast.success("Removed from buylist.");
      } else {
        toast.error(result.removeFromBuylist.error?.message || "Failed to remove from buylist.");
      }
    },
    onError: (error) => toast.error(error.message || "Failed to remove from buylist."),
  });

  useEffect(() => {
    if (data?.isInBuylist !== undefined) {
      setIsInBuylist(data.isInBuylist);
    }
  }, [data]);

  useEffect(() => {
    if (buylistData?.myBuylist && isInBuylist) {
      const item = buylistData.myBuylist.find(
        (item: { gameId?: string; dlcId?: string; bundleId?: string; id: string }) =>
          (gameId && item.gameId === gameId) || (dlcId && item.dlcId === dlcId) || (bundleId && item.bundleId === bundleId)
      );
      if (item) {
        setBuylistItemId(item.id);
      }
    }
  }, [buylistData, gameId, dlcId, bundleId, isInBuylist]);

  const handleAdd = async () => {
    if (adding || removing || !itemId) return;

    const input: {
      gameId?: string;
      dlcId?: string;
      bundleId?: string;
      priority: BuylistPriority;
      estimatedPrice?: number;
      notes?: string;
    } = {
      priority: selectedPriority,
    };

    if (gameId) {
      input.gameId = gameId;
    } else if (dlcId) {
      input.dlcId = dlcId;
    } else if (bundleId) {
      input.bundleId = bundleId;
    }

    if (estimatedPrice && parseFloat(estimatedPrice) > 0) {
      input.estimatedPrice = parseFloat(estimatedPrice);
    }

    if (notes.trim()) {
      input.notes = notes.trim();
    }

    await addToBuylist({ variables: { input } });
  };

  const handleRemove = async () => {
    if (adding || removing || !buylistItemId) return;
    await removeFromBuylist({ variables: { id: buylistItemId } });
  };

  if (!isSignedIn || !itemId) {
    return null;
  }

  const loading = queryLoading || adding || removing;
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
        <ShoppingCart size={16} />
        <span>{isInBuylist ? "In Buylist" : "Add to Buylist"}</span>
        <ChevronDown size={14} className="text-fg-3" />
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner
          side="bottom"
          align="start"
          sideOffset={4}
          className="isolate z-50 outline-none"
        >
          <Popover.Popup ref={popupRef} initialFocus={popupRef} className="w-[22rem] max-w-[calc(100vw-1.5rem)] max-h-[var(--available-height)] overflow-y-auto rounded-lg border border-line bg-surface p-4 text-fg shadow-[0_12px_32px_rgba(0,0,0,0.5)] outline-none duration-150 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0">
            {!isInBuylist ? (
              <div className="flex flex-col gap-4">
                <FormField label="Priority">
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.keys(PRIORITY_CONFIG) as BuylistPriority[]).map((priority) => {
                      const config = PRIORITY_CONFIG[priority];

                      return (
                        <SelectableButton
                          key={priority}
                          selected={selectedPriority === priority}
                          onClick={() => setSelectedPriority(priority)}
                          disabled={loading}
                        >
                          {config.label}
                        </SelectableButton>
                      );
                    })}
                  </div>
                </FormField>

                <FormField label="Est. Price (optional)">
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={estimatedPrice}
                    onChange={(e) => setEstimatedPrice(e.target.value)}
                    min="0"
                    step="0.01"
                    disabled={loading}
                  />
                </FormField>

                <FormField label="Notes (optional)">
                  <Textarea
                    className="min-h-0"
                    placeholder="Gift idea, preferred store, etc."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                    disabled={loading}
                  />
                </FormField>

                <Button onClick={handleAdd} disabled={loading}>
                  <Plus size={16} />
                  <span>Add to Buylist</span>
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2 text-sm text-fg-2">
                  <Check size={16} />
                  <span>This {itemType} is in your buylist</span>
                </div>
                <Button
                  variant="ghost"
                  className="justify-start text-destructive"
                  onClick={handleRemove}
                  disabled={loading}
                >
                  <Trash2 size={16} />
                  <span>Remove from Buylist</span>
                </Button>
              </div>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

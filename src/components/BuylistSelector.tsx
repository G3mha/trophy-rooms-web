"use client";

import { useId, useState, useRef } from "react";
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
import { GET_MY_BUYLIST_ENTRIES } from "@/graphql/queries";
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

interface BuylistEntry {
  id: string;
  release: { id: string } | null;
  product: { id: string } | null;
}

interface MutationResult {
  success: boolean;
  error: { message: string } | null;
}

// A buylist item is a release (any copy of it will do) or one product
interface BuylistSelectorProps {
  releaseId?: string;
  productId?: string;
  variant?: "default" | "compact";
  className?: string;
}

export function BuylistSelector({
  releaseId,
  productId,
  variant = "default",
  className = "",
}: BuylistSelectorProps) {
  const itemId = releaseId || productId;
  const formId = useId();
  const { isSignedIn } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const [selectedPriority, setSelectedPriority] = useState<BuylistPriority>("MEDIUM");
  const [targetPrice, setTargetPrice] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  const { data, loading: queryLoading } = useQuery<{ myBuylist: BuylistEntry[] | null }>(GET_MY_BUYLIST_ENTRIES, {
    skip: !isSignedIn || !itemId,
  });
  const item = data?.myBuylist?.find((entry) =>
    releaseId ? entry.release?.id === releaseId : entry.product?.id === productId
  );
  const isInBuylist = Boolean(item);

  const [addToBuylist, { loading: adding }] = useMutation<{ addToBuylist: MutationResult }>(ADD_TO_BUYLIST, {
    refetchQueries: ["MyBuylistEntries"],
    awaitRefetchQueries: true,
    onCompleted: (result) => {
      if (result.addToBuylist.success) {
        setIsOpen(false);
        // Reset form
        setTargetPrice("");
        setNotes("");
        setSelectedPriority("MEDIUM");
        toast.success("Added to your buylist.");
      } else {
        toast.error(result.addToBuylist.error?.message || "Couldn’t add it to your buylist.");
      }
    },
    onError: (error) => toast.error(error.message || "Couldn’t add it to your buylist."),
  });

  const [removeFromBuylist, { loading: removing }] = useMutation<{ removeFromBuylist: MutationResult }>(
    REMOVE_FROM_BUYLIST,
    {
      refetchQueries: ["MyBuylistEntries"],
      awaitRefetchQueries: true,
      onCompleted: (result) => {
        if (result.removeFromBuylist.success) {
          setIsOpen(false);
          toast.success("Removed from your buylist.");
        } else {
          toast.error(result.removeFromBuylist.error?.message || "Couldn’t remove it from your buylist.");
        }
      },
      onError: (error) => toast.error(error.message || "Couldn’t remove it from your buylist."),
    }
  );

  const handleAdd = async () => {
    if (adding || removing || !itemId) return;
    const price = parseFloat(targetPrice);
    await addToBuylist({
      variables: {
        input: {
          ...(releaseId ? { releaseId } : { productId }),
          priority: selectedPriority,
          ...(price > 0 ? { targetPrice: price } : {}),
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        },
      },
    });
  };

  const handleRemove = async () => {
    if (adding || removing || !item) return;
    await removeFromBuylist({ variables: { id: item.id } });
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
        <span>{isInBuylist ? "In buylist" : "Add to buylist"}</span>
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

                <FormField label="Target price (optional)" htmlFor={`${formId}-price`}>
                  <Input
                    id={`${formId}-price`}
                    type="number"
                    placeholder="0.00"
                    value={targetPrice}
                    onChange={(e) => setTargetPrice(e.target.value)}
                    min="0"
                    step="0.01"
                    disabled={loading}
                  />
                </FormField>

                <FormField label="Notes (optional)" htmlFor={`${formId}-notes`}>
                  <Textarea
                    id={`${formId}-notes`}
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
                  <span>Add to buylist</span>
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2 text-sm text-fg-2">
                  <Check size={16} />
                  <span>It’s on your buylist</span>
                </div>
                <Button
                  variant="ghost"
                  className="justify-start text-destructive"
                  onClick={handleRemove}
                  disabled={loading}
                >
                  <Trash2 size={16} />
                  <span>Remove from buylist</span>
                </Button>
              </div>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

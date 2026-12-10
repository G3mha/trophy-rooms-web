"use client";

import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@apollo/client";
import { toast } from "sonner";
import { MARK_AS_PURCHASED } from "@/graphql/mutations";
import { GET_MY_BUYLIST, GET_BUYLIST_STATS } from "@/graphql/queries";
import { GET_PLATFORMS } from "@/graphql/admin_queries";
import { AppImage } from "./AppImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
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

interface Platform {
  id: string;
  name: string;
  slug: string;
}

interface BuylistItem {
  id: string;
  displayTitle: string;
  displayCoverUrl: string | null;
  estimatedPrice: number | null;
  itemType: "GAME" | "DLC" | "BUNDLE";
}

interface MarkAsPurchasedModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: BuylistItem;
}

export function MarkAsPurchasedModal({
  isOpen,
  onClose,
  item,
}: MarkAsPurchasedModalProps) {
  const [purchasePrice, setPurchasePrice] = useState<string>("");
  const [purchasedAt, setPurchasedAt] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [platformId, setPlatformId] = useState<string>("");

  const { data: platformsData } = useQuery(GET_PLATFORMS, {
    skip: item.itemType !== "GAME",
  });
  const platforms: Platform[] = platformsData?.platforms ?? [];

  const [markAsPurchased, { loading }] = useMutation(MARK_AS_PURCHASED, {
    refetchQueries: [
      { query: GET_MY_BUYLIST },
      { query: GET_BUYLIST_STATS },
    ],
    onCompleted: (data) => {
      if (data.markAsPurchased.success) {
        onClose();
        resetForm();
        toast.success("Item marked as purchased and added to your collection.");
      } else {
        toast.error(data.markAsPurchased.error?.message || "Failed to mark as purchased.");
      }
    },
    onError: (error) => toast.error(error.message || "Failed to mark as purchased."),
  });

  // Pre-fill with estimated price when item changes
  useEffect(() => {
    if (item.estimatedPrice !== null) {
      setPurchasePrice(item.estimatedPrice.toString());
    } else {
      setPurchasePrice("");
    }
    setPurchasedAt(new Date().toISOString().split("T")[0]);
    setPlatformId("");
  }, [item]);

  const resetForm = () => {
    setPurchasePrice("");
    setPurchasedAt(new Date().toISOString().split("T")[0]);
    setPlatformId("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    const price = purchasePrice ? parseFloat(purchasePrice) : null;
    const purchasedAtDate = purchasedAt ? new Date(purchasedAt).toISOString() : null;

    await markAsPurchased({
      variables: {
        id: item.id,
        platformId: platformId || null,
        purchasePrice: price,
        purchasedAt: purchasedAtDate,
      },
    });
  };

  const selectedPlatformName = platforms.find((p) => p.id === platformId)?.name;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[440px]">
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <DialogTitle>Mark as Purchased</DialogTitle>
            <div className="mt-3 flex items-center gap-3">
              <AppImage
                src={item.displayCoverUrl}
                alt={item.displayTitle}
                className="h-16 w-12 shrink-0 rounded-sm object-cover"
              />
              <p className="text-sm font-semibold text-fg">{item.displayTitle}</p>
            </div>
          </DialogHeader>

          <DialogBody className="flex flex-col gap-5">
            <FormField label="Purchase Price">
              <Input
                type="number"
                step="0.01"
                min="0"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                placeholder="0.00"
              />
            </FormField>

            <FormField label="Purchase Date">
              <Input
                type="date"
                value={purchasedAt}
                onChange={(e) => setPurchasedAt(e.target.value)}
              />
            </FormField>

            {item.itemType === "GAME" && (
              <FormField label="Platform (optional)">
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
            )}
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
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Mark as Purchased"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

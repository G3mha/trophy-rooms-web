"use client";

import { useState } from "react";
import { useQuery, useMutation } from "@apollo/client";
import { toast } from "sonner";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import { ShoppingCart, Check, Share2, DollarSign } from "lucide-react";
import { GET_MY_BUYLIST, GET_BUYLIST_STATS, GET_ME } from "@/graphql/queries";
import { REMOVE_FROM_BUYLIST } from "@/graphql/mutations";
import {
  PageShell,
  PageSkeleton,
  EmptyState,
  ErrorState,
  Button,
  BuylistItemCard,
  FilterTabs,
  CatalogHero,
  type FilterTab,
} from "@/components";
import { MarkAsPurchasedModal } from "@/components/MarkAsPurchasedModal";
import { coverGridClass } from "@/components/CardCover";

interface BuylistItem {
  id: string;
  userId: string;
  gameId: string | null;
  dlcId: string | null;
  bundleId: string | null;
  priority: "HIGH" | "MEDIUM" | "LOW";
  notes: string | null;
  estimatedPrice: number | null;
  itemType: "GAME" | "DLC" | "BUNDLE";
  displayTitle: string;
  displayCoverUrl: string | null;
  addedAt: string;
  updatedAt: string;
}

interface BuylistStats {
  totalItems: number;
  totalEstimatedCost: number;
  highPriorityCount: number;
  mediumPriorityCount: number;
  lowPriorityCount: number;
  gameCount: number;
  dlcCount: number;
  bundleCount: number;
}

type PriorityFilter = "HIGH" | "MEDIUM" | "LOW" | "ALL";
type ItemTypeFilter = "GAME" | "DLC" | "BUNDLE" | "ALL";

export default function BuylistPage() {
  const { isSignedIn, isLoaded } = useAuth();
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("ALL");
  const [itemTypeFilter, setItemTypeFilter] = useState<ItemTypeFilter>("ALL");
  const [copiedLink, setCopiedLink] = useState(false);
  const [showPurchasedModal, setShowPurchasedModal] = useState(false);
  const [selectedItemForPurchase, setSelectedItemForPurchase] =
    useState<BuylistItem | null>(null);

  const queryVariables = {
    filter: {
      ...(priorityFilter !== "ALL" && { priority: priorityFilter }),
      ...(itemTypeFilter !== "ALL" && { itemType: itemTypeFilter }),
    },
    orderBy: "ADDED_AT_DESC",
  };

  const { data, previousData, loading, error, refetch } = useQuery(GET_MY_BUYLIST, {
    variables: queryVariables,
    skip: !isSignedIn,
  });

  const { data: statsData } = useQuery(GET_BUYLIST_STATS, {
    skip: !isSignedIn,
  });

  // The public share URL is keyed by the database user id, not the auth id
  const { data: meData } = useQuery(GET_ME, { skip: !isSignedIn });
  const publicUserId = meData?.me?.id;

  const [removeFromBuylist, { loading: removing }] = useMutation(
    REMOVE_FROM_BUYLIST,
    {
      refetchQueries: [{ query: GET_BUYLIST_STATS }],
      onCompleted: () => {
        refetch();
        toast.success("Item removed from buylist.");
      },
      onError: (error) => toast.error(error.message || "Failed to remove item."),
    }
  );

  // A filter change refetches: keep the page and grid up so focus stays on the tab
  const shown = data ?? previousData;

  if (!isLoaded || (isSignedIn && loading && !shown)) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="covers" label="Loading your buylist" gridClassName={coverGridClass} />
      </PageShell>
    );
  }

  if (!isSignedIn) {
    return <RedirectToSignIn />;
  }

  const items: BuylistItem[] = shown?.myBuylist || [];
  const stats: BuylistStats | null = statsData?.buylistStats || null;

  const priorityTabs: FilterTab<PriorityFilter>[] = [
    { label: "All", value: "ALL" },
    { label: "High", value: "HIGH", count: stats?.highPriorityCount ?? 0 },
    { label: "Medium", value: "MEDIUM", count: stats?.mediumPriorityCount ?? 0 },
    { label: "Low", value: "LOW", count: stats?.lowPriorityCount ?? 0 },
  ];
  const typeTabs: FilterTab<ItemTypeFilter>[] = [
    { label: "All", value: "ALL" },
    { label: "Games", value: "GAME", count: stats?.gameCount ?? 0 },
    { label: "DLCs", value: "DLC", count: stats?.dlcCount ?? 0 },
    { label: "Bundles", value: "BUNDLE", count: stats?.bundleCount ?? 0 },
  ];

  const handleRemove = async (id: string) => {
    await removeFromBuylist({ variables: { id } });
  };

  const handleMarkPurchased = (item: BuylistItem) => {
    setSelectedItemForPurchase(item);
    setShowPurchasedModal(true);
  };

  const handleShare = async () => {
    if (!publicUserId) {
      toast.error("Unable to build your public buylist link right now.");
      return;
    }

    const shareUrl = `${window.location.origin}/users/${publicUserId}/buylist`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
      toast.success("Buylist link copied to clipboard!");
    } catch {
      toast.error("Failed to copy link.");
    }
  };

  return (
    <PageShell className="py-10">
      <CatalogHero
        title="My Buylist"
        titleMeta={
          stats ? (stats.totalItems === 1 ? "1 item" : `${stats.totalItems} items`) : undefined
        }
        action={
          <Button variant="secondary" size="sm" onClick={handleShare}>
            {copiedLink ? <Check size={14} /> : <Share2 size={14} />}
            {copiedLink ? "Copied" : "Share list"}
          </Button>
        }
        stats={
          stats && stats.totalEstimatedCost > 0
            ? [
                {
                  icon: <DollarSign size={16} />,
                  label: `$${stats.totalEstimatedCost.toFixed(2)} estimated total`,
                },
              ]
            : []
        }
      />

      <div className="mb-6 flex flex-wrap gap-x-8 border-b border-line">
        <FilterTabs
          tabs={priorityTabs}
          value={priorityFilter}
          onChange={setPriorityFilter}
          label="Priority"
          className="border-b-0"
        />
        <FilterTabs
          tabs={typeTabs}
          value={itemTypeFilter}
          onChange={setItemTypeFilter}
          label="Type"
          className="border-b-0"
        />
      </div>

      {error ? (
        <ErrorState
          title="Couldn’t load your buylist"
          action={
            <Button onClick={() => refetch()} variant="secondary">
              Try again
            </Button>
          }
        />
      ) : items.length > 0 ? (
        <div className={coverGridClass}>
          {items.map((item) => (
            <BuylistItemCard
              key={item.id}
              item={item}
              onPurchased={() => handleMarkPurchased(item)}
              onRemove={() => handleRemove(item.id)}
              removing={removing}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<ShoppingCart size={48} />}
          title={
            priorityFilter === "ALL" && itemTypeFilter === "ALL"
              ? "Your buylist is empty"
              : "No items match your filters"
          }
          description={
            priorityFilter === "ALL" && itemTypeFilter === "ALL"
              ? "Browse games, DLCs, and bundles to add them to your buylist."
              : "Try adjusting your filters to see more items."
          }
          action={
            priorityFilter === "ALL" && itemTypeFilter === "ALL" ? (
              <Button href="/games">Browse games</Button>
            ) : (
              <Button
                onClick={() => {
                  setPriorityFilter("ALL");
                  setItemTypeFilter("ALL");
                }}
                variant="secondary"
              >
                Clear filters
              </Button>
            )
          }
        />
      )}

      {selectedItemForPurchase && (
        <MarkAsPurchasedModal
          isOpen={showPurchasedModal}
          onClose={() => {
            setShowPurchasedModal(false);
            setSelectedItemForPurchase(null);
          }}
          item={selectedItemForPurchase}
        />
      )}
    </PageShell>
  );
}

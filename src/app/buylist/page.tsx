"use client";

import { useRef, useState } from "react";
import { NetworkStatus, useMutation, useQuery } from "@apollo/client";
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
  type BuylistCardItem,
  type FilterTab,
} from "@/components";
import { AddCopyFlow } from "@/components/AddCopyFlow";
import { coverGridClass } from "@/components/CardCover";
import { userHref } from "@/lib/links";

interface BuylistStats {
  totalItems: number;
  totalTargetCost: number;
  highPriorityCount: number;
  mediumPriorityCount: number;
  lowPriorityCount: number;
  productCount: number;
  releaseCount: number;
}

interface RemoveData {
  removeFromBuylist: { success: boolean; error: { message: string } | null } | null;
}

type PriorityFilter = BuylistCardItem["priority"] | "ALL";
type KindFilter = "RELEASE" | "PRODUCT" | "ALL";

export default function BuylistPage() {
  const { isSignedIn, isLoaded } = useAuth();
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("ALL");
  const [kindFilter, setKindFilter] = useState<KindFilter>("ALL");
  const [copiedLink, setCopiedLink] = useState(false);
  const [buying, setBuying] = useState<BuylistCardItem>();
  const [removing, setRemoving] = useState<Set<string>>(() => new Set());
  // Where focus goes once a removed or bought item's card, and the button in it, goes away
  const resultsRef = useRef<HTMLDivElement>(null);

  const queryVariables = {
    filter: {
      ...(priorityFilter !== "ALL" && { priority: priorityFilter }),
      ...(kindFilter !== "ALL" && { kind: kindFilter }),
    },
    orderBy: "ADDED_AT_DESC",
  };

  const { data, previousData, loading, error, refetch, networkStatus } = useQuery<{
    myBuylist: BuylistCardItem[] | null;
  }>(GET_MY_BUYLIST, {
    variables: queryVariables,
    skip: !isSignedIn,
    // So "Try again" shows the skeleton while it retries
    notifyOnNetworkStatusChange: true,
  });

  const { data: statsData, refetch: refetchStats } = useQuery<{ buylistStats: BuylistStats | null }>(
    GET_BUYLIST_STATS,
    { skip: !isSignedIn }
  );

  // The public share URL is keyed by the database user id, not the auth id
  const { data: meData } = useQuery(GET_ME, { skip: !isSignedIn });
  const publicUserId = meData?.me?.id;

  const [removeFromBuylist] = useMutation<RemoveData>(REMOVE_FROM_BUYLIST, {
    // Gone from every filter's list at once; the counts come from the server
    update: (cache, { data: removed }, { variables }) => {
      if (!removed?.removeFromBuylist?.success) return;
      cache.evict({ id: cache.identify({ __typename: "BuylistItem", id: variables?.id }) });
      cache.gc();
    },
    refetchQueries: ["GetBuylistStats"],
  });

  // A bought item comes off the list once its copy is in the collection
  const remove = async (item: BuylistCardItem, bought = false) => {
    const failure = bought
      ? "Added to your collection, but couldn’t take it off your buylist."
      : "Couldn’t remove it from your buylist.";
    setRemoving((ids) => new Set(ids).add(item.id));
    try {
      const { data: removed } = await removeFromBuylist({ variables: { id: item.id } });
      const result = removed?.removeFromBuylist;
      if (result?.success) {
        if (!bought) toast.success("Removed from your buylist.");
        resultsRef.current?.focus();
      } else {
        toast.error(bought ? failure : result?.error?.message || failure);
      }
    } catch (removeError) {
      toast.error(bought ? failure : (removeError as Error).message || failure);
    } finally {
      setRemoving((ids) => {
        const next = new Set(ids);
        next.delete(item.id);
        return next;
      });
    }
  };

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

  const items = shown?.myBuylist ?? [];
  // Without the stats the tabs show no counts rather than zeros
  const stats = statsData?.buylistStats ?? undefined;
  const filtered = priorityFilter !== "ALL" || kindFilter !== "ALL";
  const retrying = networkStatus === NetworkStatus.refetch;

  const priorityTabs: FilterTab<PriorityFilter>[] = [
    { label: "All", value: "ALL" },
    { label: "High", value: "HIGH", count: stats?.highPriorityCount },
    { label: "Medium", value: "MEDIUM", count: stats?.mediumPriorityCount },
    { label: "Low", value: "LOW", count: stats?.lowPriorityCount },
  ];
  const kindTabs: FilterTab<KindFilter>[] = [
    { label: "All", value: "ALL" },
    { label: "Games", value: "RELEASE", count: stats?.releaseCount },
    { label: "Products", value: "PRODUCT", count: stats?.productCount },
  ];

  const handleShare = async () => {
    if (!publicUserId) {
      toast.error("Unable to build your public buylist link right now.");
      return;
    }

    const shareUrl = `${window.location.origin}${userHref(publicUserId)}/buylist`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
      toast.success("Buylist link copied to clipboard!");
    } catch {
      toast.error("Failed to copy link.");
    }
  };

  const showTabs = !error && (filtered || items.length > 0);

  return (
    <PageShell className="py-10">
      <CatalogHero
        title="My buylist"
        titleMeta={stats?.totalItems ? (stats.totalItems === 1 ? "1 item" : `${stats.totalItems} items`) : undefined}
        action={
          <Button variant="secondary" size="sm" onClick={handleShare}>
            {copiedLink ? <Check size={14} /> : <Share2 size={14} />}
            {copiedLink ? "Copied" : "Share list"}
          </Button>
        }
        stats={
          stats && stats.totalTargetCost > 0
            ? [{ icon: <DollarSign size={16} />, label: `$${stats.totalTargetCost.toFixed(2)} in target prices` }]
            : []
        }
        divider={!showTabs}
      />

      {showTabs && (
        <div className="mb-6 flex flex-wrap gap-x-8 border-b border-line">
          <FilterTabs
            tabs={priorityTabs}
            value={priorityFilter}
            onChange={setPriorityFilter}
            label="Priority"
            className="border-b-0"
          />
          <FilterTabs tabs={kindTabs} value={kindFilter} onChange={setKindFilter} label="Type" className="border-b-0" />
        </div>
      )}

      <div ref={resultsRef} tabIndex={-1} className="outline-none">
        {retrying ? (
          <PageSkeleton variant="covers" header={false} label="Loading your buylist" gridClassName={coverGridClass} />
        ) : error ? (
          <ErrorState
            title="Couldn’t load your buylist"
            description={error.message}
            action={
              <Button
                onClick={() => {
                  refetch();
                  refetchStats();
                }}
                variant="secondary"
              >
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
                onPurchased={() => setBuying(item)}
                onRemove={() => remove(item)}
                removing={removing.has(item.id)}
              />
            ))}
          </div>
        ) : filtered ? (
          <EmptyState
            icon={<ShoppingCart size={48} />}
            title="No items match your filters"
            action={
              <Button
                onClick={() => {
                  setPriorityFilter("ALL");
                  setKindFilter("ALL");
                }}
                variant="secondary"
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={<ShoppingCart size={48} />}
            title="Your buylist is empty"
            description="Add a game to it from the game’s page."
            action={<Button href="/games">Browse games</Button>}
          />
        )}
      </div>

      {buying && (
        <AddCopyFlow
          // A product item is that exact product; for a release item, any product holding it will do
          releaseId={buying.product ? undefined : buying.release?.id}
          product={buying.product ?? undefined}
          onAdded={() => remove(buying, true)}
          onDone={() => setBuying(undefined)}
        />
      )}
    </PageShell>
  );
}

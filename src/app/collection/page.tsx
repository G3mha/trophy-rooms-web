"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@apollo/client";
import { toast } from "sonner";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import { Package, Plus } from "lucide-react";
import {
  GET_MY_COLLECTION,
  GET_COLLECTION_STATS,
} from "@/graphql/queries";
import { REMOVE_FROM_COLLECTION } from "@/graphql/mutations";
import {
  PageShell,
  PageSkeleton,
  EmptyState,
  ErrorState,
  Button,
  CollectionItemCard,
  AddToCollectionModal,
  FilterTabs,
  CatalogHero,
  type FilterTab,
} from "@/components";
import type { GameRegion } from "@/components/CollectionItemCard";
import { coverGridClass } from "@/components/CardCover";

interface Game {
  id: string;
  title: string;
  coverUrl?: string | null;
}

interface Platform {
  id: string;
  name: string;
  slug: string;
}

interface Bundle {
  id: string;
  name: string;
  coverUrl?: string | null;
}

interface CollectionItem {
  id: string;
  gameId?: string | null;
  game?: Game | null;
  bundleId?: string | null;
  bundle?: Bundle | null;
  platformId?: string | null;
  platform?: Platform | null;
  gameVersionId?: string | null;
  hasDisc: boolean;
  hasBox: boolean;
  hasManual: boolean;
  hasExtras: boolean;
  isDigital: boolean;
  isSealed: boolean;
  region: GameRegion;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface RegionCount {
  region: GameRegion;
  count: number;
}

interface CollectionStats {
  totalItems: number;
  sealedCount: number;
  completeCount: number;
  byRegion: RegionCount[];
}

// A collection item holds exactly one game or one bundle
function itemSubject(item: CollectionItem) {
  if (item.game) {
    const { id, title, coverUrl } = item.game;
    return { id, title, coverUrl, href: `/games/${id}` };
  }
  if (item.bundle) {
    const { id, name, coverUrl } = item.bundle;
    return { id, title: name, coverUrl, href: `/bundles/${id}` };
  }
  return null;
}

type FilterRegion = GameRegion | "ALL";
type FilterType = "ALL" | "SEALED" | "COMPLETE";

const REGION_TAB_CONFIG: { label: string; value: FilterRegion }[] = [
  { label: "All", value: "ALL" },
  { label: "NTSC-U", value: "NTSC_U" },
  { label: "PAL", value: "PAL" },
  { label: "NTSC-J", value: "NTSC_J" },
  { label: "Other", value: "OTHER" },
];

export default function CollectionPage() {
  const { isSignedIn, isLoaded } = useAuth();
  const [regionFilter, setRegionFilter] = useState<FilterRegion>("ALL");
  const [typeFilter, setTypeFilter] = useState<FilterType>("ALL");
  const [editingItem, setEditingItem] = useState<CollectionItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const queryVariables: {
    region?: GameRegion;
    isSealed?: boolean;
    isComplete?: boolean;
  } = {};

  if (regionFilter !== "ALL") {
    queryVariables.region = regionFilter;
  }
  if (typeFilter === "SEALED") {
    queryVariables.isSealed = true;
  }
  if (typeFilter === "COMPLETE") {
    queryVariables.isComplete = true;
  }

  const { data, previousData, loading, error, refetch } = useQuery(GET_MY_COLLECTION, {
    variables: queryVariables,
    skip: !isSignedIn,
  });

  const { data: statsData } = useQuery(GET_COLLECTION_STATS, {
    skip: !isSignedIn,
  });

  const [removeFromCollection] = useMutation(
    REMOVE_FROM_COLLECTION,
    {
      // By name, so Apollo refetches the visible list with its current filter
      refetchQueries: ["GetMyCollection", "GetCollectionStats"],
      onCompleted: () => toast.success("Item removed from collection."),
      onError: (error) => toast.error(error.message || "Failed to remove item."),
    }
  );

  // A filter change refetches: keep the page and filters up so focus stays on the tab
  const shown = data ?? previousData;
  const items: CollectionItem[] = shown?.myCollection || [];
  const stats: CollectionStats = useMemo(
    () =>
      statsData?.collectionStats || {
        totalItems: 0,
        sealedCount: 0,
        completeCount: 0,
        byRegion: [],
      },
    [statsData]
  );

  const regionTabs: FilterTab<FilterRegion>[] = useMemo(() => {
    return REGION_TAB_CONFIG.map((tab) =>
      tab.value === "ALL"
        ? tab
        : { ...tab, count: stats.byRegion.find((r) => r.region === tab.value)?.count || 0 }
    );
  }, [stats]);

  const typeTabs: FilterTab<FilterType>[] = [
    { label: "All items", value: "ALL" },
    { label: "Sealed", value: "SEALED", count: stats.sealedCount },
    { label: "Complete", value: "COMPLETE", count: stats.completeCount },
  ];

  if (!isLoaded || (isSignedIn && loading && !shown)) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="covers" label="Loading your collection" gridClassName={coverGridClass} />
      </PageShell>
    );
  }

  if (!isSignedIn) {
    return <RedirectToSignIn />;
  }

  const handleRemove = async (id: string) => {
    if (confirm("Are you sure you want to remove this item from your collection?")) {
      await removeFromCollection({ variables: { id } });
    }
  };

  const handleEdit = (item: CollectionItem) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const editingSubject = editingItem && itemSubject(editingItem);

  return (
    <PageShell className="py-10">
      <CatalogHero
        title="My Collection"
        titleMeta={
          statsData ? (stats.totalItems === 1 ? "1 item" : `${stats.totalItems} items`) : undefined
        }
      />

      <div className="mb-6 flex flex-wrap gap-x-8 border-b border-line">
        <FilterTabs
          tabs={regionTabs}
          value={regionFilter}
          onChange={setRegionFilter}
          label="Region"
          className="border-b-0"
        />
        <FilterTabs
          tabs={typeTabs}
          value={typeFilter}
          onChange={setTypeFilter}
          label="Condition"
          className="border-b-0"
        />
      </div>

      {error ? (
        <ErrorState
          title="Couldn’t load your collection"
          action={
            <Button onClick={() => refetch()} variant="secondary">
              Try again
            </Button>
          }
        />
      ) : items.length > 0 ? (
        <div className={coverGridClass}>
          {items.map((item) => {
            const subject = itemSubject(item);
            if (!subject) return null;
            return (
              <CollectionItemCard
                key={item.id}
                title={subject.title}
                coverUrl={subject.coverUrl}
                href={subject.href}
                platform={item.platform}
                hasDisc={item.hasDisc}
                hasBox={item.hasBox}
                hasManual={item.hasManual}
                hasExtras={item.hasExtras}
                isSealed={item.isSealed}
                region={item.region}
                notes={item.notes}
                onEdit={() => handleEdit(item)}
                onRemove={() => handleRemove(item.id)}
              />
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Package size={48} />}
          title={
            regionFilter === "ALL" && typeFilter === "ALL"
              ? "Your collection is empty"
              : "No items match your filters"
          }
          description={
            regionFilter === "ALL" && typeFilter === "ALL"
              ? "Start cataloging your physical game collection. Track what components you have, region, and condition."
              : "Try adjusting your filters to see more items."
          }
          action={
            regionFilter === "ALL" && typeFilter === "ALL" ? (
              <Button href="/games">
                <Plus size={16} />
                Browse games to add
              </Button>
            ) : (
              <Button
                onClick={() => {
                  setRegionFilter("ALL");
                  setTypeFilter("ALL");
                }}
                variant="secondary"
              >
                Clear filters
              </Button>
            )
          }
        />
      )}

      {editingItem && editingSubject && (
        <AddToCollectionModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          game={editingSubject}
          editingItem={editingItem}
        />
      )}
    </PageShell>
  );
}

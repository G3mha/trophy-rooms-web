"use client";

import { useRef, useState } from "react";
import { useQuery } from "@apollo/client";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import { Package } from "lucide-react";
import { GET_MY_COPIES } from "@/graphql/queries";
import {
  PageShell,
  PageSkeleton,
  EmptyState,
  ErrorState,
  Button,
  CollectionItemCard,
  CollectionSelector,
  FilterTabs,
  CatalogHero,
  type FilterTab,
} from "@/components";
import { AddCopyFlow, type Copy } from "@/components/AddCopyFlow";
import { coverGridClass } from "@/components/CardCover";
import { REGION_CODES } from "@/lib/product-labels";

type Kind = "ALL" | "SEALED" | "COMPLETE";

const isComplete = (copy: Copy) => copy.hasDisc && copy.hasBox && copy.hasManual;

const copiesLabel = (count: number) => (count === 1 ? "1 copy" : `${count} copies`);

export default function CollectionPage() {
  const { isSignedIn, isLoaded } = useAuth();
  const [region, setRegion] = useState("ALL");
  const [kind, setKind] = useState<Kind>("ALL");
  const [editing, setEditing] = useState<Copy>();
  // Where focus goes after a removal takes the card it came from: the first card, else this region
  const resultsRef = useRef<HTMLDivElement>(null);

  const { data, loading, error, refetch } = useQuery<{ myCollection: Copy[] | null }>(GET_MY_COPIES, {
    skip: !isSignedIn,
  });

  if (!isLoaded || (isSignedIn && loading && !data)) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="covers" label="Loading your collection" gridClassName={coverGridClass} />
      </PageShell>
    );
  }

  if (!isSignedIn) {
    return <RedirectToSignIn />;
  }

  // Counts and filters come from the list itself: there's no stats query
  const copies = data?.myCollection ?? [];
  const regionCounts = new Map<string, number>();
  for (const copy of copies) {
    const key = copy.product.region ?? "OTHER";
    regionCounts.set(key, (regionCounts.get(key) ?? 0) + 1);
  }
  const regionTabs: FilterTab<string>[] = [
    { label: "All", value: "ALL" },
    ...Object.entries(REGION_CODES)
      .filter(([value]) => regionCounts.has(value))
      .map(([value, label]) => ({ label, value, count: regionCounts.get(value) })),
  ];
  const kindTabs: FilterTab<Kind>[] = [
    { label: "All", value: "ALL" },
    { label: "Sealed", value: "SEALED", count: copies.filter((copy) => copy.isSealed).length },
    { label: "Complete", value: "COMPLETE", count: copies.filter(isComplete).length },
  ];
  const shown = copies.filter(
    (copy) =>
      (region === "ALL" || (copy.product.region ?? "OTHER") === region) &&
      (kind === "ALL" || (kind === "SEALED" ? copy.isSealed : isComplete(copy))),
  );
  const clearFilters = () => {
    setRegion("ALL");
    setKind("ALL");
  };

  return (
    <PageShell className="py-10">
      <CatalogHero
        title="My collection"
        titleMeta={copies.length > 0 ? copiesLabel(copies.length) : undefined}
        action={copies.length > 0 ? <CollectionSelector compact /> : undefined}
        divider={copies.length === 0}
      />

      {copies.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-x-8 border-b border-line">
          <FilterTabs tabs={regionTabs} value={region} onChange={setRegion} label="Region" className="border-b-0" />
          <FilterTabs tabs={kindTabs} value={kind} onChange={setKind} label="Condition" className="border-b-0" />
        </div>
      )}

      <div ref={resultsRef} tabIndex={-1} className="outline-none">
        {error ? (
          <ErrorState
            title="Couldn’t load your collection"
            description={error.message}
            action={
              <Button onClick={() => refetch()} variant="secondary">
                Try again
              </Button>
            }
          />
        ) : shown.length > 0 ? (
          <div className={coverGridClass}>
            {shown.map((copy) => (
              <CollectionItemCard key={copy.id} copy={copy} onEdit={() => setEditing(copy)} />
            ))}
          </div>
        ) : copies.length > 0 ? (
          <EmptyState
            icon={<Package size={48} />}
            title="No copies match your filters"
            action={
              <Button onClick={clearFilters} variant="secondary">
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={<Package size={48} />}
            title="Your collection is empty"
            description="Add the games you own, down to the box and manual."
            action={<CollectionSelector />}
          />
        )}
      </div>

      {editing && <AddCopyFlow copy={editing} onDone={() => setEditing(undefined)} focusAfterRemove={resultsRef} />}
    </PageShell>
  );
}

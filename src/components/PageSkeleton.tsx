import { coverGridClass } from "./CardCover";
import { cn } from "@/lib/utils";
import { Skeleton } from "./Skeleton";

type PageSkeletonProps = {
  // covers: game cover grid; cards: covers with two text lines under each;
  // rows: stacked list or table rows; detail: one game, bundle or DLC;
  // profile: a user's header, then two rows of covers
  variant: "covers" | "cards" | "rows" | "detail" | "profile";
  label?: string;
  // Off when the page already shows its own heading while loading
  header?: boolean;
  count?: number;
  // The page's own grid class, so skeleton columns follow its breakpoints
  gridClassName?: string;
};

const DEFAULT_COUNT = { covers: 12, cards: 6, rows: 8, detail: 4, profile: 4 };

function Row() {
  return (
    <div className="flex h-[52px] items-center gap-3">
      <Skeleton className="size-8 flex-none" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Skeleton className="h-3 w-full max-w-[260px]" />
        <Skeleton className="h-2.5 w-[40%]" />
      </div>
    </div>
  );
}

function Rows({ items }: { items: number[] }) {
  return (
    // Lines between rows only, like the lists they stand in for: the line above is the heading's or the tabs'
    <div className="flex flex-col divide-y divide-line">
      {items.map((i) => (
        <Row key={i} />
      ))}
    </div>
  );
}

export function PageSkeleton({
  variant,
  label = "Loading",
  // A detail page's title sits beside its cover, not above it
  header = variant !== "detail" && variant !== "profile",
  count = DEFAULT_COUNT[variant],
  gridClassName,
}: PageSkeletonProps) {
  const items = Array.from({ length: count }, (_, i) => i);

  return (
    <div
      className="flex w-full flex-col gap-6"
      role="status"
      aria-label={label}
    >
      {header && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-9 w-[min(320px,80%)]" />
          <Skeleton className="h-3.5 w-[min(460px,95%)]" />
        </div>
      )}

      {variant === "covers" && (
        <div className={gridClassName ?? coverGridClass}>
          {items.map((i) => (
            <Skeleton key={i} className="aspect-[3/4] w-full" />
          ))}
        </div>
      )}

      {variant === "cards" && (
        <div className={gridClassName ?? coverGridClass}>
          {items.map((i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="aspect-[3/4] w-full" />
              <Skeleton className="h-3 w-full max-w-[200px]" />
              <Skeleton className="h-2.5 w-[55%]" />
            </div>
          ))}
        </div>
      )}

      {variant === "rows" && <Rows items={items} />}

      {variant === "profile" && (
        <div className="flex flex-col gap-12">
          <div className="border-b border-line pb-8">
            <div className="flex items-center gap-4 sm:gap-6">
              <Skeleton className="size-16 flex-none rounded-full sm:size-[88px]" />
              <div className="flex min-w-0 flex-col gap-2">
                <Skeleton className="h-10 w-[200px] max-w-full" />
                <Skeleton className="h-[13px] w-[140px]" />
              </div>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-[53px] w-20" />
              ))}
            </div>
            {/* The tier bar and its counts */}
            <Skeleton className="mt-6 h-1.5 max-w-md" />
            <Skeleton className="mt-3 h-5 w-[220px] max-w-full" />
          </div>
          {[0, 1].map((row) => (
            <div key={row} className={coverGridClass}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Skeleton
                  key={i}
                  className={cn(
                    "aspect-[3/4] w-full",
                    i >= 4 ? "max-lg:hidden" : i >= 2 ? "max-sm:hidden" : ""
                  )}
                />
              ))}
            </div>
          ))}
        </div>
      )}

      {variant === "detail" && (
        <>
          <div className="flex flex-col gap-6 sm:flex-row">
            <Skeleton className="aspect-[3/4] w-[200px] max-w-full flex-none" />
            <div className="flex min-w-0 flex-1 flex-col gap-3 pt-2">
              <Skeleton className="h-9 w-[min(320px,80%)]" />
              <Skeleton className="h-3.5 w-[min(260px,70%)]" />
            </div>
          </div>
          <Rows items={items} />
        </>
      )}
    </div>
  );
}

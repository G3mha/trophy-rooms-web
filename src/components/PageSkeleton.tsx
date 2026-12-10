import { Skeleton } from "./Skeleton";
import { cn } from "@/lib/utils";

type PageSkeletonProps = {
  // covers: game cover grid; cards: covers with two text lines under each;
  // rows: stacked list or table rows; detail: one game, bundle or DLC;
  // profile: a user's header card
  variant: "covers" | "cards" | "rows" | "detail" | "profile";
  label?: string;
  // Off when the page already shows its own heading while loading
  header?: boolean;
  count?: number;
  // The page's own grid class, so skeleton columns follow its breakpoints
  gridClassName?: string;
};

const DEFAULT_COUNT = { covers: 12, cards: 6, rows: 8, detail: 4, profile: 4 };

const COVERS_GRID = "grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6";
const CARDS_GRID = "grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4";

function Row() {
  return (
    <div className="flex h-[52px] items-center gap-3 border-b border-line">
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
    <div className="flex flex-col border-t border-line">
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
        <div className={cn(COVERS_GRID, gridClassName)}>
          {items.map((i) => (
            <Skeleton key={i} className="aspect-[3/4] w-full" />
          ))}
        </div>
      )}

      {variant === "cards" && (
        <div className={cn(CARDS_GRID, gridClassName)}>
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
        <>
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <Skeleton className="size-20 flex-none rounded-full" />
            <div className="flex min-w-0 flex-col items-center gap-3 sm:items-start">
              <Skeleton className="h-6 w-[200px]" />
              <Skeleton className="h-3 w-[280px] max-w-full" />
            </div>
          </div>
          <Rows items={items} />
        </>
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

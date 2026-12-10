import { cn } from "@/lib/utils";

// A placeholder block shaped like the content it stands in for. Size it with
// a className; it is hidden from screen readers, so label the loading region.
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-[pulse_1.5s_ease-in-out_infinite] rounded-sm bg-white/[0.06] motion-reduce:animate-none",
        className
      )}
      aria-hidden="true"
    />
  );
}

import { cn } from "@/lib/utils";

export function PageShell({
  width = "standard",
  className,
  children,
}: {
  width?: "standard" | "reading";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-[clamp(16px,3vw,40px)]",
        width === "reading" ? "max-w-[720px]" : "max-w-[1240px]",
        className
      )}
    >
      {children}
    </div>
  );
}

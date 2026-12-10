import { cn } from "@/lib/utils";
import { BookMarked } from "lucide-react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon = <BookMarked size={32} />,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center px-6 py-16 text-center",
        className
      )}
    >
      <div className="mb-4 text-fg-3 [&_svg]:size-8">{icon}</div>
      <h3 className="text-base font-medium text-fg">{title}</h3>
      {description && (
        <p className="mt-1 max-w-[420px] text-sm text-fg-2">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

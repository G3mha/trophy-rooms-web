import { TriangleAlert } from "lucide-react";

interface ErrorStateProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}

export function ErrorState({
  title = "Something went wrong",
  description,
  action,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <TriangleAlert size={32} className="mb-4 text-destructive" />
      <h3 className="text-base font-medium text-fg">{title}</h3>
      {description && (
        <p className="mt-1 max-w-[420px] text-sm text-fg-2">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

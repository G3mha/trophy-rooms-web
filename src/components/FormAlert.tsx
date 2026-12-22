import { TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

interface FormAlertProps {
  message: React.ReactNode;
  className?: string;
}

export function FormAlert({ message, className }: FormAlertProps) {
  return (
    <div
      className={cn("flex items-start gap-2 text-sm text-destructive", className)}
      role="alert"
    >
      <TriangleAlert size={16} className="mt-0.5 shrink-0" />
      <p>{message}</p>
    </div>
  );
}

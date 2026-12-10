import { getInitials } from "@/lib/avatar-utils";
import { cn } from "@/lib/utils";
import { AppImage } from "./AppImage";

// A round avatar: the user's picture, or their initials on a neutral surface.
export function UserAvatar({
  name,
  userId,
  avatarUrl,
  className,
}: {
  name?: string | null;
  userId: string;
  avatarUrl?: string | null;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface text-xs font-semibold text-fg-2 ring-1 ring-line-strong",
        className
      )}
    >
      <AppImage src={avatarUrl} alt="" className="size-full object-cover" fallback={<span aria-hidden>{getInitials(name, userId)}</span>} />
    </span>
  );
}

// "just now", "5m ago" up to "3w ago". From 30 days on it shows the date,
// "Mar 4" this year and "Mar 4, 2025" before.
export function formatTimeAgo(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const mins = Math.floor((now.getTime() - date.getTime()) / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);

  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}

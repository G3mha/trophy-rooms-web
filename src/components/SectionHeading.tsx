import Link from "next/link";

// The heading row that opens a page section: an h2, then a count or a link on the right.
export function SectionHeading({
  title,
  id,
  count,
  link,
}: {
  title: React.ReactNode;
  id?: string;
  count?: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
      <h2 id={id} className="heading-display min-w-0 break-words text-[24px]">
        {title}
      </h2>
      {count && <span className="text-sm tabular-nums text-fg-3">{count}</span>}
      {link && (
        <Link
          href={link.href}
          className="rounded-sm text-[13px] text-fg-2 transition-colors duration-150 hover:text-fg focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          {link.label}
        </Link>
      )}
    </div>
  );
}

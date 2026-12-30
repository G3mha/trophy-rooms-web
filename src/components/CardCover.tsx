import { AppImage } from "./AppImage";
import { PlatformIcons } from "./PlatformIcon";

/**
 * 3:4 cover with a hairline ring. Without art it shows the title's first letter. `tag` sits on its
 * bottom-left corner, like a copy's CopyTag.
 */
export function CardCover({ src, title, tag }: { src?: string | null; title: string; tag?: React.ReactNode }) {
  return (
    <div className="relative aspect-[3/4] overflow-hidden rounded-sm bg-surface ring-1 ring-white/[0.06]">
      <AppImage
        src={src}
        alt=""
        className="size-full object-cover"
        fallback={
          <div aria-hidden className="heading-display flex size-full items-center justify-center text-4xl text-fg-3">
            {title.trim().charAt(0).toUpperCase()}
          </div>
        }
      />
      {tag && <div className="absolute bottom-1.5 left-1.5">{tag}</div>}
    </div>
  );
}

export const coverGridClass = "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-6";

export const cardLinkClass =
  "group block min-w-0 rounded-sm focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";
export const cardTitleClass =
  "mt-2.5 line-clamp-2 text-sm font-medium text-fg decoration-line-strong underline-offset-4 group-hover:underline group-focus-visible:underline";
export const cardSubClass = "truncate text-[13px] text-fg-3";

/**
 * A card's title led by its platform logos. Leading, they stay against the
 * text however the title wraps, and the two-line clamp never cuts them off.
 */
export function CardTitle({ title, platforms = [] }: { title: string; platforms?: { slug: string; name: string }[] }) {
  return (
    <div className="flex items-start">
      {/* mt-3 is the title's mt-2.5 plus 2px, centering 16px logos on its 20px first line */}
      <span className="mt-3 flex shrink-0">
        <PlatformIcons platforms={platforms} />
      </span>
      <h3 className={cardTitleClass}>{title}</h3>
    </div>
  );
}
export const cardActionClass =
  "rounded-sm p-1 text-fg-3 transition-colors duration-150 hover:text-fg focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

/**
 * One round button on the cover's corner, like the pencil that edits a card. The card is
 * `group/card relative`. It shows on hover or focus where a pointer can hover, and always on touch screens.
 */
export function CardAction({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute top-2 right-2 z-10 rounded-full bg-bg [@media(hover:hover)]:opacity-0 group-hover/card:opacity-100 group-focus-within/card:opacity-100">
      {children}
    </div>
  );
}

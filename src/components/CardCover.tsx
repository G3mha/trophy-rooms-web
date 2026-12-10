import { AppImage } from "./AppImage";

/** 3:4 cover with a hairline ring. Without art it shows the title's first letter. */
export function CardCover({ src, title }: { src?: string | null; title: string }) {
  return (
    <div className="aspect-[3/4] overflow-hidden rounded-sm bg-surface ring-1 ring-white/[0.06]">
      <AppImage
        src={src}
        alt={title}
        className="size-full object-cover"
        fallback={
          <div className="heading-display flex size-full items-center justify-center text-4xl text-fg-3">
            {title.trim().charAt(0).toUpperCase()}
          </div>
        }
      />
    </div>
  );
}

export const cardLinkClass =
  "group block min-w-0 rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg";
export const cardTitleClass =
  "mt-2.5 line-clamp-2 text-sm font-medium text-fg decoration-line-strong underline-offset-4 group-hover:underline";
export const cardSubClass = "truncate text-[13px] text-fg-3";

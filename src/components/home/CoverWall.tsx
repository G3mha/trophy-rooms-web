import Link from "next/link";
import { AppImage } from "../AppImage";
import { cn } from "@/lib/utils";

export interface WallCover {
  href: string;
  title: string;
  coverUrl: string;
  platinumed: boolean;
}

/** Eight covers beside the home headline. Phones get the first four in one row. */
export function CoverWall({ covers }: { covers: WallCover[] }) {
  return (
    <div className="grid grid-cols-4 gap-3 md:pb-7">
      {covers.map((cover, index) => (
        <Link
          key={cover.href}
          href={cover.href}
          aria-label={cover.title + (cover.platinumed ? ", platinum earned" : "")}
          className={cn(
            "relative block aspect-[3/4] overflow-hidden rounded-sm bg-surface ring-1 ring-white/[0.06]",
            "focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
            index % 2 === 1 && "md:translate-y-7",
            index >= 4 && "max-md:hidden"
          )}
        >
          <AppImage src={cover.coverUrl} alt="" className="size-full object-cover" />
          {cover.platinumed && (
            <i className="absolute bottom-2 left-2 size-2.5 rounded-full bg-platinum shadow-[0_0_0_3px_rgba(11,11,12,0.8)]" />
          )}
        </Link>
      ))}
    </div>
  );
}

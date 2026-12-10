"use client";

import Link from "next/link";
import { Disc, Package, BookOpen, Gift, Lock, Pencil, Trash2 } from "lucide-react";
import { CardCover, cardLinkClass, cardSubClass, cardTitleClass } from "./CardCover";

export type GameRegion = "NTSC_U" | "PAL" | "NTSC_J" | "OTHER";

const REGION_LABELS: Record<GameRegion, string> = {
  NTSC_U: "NTSC-U",
  PAL: "PAL",
  NTSC_J: "NTSC-J",
  OTHER: "Other",
};

interface Platform {
  id: string;
  name: string;
  slug: string;
}

interface CollectionItemCardProps {
  // A game or a bundle: the card only needs what to show and where it links
  title: string;
  coverUrl?: string | null;
  href: string;
  platform?: Platform | null;
  hasDisc: boolean;
  hasBox: boolean;
  hasManual: boolean;
  hasExtras: boolean;
  isSealed: boolean;
  region: GameRegion;
  notes?: string | null;
  onEdit?: () => void;
  onRemove?: () => void;
}

const actionClass =
  "rounded-sm p-1 text-fg-3 transition-colors duration-150 hover:text-fg focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export function CollectionItemCard({
  title,
  coverUrl,
  href,
  platform,
  hasDisc,
  hasBox,
  hasManual,
  hasExtras,
  isSealed,
  region,
  notes,
  onEdit,
  onRemove,
}: CollectionItemCardProps) {
  const isComplete = hasDisc && hasBox && hasManual;
  const parts = [
    { has: hasDisc, label: "Disc", Icon: Disc },
    { has: hasBox, label: "Box", Icon: Package },
    { has: hasManual, label: "Manual", Icon: BookOpen },
    { has: hasExtras, label: "Extras", Icon: Gift },
  ].filter((p) => p.has);

  return (
    <div className="min-w-0">
      <Link href={href} className={cardLinkClass}>
        <CardCover src={coverUrl} title={title} />
        <h3 className={cardTitleClass}>{title}</h3>
      </Link>
      <p className={cardSubClass}>
        {[platform?.name, REGION_LABELS[region]].filter(Boolean).join(" · ")}
      </p>

      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-fg-2">
        {parts.map(({ label, Icon }) => (
          <span key={label} className="inline-flex items-center gap-1" title={label}>
            <Icon size={13} aria-hidden />
            {label}
          </span>
        ))}
        {isSealed && (
          <span className="inline-flex items-center gap-1">
            <Lock size={13} aria-hidden />
            Sealed
          </span>
        )}
        {isComplete && <span>Complete</span>}
      </div>

      {notes && <p className={`${cardSubClass} mt-1 line-clamp-2 whitespace-normal`}>{notes}</p>}

      {(onEdit || onRemove) && (
        <div className="mt-1 -ml-1 flex gap-1">
          {onEdit && (
            <button className={actionClass} onClick={onEdit} title="Edit" aria-label="Edit">
              <Pencil size={14} />
            </button>
          )}
          {onRemove && (
            <button className={actionClass} onClick={onRemove} title="Remove" aria-label="Remove">
              <Trash2 size={14} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

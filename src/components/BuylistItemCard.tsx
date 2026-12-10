"use client";

import Link from "next/link";
import { ArrowUp, ArrowRight, ArrowDown, Check, Trash2 } from "lucide-react";
import { CardCover, cardActionClass, cardLinkClass, cardSubClass, cardTitleClass } from "./CardCover";

export type BuylistCardItem = {
  gameId: string | null;
  dlcId: string | null;
  bundleId: string | null;
  priority: "HIGH" | "MEDIUM" | "LOW";
  notes: string | null;
  estimatedPrice: number | null;
  itemType: "GAME" | "DLC" | "BUNDLE";
  displayTitle: string;
  displayCoverUrl: string | null;
};

const PRIORITIES = {
  HIGH: { Icon: ArrowUp, label: "High priority" },
  MEDIUM: { Icon: ArrowRight, label: "Medium priority" },
  LOW: { Icon: ArrowDown, label: "Low priority" },
};

const TYPE_PREFIX = { GAME: "", DLC: "DLC · ", BUNDLE: "Bundle · " };

function itemHref(item: BuylistCardItem) {
  if (item.gameId) return `/games/${item.gameId}`;
  if (item.dlcId) return `/dlcs/${item.dlcId}`;
  if (item.bundleId) return `/bundles/${item.bundleId}`;
  return "#";
}

export function BuylistItemCard({
  item,
  onPurchased,
  onRemove,
  removing,
}: {
  item: BuylistCardItem;
  onPurchased?: () => void;
  onRemove?: () => void;
  removing?: boolean;
}) {
  const title = item.displayTitle;
  const { Icon, label } = PRIORITIES[item.priority];

  return (
    <div className="min-w-0">
      <Link href={itemHref(item)} className={cardLinkClass}>
        <CardCover src={item.displayCoverUrl} title={title} />
        <h3 className={cardTitleClass}>{title}</h3>
      </Link>
      <p className={`${cardSubClass} flex items-center gap-1 text-fg-2`}>
        {TYPE_PREFIX[item.itemType] && <span>{TYPE_PREFIX[item.itemType]}</span>}
        <Icon size={13} aria-hidden className="shrink-0" />
        <span className="truncate">{label}</span>
      </p>
      {item.estimatedPrice !== null && (
        <p className="mt-0.5 text-[13px] tabular-nums text-fg-2">${item.estimatedPrice.toFixed(2)}</p>
      )}
      {item.notes && <p className="mt-1 line-clamp-2 text-[13px] text-fg-3">{item.notes}</p>}

      {(onPurchased || onRemove) && (
        <div className="mt-1 -ml-1 flex gap-1">
          {onPurchased && (
            <button className={cardActionClass} onClick={onPurchased} aria-label={`Mark ${title} as purchased`}>
              <Check size={14} />
            </button>
          )}
          {onRemove && (
            <button
              className={`${cardActionClass} disabled:opacity-50`}
              onClick={onRemove}
              disabled={removing}
              aria-label={`Remove ${title}`}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

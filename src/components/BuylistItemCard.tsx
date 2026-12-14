"use client";

import Link from "next/link";
import { ArrowUp, ArrowRight, ArrowDown, Check, Trash2 } from "lucide-react";
import { gameHref, productHref } from "@/lib/links";
import { productLine } from "@/lib/product-labels";
import type { CopyProduct } from "./AddCopyFlow";
import { CardCover, cardActionClass, cardLinkClass, cardSubClass, cardTitleClass } from "./CardCover";
import { PlatformIcons } from "./PlatformIcon";

/** A buylist item as BuylistItemFields selects it: exactly one of release and product is set */
export interface BuylistCardItem {
  id: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  targetPrice?: number | null;
  notes?: string | null;
  release?: {
    id: string;
    coverUrl?: string | null;
    platform: { slug: string; name: string };
    edition: { name: string; game: { slug: string; title: string } };
  } | null;
  product?: CopyProduct | null;
}

const PRIORITIES = {
  HIGH: { Icon: ArrowUp, label: "High priority" },
  MEDIUM: { Icon: ArrowRight, label: "Medium priority" },
  LOW: { Icon: ArrowDown, label: "Low priority" },
};

/** Where the item links, its art and name, and the line under the name */
function describe({ release, product }: BuylistCardItem) {
  if (product) {
    return {
      href: productHref(product.id),
      cover: product.frontImageUrl ?? product.releases?.[0]?.coverUrl,
      title: product.name,
      line: (
        <>
          <PlatformIcons platforms={product.platform ? [product.platform] : []} />
          {productLine(product)}
        </>
      ),
    };
  }
  return {
    href: gameHref(release!.edition.game.slug, release!.id),
    cover: release!.coverUrl,
    title: release!.edition.game.title,
    line: (
      <>
        <PlatformIcons platforms={[release!.platform]} />
        {release!.edition.name}
      </>
    ),
  };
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
  const { href, cover, title, line } = describe(item);
  const { Icon, label } = PRIORITIES[item.priority];

  return (
    <div className="min-w-0">
      <Link href={href} className={cardLinkClass}>
        <CardCover src={cover} title={title} />
        <h3 className={cardTitleClass}>{title}</h3>
      </Link>
      <p className={cardSubClass}>{line}</p>
      <p className={`${cardSubClass} flex items-center gap-1 text-fg-2`}>
        <Icon size={13} aria-hidden className="shrink-0" />
        <span className="truncate">{label}</span>
      </p>
      {item.targetPrice != null && (
        <p className="mt-0.5 text-[13px] tabular-nums text-fg-2">Target ${item.targetPrice.toFixed(2)}</p>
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

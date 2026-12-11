"use client";

import Link from "next/link";
import { Disc, Package, BookOpen, Gift, Lock, Pencil } from "lucide-react";
import { productHref } from "@/lib/links";
import { CONDITIONS, mediumLabel, productLine } from "@/lib/product-labels";
import type { Copy } from "./AddCopyFlow";
import { CardCover, cardActionClass, cardLinkClass, cardSubClass, cardTitleClass } from "./CardCover";

/** One copy in the collection grid: its product's art, what came with it, and an edit button */
export function CollectionItemCard({ copy, onEdit }: { copy: Copy; onEdit?: () => void }) {
  const { product } = copy;
  const isComplete = copy.hasDisc && copy.hasBox && copy.hasManual;
  const parts = [
    { has: copy.hasDisc, label: mediumLabel(product.format), Icon: Disc },
    { has: copy.hasBox, label: "Box", Icon: Package },
    { has: copy.hasManual, label: "Manual", Icon: BookOpen },
    { has: copy.hasExtras, label: "Extras", Icon: Gift },
  ].filter((p) => p.has);

  return (
    <div className="min-w-0">
      <Link href={productHref(product.id)} className={cardLinkClass}>
        <CardCover src={product.frontImageUrl ?? product.releases[0]?.coverUrl} title={product.name} />
        <h3 className={cardTitleClass}>{product.name}</h3>
      </Link>
      <p className={cardSubClass}>{product.platform?.name}</p>
      <p className={cardSubClass}>{productLine(product)}</p>

      {(parts.length > 0 || copy.isSealed || copy.condition) && (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-fg-2">
          {parts.map(({ label, Icon }) => (
            <span key={label} className="inline-flex items-center gap-1">
              <Icon size={13} aria-hidden />
              {label}
            </span>
          ))}
          {copy.isSealed && (
            <span className="inline-flex items-center gap-1">
              <Lock size={13} aria-hidden />
              Sealed
            </span>
          )}
          {isComplete && <span>Complete</span>}
          {copy.condition && <span>{CONDITIONS[copy.condition]}</span>}
        </div>
      )}

      {copy.notes && <p className={`${cardSubClass} mt-1 line-clamp-2 whitespace-normal`}>{copy.notes}</p>}

      {onEdit && (
        <div className="mt-1 -ml-1 flex gap-1">
          <button className={cardActionClass} onClick={onEdit} aria-label={`Edit your copy of ${product.name}`}>
            <Pencil size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

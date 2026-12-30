"use client";

import Link from "next/link";
import { Pencil } from "lucide-react";
import { productHref } from "@/lib/links";
import { CONDITIONS, productLine } from "@/lib/product-labels";
import type { Copy } from "./AddCopyFlow";
import { CardAction, CardCover, CardTitle, cardLinkClass, cardSubClass } from "./CardCover";
import { CopyTag } from "./CopyLine";
import { Button } from "./ui/button";

/** One copy in the collection grid: its product's art, what came with it, and an edit button */
export function CollectionItemCard({ copy, onEdit }: { copy: Copy; onEdit?: () => void }) {
  const { product } = copy;

  return (
    <div className="group/card relative min-w-0">
      <Link href={productHref(product.id)} className={cardLinkClass}>
        <CardCover
          src={product.frontImageUrl ?? product.releases[0]?.coverUrl}
          title={product.name}
          tag={<CopyTag copy={copy} format={product.format} />}
        />
        <CardTitle title={product.name} platforms={product.platform ? [product.platform] : []} />
      </Link>
      <p className={cardSubClass}>{productLine(product)}</p>

      {copy.condition && <p className="mt-0.5 text-[13px] text-fg-2">{CONDITIONS[copy.condition]}</p>}

      {copy.notes && <p className={`${cardSubClass} mt-1 line-clamp-2 whitespace-normal`}>{copy.notes}</p>}

      {onEdit && (
        <CardAction>
          <Button variant="secondary" size="icon-round" onClick={onEdit} aria-label={`Edit your copy of ${product.name}`}>
            <Pencil />
          </Button>
        </CardAction>
      )}
    </div>
  );
}

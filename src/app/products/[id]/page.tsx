"use client";

import { use, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@apollo/client";
import { Flag, Package, Pencil } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { GET_ME, GET_MY_COPIES, GET_PRODUCT } from "@/graphql/queries";
import {
  BuylistSelector,
  Button,
  CollectionSelector,
  EmptyState,
  PageShell,
  PageSkeleton,
  QueryState,
  SectionHeading,
} from "@/components";
import { ReportDialog } from "@/components/ReportDialog";
import { AddCopyFlow, type Copy } from "@/components/AddCopyFlow";
import { CardCover, cardLinkClass, cardSubClass, cardTitleClass, coverGridClass } from "@/components/CardCover";
import { ProductForm, type EditableProduct } from "@/components/ProductForm";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { dlcHref, gameHref } from "@/lib/links";
import { CONDITIONS, mediumLabel, productLine } from "@/lib/product-labels";
import { cn, formatReleaseDate } from "@/lib/utils";

interface ProductData extends Omit<EditableProduct, "includedDlcs"> {
  platform: { id: string; slug: string; name: string };
  releaseDate?: string | null;
  mediaCount?: number | null;
  contents?: string[] | null;
  createdBy?: { id: string } | null;
  includedDlcs: { id: string; name: string; coverUrl?: string | null }[];
}

const blockLabel = "pb-3.5 pt-5 text-xs font-semibold uppercase tracking-[0.1em] text-fg-3";
const rowLink =
  "rounded-sm text-fg decoration-line-strong underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

/** "Cartridge, box and manual · Near mint" */
function copyLine(copy: Copy) {
  const parts = [
    copy.hasDisc && mediumLabel(copy.product.format).toLowerCase(),
    copy.hasBox && "box",
    copy.hasManual && "manual",
    copy.hasExtras && "extras",
  ].filter(Boolean) as string[];
  const has = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : (parts[0] ?? "");
  return [
    copy.isSealed ? "Sealed" : has.charAt(0).toUpperCase() + has.slice(1),
    copy.condition && CONDITIONS[copy.condition],
  ]
    .filter(Boolean)
    .join(" · ");
}

export default function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { isSignedIn } = useAuth();
  const signedIn = Boolean(isSignedIn);
  const [editingProduct, setEditingProduct] = useState(false);
  const [productSaving, setProductSaving] = useState(false);
  const [editingCopy, setEditingCopy] = useState<Copy>();
  const [reporting, setReporting] = useState(false);
  // Where focus goes after a removal takes the copy it came from: the next copy's edit button, else this column
  const asideRef = useRef<HTMLElement>(null);

  const { data, loading, error, refetch } = useQuery<{ product: ProductData | null }>(GET_PRODUCT, {
    variables: { id },
  });
  const { data: meData } = useQuery<{ me: { id: string; role: string } | null }>(GET_ME, { skip: !signedIn });
  const { data: copiesData } = useQuery<{ myCollection: Copy[] | null }>(GET_MY_COPIES, { skip: !signedIn });

  const product = data?.product ?? undefined;
  const me = meData?.me;
  // The API lets the product's creator and trusted users edit it
  const canEdit = Boolean(
    me && product && (product.createdBy?.id === me.id || me.role === "TRUSTED" || me.role === "ADMIN"),
  );
  const copies = (copiesData?.myCollection ?? []).filter((copy) => copy.product.id === id);

  const details = product
    ? ([
        ["Serial", product.serial],
        ["Barcode", product.barcode],
        ["Released", product.releaseDate && formatReleaseDate(product.releaseDate)],
        [`${mediumLabel(product.format)}s`, product.mediaCount && product.mediaCount > 1 && product.mediaCount],
        ["Contents", product.contents?.length ? product.contents.join(", ") : null],
      ].filter(([, value]) => value) as [string, React.ReactNode][])
    : [];

  return (
    <PageShell className="pb-20 pt-10">
      <QueryState
        isLoading={loading && !data}
        skeleton={<PageSkeleton variant="detail" label="Loading product" />}
        error={error}
        errorTitle="Couldn’t load this product"
        errorAction={
          <Button onClick={() => refetch()} variant="secondary">
            Try again
          </Button>
        }
        isEmpty={!product}
        emptyState={
          <EmptyState
            icon={<Package size={48} />}
            title="Product not found"
            description="This product doesn’t exist or has been merged into another."
            action={<Button href="/products">Browse products</Button>}
          />
        }
      >
        {product && (
          <>
            <header className="grid grid-cols-[120px_1fr] gap-x-5 gap-y-5 md:grid-cols-[200px_1fr] md:grid-rows-[1fr_auto] md:gap-x-9">
              <div className="flex flex-col gap-3 md:row-span-2">
                <CardCover
                  src={
                    product.frontImageUrl ?? product.releases[0]?.coverUrl ?? product.releases[0]?.edition.game.coverUrl
                  }
                  title={product.name}
                />
                {product.backImageUrl && (
                  <div className="w-1/2">
                    <CardCover src={product.backImageUrl} title={product.name} />
                  </div>
                )}
              </div>
              <div className="min-w-0 self-end">
                <h1 className="heading-display break-words text-[32px] sm:text-[40px]">{product.name}</h1>
                <p className="mt-3.5 text-sm text-fg-2">
                  {[product.platform.name, productLine(product)].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="col-span-2 flex flex-wrap gap-2.5 md:col-span-1 md:col-start-2">
                <CollectionSelector product={product} />
                {signedIn && <BuylistSelector productId={product.id} variant="compact" />}
                {canEdit && (
                  <Button variant="secondary" size="sm" onClick={() => setEditingProduct(true)}>
                    <Pencil size={16} />
                    Edit product
                  </Button>
                )}
                {me && product.createdBy?.id !== me.id && (
                  <Button variant="ghost" size="sm" onClick={() => setReporting(true)}>
                    <Flag size={16} aria-hidden />
                    Report
                  </Button>
                )}
              </div>
            </header>

            <div className="mt-10 grid gap-x-14 gap-y-10 lg:grid-cols-[1fr_300px]">
              <div className="flex min-w-0 flex-col gap-10">
                <section aria-labelledby="product-games">
                  <SectionHeading id="product-games" title={product.releases.length === 1 ? "Game" : "Games"} />
                  <div className={cn(coverGridClass, "mt-4 lg:grid-cols-4")}>
                    {product.releases.map((release) => (
                      <Link
                        key={release.id}
                        href={gameHref(release.edition.game.slug, release.id)}
                        className={cardLinkClass}
                      >
                        <CardCover
                          src={release.coverUrl ?? release.edition.game.coverUrl}
                          title={release.edition.game.title}
                        />
                        <h3 className={cardTitleClass}>{release.edition.game.title}</h3>
                        <p className={cardSubClass}>
                          {release.platform.name} · {release.edition.name}
                        </p>
                      </Link>
                    ))}
                  </div>
                </section>

                {product.includedDlcs.length > 0 && (
                  <section aria-labelledby="product-dlc">
                    <SectionHeading id="product-dlc" title="Included DLC" />
                    <ul className="mt-1 divide-y divide-line text-sm">
                      {product.includedDlcs.map((dlc) => (
                        <li key={dlc.id} className="py-3">
                          <Link href={dlcHref(dlc.id)} className={rowLink}>
                            {dlc.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>

              <aside
                ref={asideRef}
                tabIndex={-1}
                // On phones a line parts it from the games; the last section needs no line of its own
                className={cn(
                  "min-w-0 outline-none [&>section:last-child]:border-b-0",
                  (copies.length > 0 || details.length > 0) && "max-lg:border-t max-lg:border-line",
                )}
              >
                {copies.length > 0 && (
                  <section className="border-b border-line pb-6">
                    <h2 className={blockLabel}>Your copies</h2>
                    <ul className="flex flex-col gap-2.5 text-sm">
                      {copies.map((copy, index) => (
                        <li key={copy.id} className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-fg">{copyLine(copy) || `Copy ${index + 1}`}</p>
                            {copy.notes && <p className="line-clamp-2 text-fg-3">{copy.notes}</p>}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Edit copy ${index + 1}`}
                            onClick={() => setEditingCopy(copy)}
                          >
                            <Pencil size={14} />
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {details.length > 0 && (
                  <section className="border-b border-line pb-6">
                    <h2 className={blockLabel}>Details</h2>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm">
                      {details.map(([term, value]) => (
                        <div key={term} className="contents">
                          <dt className="text-fg-2">{term}</dt>
                          <dd className="break-words text-right tabular-nums text-fg">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                )}
              </aside>
            </div>

            {editingProduct && (
              <Dialog open onOpenChange={(open) => !open && !productSaving && setEditingProduct(false)}>
                <DialogContent className="sm:max-w-[560px]">
                  <DialogHeader>
                    <DialogTitle>Edit product</DialogTitle>
                  </DialogHeader>
                  <ProductForm
                    product={product}
                    onSaved={() => {
                      setEditingProduct(false);
                      // The answer is only the id: the page reads the product, and its new photo URLs, again
                      refetch();
                    }}
                    onCancel={() => setEditingProduct(false)}
                    onSavingChange={setProductSaving}
                  />
                </DialogContent>
              </Dialog>
            )}
            <ReportDialog target="PRODUCT" targetId={product.id} open={reporting} onOpenChange={setReporting} />
            {editingCopy && (
              <AddCopyFlow copy={editingCopy} onDone={() => setEditingCopy(undefined)} focusAfterRemove={asideRef} />
            )}
          </>
        )}
      </QueryState>
    </PageShell>
  );
}

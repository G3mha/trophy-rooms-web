"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useApolloClient, useMutation, useQuery } from "@apollo/client";
import { GitMerge, Package, Pencil, Plus, Trash2 } from "lucide-react";
import { DELETE_PRODUCT, MERGE_PRODUCTS } from "@/graphql/admin_mutations";
import { GET_CATALOG_PLATFORMS, GET_PRODUCT, GET_PRODUCTS } from "@/graphql/queries";
import {
  AppImage,
  Button,
  CatalogHero,
  CatalogSearchField,
  CatalogSelectField,
  EmptyState,
  PageSkeleton,
  QueryState,
  Skeleton,
} from "@/components";
import type { CopyProduct } from "@/components/AddCopyFlow";
import { ProductForm, type EditableProduct } from "@/components/ProductForm";
import { AdminConfirmDialog } from "@/components/admin";
import { AdminFormDialog, useFocusAfterRemove } from "@/components/admin/admin-form-dialog";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { GameCombobox } from "@/components/ui/game-combobox";
import { productHref } from "@/lib/links";
import { catalogWrite } from "@/lib/mutation-utils";
import { productLine } from "@/lib/product-labels";

// GET_PRODUCTS' page size, $first's default
const PAGE = 48;

const coverOf = (product: CopyProduct) => product.frontImageUrl ?? product.releases?.[0]?.coverUrl;
const lineOf = (product: CopyProduct) => [product.platform?.name, productLine(product)].filter(Boolean).join(" · ");

export default function AdminProductsPage() {
  const client = useApolloClient();
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  const [platformSlug, setPlatformSlug] = useState("");
  // How many the last "Load more" brought, and on which list; a short page means
  // there's no more. Anything that starts the list over (a retry or a write) clears it.
  const [lastPage, setLastPage] = useState<{ list: string; size: number }>();
  const list = `${term}|${platformSlug}`;
  const restart = () => setLastPage(undefined);

  const { data: platformsData } = useQuery<{ platforms: { id: string; slug: string; name: string; hasReleases: boolean }[] }>(
    GET_CATALOG_PLATFORMS,
  );
  // The platforms ProductForm offers
  const platforms = (platformsData?.platforms ?? []).filter((platform) => platform.hasReleases);
  const { data, loading, error, refetch, fetchMore } = useQuery<{ products: CopyProduct[] }>(GET_PRODUCTS, {
    variables: { search: term || undefined, platformSlug: platformSlug || undefined },
    // Keeps "Load more" busy while a page loads, so a double click can't fetch it twice
    notifyOnNetworkStatusChange: true,
  });
  const products = data?.products ?? [];
  const hasMore = products.length > 0 && (lastPage?.list === list ? lastPage.size === PAGE : products.length % PAGE === 0);
  const filtered = Boolean(term || platformSlug);

  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<CopyProduct>();
  const [merging, setMerging] = useState<CopyProduct>();
  const [deleting, setDeleting] = useState<CopyProduct>();
  const [deleteProduct, { loading: removing }] = useMutation(DELETE_PRODUCT);
  const focus = useFocusAfterRemove();

  // Lists of products, and the gone product itself, refetch when next shown
  const forget = (productId: string) => {
    focus.removed();
    restart();
    client.cache.evict({ id: client.cache.identify({ __typename: "Product", id: productId }) });
    client.cache.evict({ id: "ROOT_QUERY", fieldName: "products" });
    client.cache.gc();
  };
  const loadMore = async () => {
    const { data: page } = await fetchMore({ variables: { after: products.at(-1)!.id } });
    setLastPage({ list, size: page.products.length });
  };
  const remove = async (product: CopyProduct) => {
    if (await catalogWrite(deleteProduct({ variables: { id: product.id } }), `Deleted ${product.name}.`)) {
      forget(product.id);
      setDeleting(undefined);
    }
  };

  return (
    <div>
      <CatalogHero
        title="Products"
        action={
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus size={16} />
            Add product
          </Button>
        }
      />
      <div className="mb-6 flex flex-wrap gap-3">
        <CatalogSearchField
          aria-label="Search products"
          placeholder="Search by name, serial or barcode..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <CatalogSelectField aria-label="Platform" value={platformSlug} onChange={(event) => setPlatformSlug(event.target.value)}>
          <option value="">All platforms</option>
          {platforms.map((platform) => (
            <option key={platform.id} value={platform.slug}>
              {platform.name}
            </option>
          ))}
        </CatalogSelectField>
      </div>

      <div ref={focus.target} tabIndex={-1} className="outline-none">
        <QueryState
          isLoading={loading && !data}
          skeleton={<PageSkeleton variant="rows" label="Loading products" header={false} />}
          error={error}
          errorTitle="Couldn’t load the products"
          errorAction={
            <Button
              variant="secondary"
              onClick={() => {
                restart();
                refetch();
              }}
            >
              Try again
            </Button>
          }
          isEmpty={products.length === 0}
          emptyState={
            <EmptyState
              icon={<Package />}
              title={filtered ? "No products match your filters" : "No products yet"}
              action={
                filtered ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSearch("");
                      setPlatformSlug("");
                    }}
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          }
        >
          <ul className="divide-y divide-line border-y border-line">
            {products.map((product) => (
              <li key={product.id} className="flex items-center gap-3 py-3">
                <div className="h-14 w-10 shrink-0 overflow-hidden rounded-sm bg-surface ring-1 ring-white/[0.06]">
                  {coverOf(product) && <AppImage src={coverOf(product)!} alt="" className="size-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    href={productHref(product.id)}
                    className="rounded-sm text-sm font-medium text-fg underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                  >
                    {product.name}
                  </Link>
                  <p className="text-[13px] text-fg-3">{lineOf(product)}</p>
                </div>
                <Button variant="ghost" size="icon-sm" aria-label={`Edit ${product.name}`} onClick={() => setEditing(product)}>
                  <Pencil size={16} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Merge ${product.name} into another product`}
                  onClick={() => setMerging(product)}
                >
                  <GitMerge size={16} />
                </Button>
                <Button variant="ghost" size="icon-sm" aria-label={`Delete ${product.name}`} onClick={() => setDeleting(product)}>
                  <Trash2 size={16} />
                </Button>
              </li>
            ))}
          </ul>
          {hasMore && (
            <div className="mt-8 flex justify-center">
              <Button variant="secondary" loading={loading} onClick={loadMore}>
                Load more
              </Button>
            </div>
          )}
        </QueryState>
      </div>

      {(adding || editing) && (
        <ProductDialog
          productId={editing?.id}
          onClose={() => {
            setAdding(false);
            setEditing(undefined);
          }}
          // ProductForm clears the cached product lists, so this one starts over
          onSaved={restart}
        />
      )}
      {merging && (
        <MergeDialog
          product={merging}
          onClose={() => setMerging(undefined)}
          onMerged={forget}
          finalFocus={focus.finalFocus}
        />
      )}
      {deleting && (
        <AdminConfirmDialog
          open
          onOpenChange={(open) => !open && setDeleting(undefined)}
          title={`Delete ${deleting.name}?`}
          description="Its box photos go with it. A product with copies or buylist items can’t be deleted: merge it into another product instead."
          confirmLabel="Delete product"
          loading={removing}
          onConfirm={() => remove(deleting)}
          finalFocus={focus.finalFocus}
        />
      )}
    </div>
  );
}

/** ProductForm, the one product form the app has, around the product being edited */
function ProductDialog({ productId, onClose, onSaved }: { productId?: string; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const { data, error } = useQuery<{ product: EditableProduct | null }>(GET_PRODUCT, {
    variables: { id: productId },
    skip: !productId,
  });
  const product = data?.product ?? undefined;
  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{productId ? "Edit product" : "Add product"}</DialogTitle>
        </DialogHeader>
        {productId && !product ? (
          <DialogBody>
            {error || data ? (
              <p className="text-sm text-destructive">{error?.message ?? "This product no longer exists."}</p>
            ) : (
              <Skeleton className="h-64 w-full" />
            )}
          </DialogBody>
        ) : (
          // ProductForm refreshes the product lists itself once it saves
          <ProductForm
            product={product}
            onSaved={() => {
              onSaved();
              onClose();
            }}
            onCancel={onClose}
            onSavingChange={setSaving}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function MergeDialog({
  product,
  onClose,
  onMerged,
  finalFocus,
}: {
  product: CopyProduct;
  onClose: () => void;
  onMerged: (mergedId: string) => void;
  finalFocus: () => boolean;
}) {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  const [kept, setKept] = useState<CopyProduct>();
  // Kept out of the cache, so this short page never replaces the products list
  const { data, loading } = useQuery<{ products: CopyProduct[] }>(GET_PRODUCTS, {
    variables: { search: term, first: 8 },
    skip: term === "",
    fetchPolicy: "no-cache",
  });
  const found = term === "" ? [] : (data?.products ?? []);
  const options = (kept ? [kept, ...found.filter((p) => p.id !== kept.id)] : found).map((p) => ({
    id: p.id,
    title: p.name,
    coverUrl: coverOf(p),
    platform: { name: lineOf(p) },
  }));
  const [mergeProducts] = useMutation(MERGE_PRODUCTS);

  const merge = async () => {
    const id = await catalogWrite(
      mergeProducts({ variables: { keepId: kept!.id, mergeId: product.id } }),
      `Merged ${product.name} into ${kept!.name}.`,
    );
    if (id) onMerged(product.id);
    return Boolean(id);
  };

  return (
    <AdminFormDialog
      title={`Merge ${product.name}`}
      submitLabel={kept ? `Merge into ${kept.name}` : "Merge"}
      submitDisabled={!kept}
      destructive
      finalFocus={finalFocus}
      onClose={onClose}
      onSubmit={merge}
    >
      <GameCombobox
        label="Product to keep"
        placeholder="Search for a product..."
        games={options}
        value={kept?.id ?? ""}
        excludeIds={[product.id]}
        onChange={(id) => setKept(id ? (found.find((p) => p.id === id) ?? kept) : undefined)}
        onSearchChange={setSearch}
        loading={loading || search.trim() !== term}
      />
      <p className="text-sm text-fg-2">
        {kept
          ? `${kept.name} (${lineOf(kept)}) is kept. The copies, buylist items, releases and DLC of ${product.name} move to it, and ${product.name} is deleted with its box photos.`
          : `Pick the product to keep. ${product.name} merges into it and is deleted.`}
      </p>
    </AdminFormDialog>
  );
}

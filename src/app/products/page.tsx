"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@apollo/client";
import { toast } from "sonner";
import { Package } from "lucide-react";
import { GET_CATALOG_PLATFORMS, GET_PRODUCTS } from "@/graphql/queries";
import {
  Button,
  EmptyState,
  CatalogFilterPanel,
  CatalogFilterRow,
  CatalogSearchField,
  CatalogSelectField,
  CatalogHero,
  PageShell,
  PageSkeleton,
  PlatformIcons,
  QueryState,
} from "@/components";
import type { CopyProduct } from "@/components/AddCopyFlow";
import { CardCover, cardLinkClass, cardSubClass, cardTitleClass, coverGridClass } from "@/components/CardCover";
import { productHref } from "@/lib/links";
import { productLine } from "@/lib/product-labels";

// GET_PRODUCTS' page size, $first's default
const PAGE = 48;

interface Platform {
  id: string;
  name: string;
  slug: string;
  hasReleases: boolean;
}

export default function ProductsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [platformSlug, setPlatformSlug] = useState("");
  // How many the last "Load more" brought; a short page means there's no more
  const [lastPage, setLastPage] = useState<number>();

  const { data: platformsData } = useQuery<{ platforms: Platform[] }>(GET_CATALOG_PLATFORMS);
  // The list ProductForm offers, so every product can be found here
  const platforms = (platformsData?.platforms ?? []).filter((platform) => platform.hasReleases);

  const { data, loading, error, refetch, fetchMore } = useQuery<{ products: CopyProduct[] }>(GET_PRODUCTS, {
    variables: { search: searchQuery.trim() || undefined, platformSlug: platformSlug || undefined },
    // Keeps "Load more" busy while a page loads, so a double click can't fetch it twice
    notifyOnNetworkStatusChange: true,
  });
  const products = data?.products;
  // Before any "Load more", a full first page (or whole pages from the cache) may have more after it
  const hasMore =
    Boolean(products?.length) && (lastPage === undefined ? products!.length % PAGE === 0 : lastPage === PAGE);
  const filtered = Boolean(searchQuery.trim() || platformSlug);

  const filter = (apply: () => void) => {
    apply();
    setLastPage(undefined);
  };
  const clearFilters = () =>
    filter(() => {
      setSearchQuery("");
      setPlatformSlug("");
    });
  const loadMore = async () => {
    try {
      const { data: page } = await fetchMore({ variables: { after: products!.at(-1)!.id } });
      setLastPage(page.products.length);
    } catch {
      toast.error("Couldn’t load more products. Try again in a moment.");
    }
  };

  return (
    <PageShell className="py-10">
      <CatalogHero title="Products" />

      <CatalogFilterPanel clearLabel="Clear filters" showClear={filtered} onClear={clearFilters}>
        <CatalogFilterRow>
          <CatalogSearchField
            placeholder="Search by name, serial or barcode..."
            aria-label="Search products"
            value={searchQuery}
            onChange={(e) => filter(() => setSearchQuery(e.target.value))}
          />
          <CatalogSelectField
            aria-label="Platform"
            value={platformSlug}
            onChange={(e) => filter(() => setPlatformSlug(e.target.value))}
          >
            <option value="">All platforms</option>
            {platforms.map((platform) => (
              <option key={platform.id} value={platform.slug}>
                {platform.name}
              </option>
            ))}
          </CatalogSelectField>
        </CatalogFilterRow>
      </CatalogFilterPanel>

      <QueryState
        isLoading={loading && !products?.length}
        skeleton={<PageSkeleton variant="covers" label="Loading products" header={false} count={18} />}
        error={error}
        errorTitle="Couldn’t load the products"
        errorAction={
          // The retry starts the list over, so the last page's size no longer applies
          <Button
            onClick={() => {
              setLastPage(undefined);
              refetch();
            }}
            variant="secondary"
          >
            Try again
          </Button>
        }
        isEmpty={!loading && !products?.length}
        emptyState={
          <EmptyState
            icon={<Package size={48} />}
            title={filtered ? "No products match your filters" : "No products yet"}
            action={
              filtered ? (
                <Button onClick={clearFilters} variant="secondary">
                  Clear filters
                </Button>
              ) : (
                <Button href="/games">Browse games</Button>
              )
            }
          />
        }
      >
        <div className={coverGridClass}>
          {products?.map((product) => (
            <Link key={product.id} href={productHref(product.id)} className={cardLinkClass}>
              <CardCover src={product.frontImageUrl ?? product.releases?.[0]?.coverUrl} title={product.name} />
              <h3 className={cardTitleClass}>{product.name}</h3>
              <p className={cardSubClass}>
                <PlatformIcons platforms={product.platform ? [product.platform] : []} />
                {productLine(product)}
              </p>
            </Link>
          ))}
        </div>

        {hasMore && (
          <div className="mt-10 flex justify-center">
            <Button onClick={loadMore} variant="secondary" loading={loading}>
              Load more
            </Button>
          </div>
        )}
      </QueryState>
    </PageShell>
  );
}

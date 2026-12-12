"use client";

import { use } from "react";
import { useQuery } from "@apollo/client";
import { ShoppingCart, User, DollarSign, ArrowUp } from "lucide-react";
import { GET_USER_BUYLIST, GET_BUYLIST_OWNER } from "@/graphql/queries";
import {
  PageShell,
  PageSkeleton,
  EmptyState,
  ErrorState,
  Button,
  BuylistItemCard,
  CatalogHero,
  type BuylistCardItem,
} from "@/components";
import { coverGridClass } from "@/components/CardCover";
import { getDisplayName } from "@/lib/avatar-utils";
import { userHref } from "@/lib/links";

export default function PublicBuylistPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const {
    data: userData,
    loading: userLoading,
    error: userError,
  } = useQuery<{ user: { id: string; name?: string | null } | null }>(GET_BUYLIST_OWNER, {
    variables: { id },
  });

  const {
    data: buylistData,
    loading: buylistLoading,
    error: buylistError,
    refetch,
  } = useQuery<{ userBuylist: BuylistCardItem[] | null }>(
    GET_USER_BUYLIST,
    {
      variables: { userId: id, orderBy: "PRIORITY_DESC" },
    }
  );

  const loading = userLoading || buylistLoading;
  const user = userData?.user;
  const items = buylistData?.userBuylist ?? [];

  const totalItems = items.length;
  const totalTargetCost = items.reduce((sum, item) => sum + (item.targetPrice ?? 0), 0);
  const highPriorityCount = items.filter((i) => i.priority === "HIGH").length;

  if (loading) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="covers" label="Loading buylist" gridClassName={coverGridClass} />
      </PageShell>
    );
  }

  if (userError || !user) {
    return (
      <PageShell className="py-10">
        <EmptyState
          icon={<User size={48} />}
          title="User not found"
          description="This user doesn't exist or their profile is not available."
          action={<Button href="/games">Browse games</Button>}
        />
      </PageShell>
    );
  }

  const stats = [
    totalTargetCost > 0 && {
      icon: <DollarSign size={16} />,
      label: `$${totalTargetCost.toFixed(2)} in target prices`,
    },
    highPriorityCount > 0 && {
      icon: <ArrowUp size={16} />,
      label: `${highPriorityCount} high priority`,
    },
  ].filter((s) => s !== false);

  return (
    <PageShell className="py-10">
      <CatalogHero
        title={`${getDisplayName(user.name, id)}’s buylist`}
        titleMeta={buylistError ? undefined : totalItems === 1 ? "1 item" : `${totalItems} items`}
        action={
          <Button variant="secondary" size="sm" href={userHref(id)}>
            View profile
          </Button>
        }
        stats={stats}
      />

      {buylistError ? (
        <ErrorState
          title="Couldn’t load this buylist"
          description={buylistError.message}
          action={
            <Button onClick={() => refetch()} variant="secondary">
              Try again
            </Button>
          }
        />
      ) : items.length > 0 ? (
        <div className={coverGridClass}>
          {items.map((item) => (
            <BuylistItemCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<ShoppingCart size={48} />}
          title="Buylist is empty"
          description="This user hasn't added any items to their buylist yet."
        />
      )}
    </PageShell>
  );
}

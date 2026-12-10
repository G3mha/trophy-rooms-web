"use client";

import { use } from "react";
import { useQuery } from "@apollo/client";
import { ShoppingCart, User, DollarSign, ArrowUp } from "lucide-react";
import { GET_USER_BUYLIST, GET_USER } from "@/graphql/queries";
import {
  PageShell,
  PageSkeleton,
  EmptyState,
  Button,
  BuylistItemCard,
  CatalogHero,
  type BuylistCardItem,
} from "@/components";
import { coverGridClass } from "@/components/CardCover";
import { getDisplayName } from "@/lib/avatar-utils";

type BuylistItem = BuylistCardItem & { id: string };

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
  } = useQuery(GET_USER, {
    variables: { id },
  });

  const { data: buylistData, loading: buylistLoading } = useQuery(
    GET_USER_BUYLIST,
    {
      variables: { userId: id, orderBy: "PRIORITY_DESC" },
    }
  );

  const loading = userLoading || buylistLoading;
  const user = userData?.user;
  const items: BuylistItem[] = buylistData?.userBuylist || [];

  const totalItems = items.length;
  const totalEstimatedCost = items.reduce(
    (sum, item) => sum + (item.estimatedPrice || 0),
    0
  );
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
    totalEstimatedCost > 0 && {
      icon: <DollarSign size={16} />,
      label: `$${totalEstimatedCost.toFixed(2)} estimated total`,
    },
    highPriorityCount > 0 && {
      icon: <ArrowUp size={16} />,
      label: `${highPriorityCount} high priority`,
    },
  ].filter((s) => s !== false);

  return (
    <PageShell className="py-10">
      <CatalogHero
        title={`${getDisplayName(user.name, id)}'s Buylist`}
        titleMeta={totalItems === 1 ? "1 item" : `${totalItems} items`}
        action={
          <Button variant="ghost" size="sm" href={`/users/${id}`}>
            View profile
          </Button>
        }
        stats={stats}
      />

      {items.length > 0 ? (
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
          action={
            <Button href={`/users/${id}`} variant="secondary">
              View profile
            </Button>
          }
        />
      )}
    </PageShell>
  );
}

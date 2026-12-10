"use client";

import { useQuery } from "@apollo/client";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import Link from "next/link";
import { Trophy, Star } from "lucide-react";
import {
  GET_ME,
  GET_MY_ACHIEVEMENTS,
  GET_MY_TROPHIES,
} from "@/graphql/queries";
import {
  AppImage,
  PageShell,
  SummaryStats,
  AchievementCard,
  PageSkeleton,
  Skeleton,
  EmptyState,
  Button,
} from "@/components";
import type { AchievementTier } from "@/components/AchievementCard";

interface UserAchievementNode {
  id: string;
  createdAt: string;
  achievement?: {
    id: string;
    title: string;
    description?: string | null;
    iconUrl?: string | null;
    tier: AchievementTier;
    achievementSet: {
      id: string;
      title: string;
      gameFamily?: {
        id: string;
        title: string;
        slug: string;
      };
    };
  };
}

interface UserAchievementEdge {
  node?: UserAchievementNode | null;
}

type ValidUserAchievementEdge = {
  node: UserAchievementNode & {
    achievement: NonNullable<UserAchievementNode["achievement"]> & {
      achievementSet: {
        gameFamily: {
          id: string;
          title: string;
          slug: string;
        };
      };
    };
  };
};

interface TrophyNode {
  id: string;
  createdAt: string;
  game: {
    id: string;
    title: string;
    coverUrl?: string | null;
  };
}

const headingRowClass = "flex items-baseline justify-between gap-4 border-b border-line pb-4";
const linkClass =
  "rounded-sm text-[13px] text-fg-2 transition-colors duration-150 hover:text-fg focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

// Loading placeholder in the page's own layout, so the heading, stats and
// columns sit where the real ones will
function DashboardSkeleton() {
  return (
    <PageShell className="py-10">
      <div role="status" aria-label="Loading your dashboard">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Skeleton className="h-[38px] w-[min(420px,100%)] sm:h-12" />
          <div className="flex gap-3">
            <Skeleton className="h-8 w-36" />
            <Skeleton className="h-8 w-40" />
          </div>
        </div>
        <div className="mt-8 flex flex-wrap gap-x-10 gap-y-4 border-b border-line pb-8">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col gap-1">
              <Skeleton className="h-[34px] w-16" />
              <Skeleton className="h-5 w-24" />
            </div>
          ))}
        </div>
        <div className="mt-10 grid gap-12 lg:grid-cols-2">
          <div>
            <div className={headingRowClass}>
              <Skeleton className="h-[29px] w-40" />
            </div>
            <PageSkeleton variant="rows" header={false} count={5} />
          </div>
          <div>
            <div className={headingRowClass}>
              <Skeleton className="h-[29px] w-40" />
            </div>
            <div className="divide-y divide-line">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center gap-4 py-3">
                  <Skeleton className="aspect-[3/4] w-10 shrink-0" />
                  <Skeleton className="h-4 flex-1 max-w-[260px]" />
                  <Skeleton className="ml-auto h-3.5 w-20" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}

export default function Dashboard() {
  const { isSignedIn, isLoaded } = useAuth();

  const { data: userData, loading: userLoading } = useQuery(GET_ME, {
    skip: !isSignedIn,
  });

  const { data: achievementsData, loading: achievementsLoading } = useQuery(
    GET_MY_ACHIEVEMENTS,
    {
      variables: { first: 5 },
      skip: !isSignedIn,
    }
  );

  const { data: trophiesData, loading: trophiesLoading } = useQuery(
    GET_MY_TROPHIES,
    {
      variables: { first: 5 },
      skip: !isSignedIn,
    }
  );

  if (!isLoaded) {
    return <DashboardSkeleton />;
  }

  if (!isSignedIn) {
    return <RedirectToSignIn />;
  }

  const loading = userLoading || achievementsLoading || trophiesLoading;
  const user = userData?.me;
  const achievements: ValidUserAchievementEdge[] =
    achievementsData?.myAchievements?.edges?.filter(
      (
        edge: UserAchievementEdge | null | undefined
      ): edge is ValidUserAchievementEdge =>
        Boolean(edge?.node?.achievement?.achievementSet?.gameFamily)
    ) || [];
  const trophies = (trophiesData?.myTrophies?.edges || []).filter(
    (edge: { node?: TrophyNode | null } | null) => Boolean(edge?.node)
  );
  const firstName = user?.name?.split(" ")[0] || "Player";
  const gamesTracked = user?.gamesWithAchievementsCount || 0;
  const achievementCount = user?.achievementCount || 0;
  const trophyCount = user?.trophyCount || 0;

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <PageShell className="py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="heading-display text-[32px] sm:text-[40px]">Welcome back, {firstName}.</h1>
        <div className="flex flex-wrap gap-3">
          <Button href="/trophy-room" size="sm">
            Open trophy room
          </Button>
          <Button href="/activity" variant="secondary" size="sm">
            Community activity
          </Button>
        </div>
      </header>

      <SummaryStats
        className="mb-0 mt-8 border-b border-line pb-8"
        items={[
          { label: "Platinums", value: trophyCount },
          { label: "Trophies", value: achievementCount },
          { label: "Games tracked", value: gamesTracked },
        ]}
      />

      <div className="mt-10 grid gap-12 lg:grid-cols-2">
        <section>
          <div className={headingRowClass}>
            <h2 className="heading-display text-[24px]">Trophies</h2>
            <Link href="/activity" className={linkClass}>
              View feed
            </Link>
          </div>

          {achievements.length > 0 ? (
            <div className="divide-y divide-line">
              {achievements.map(({ node }) => (
                <AchievementCard
                  key={node.id}
                  id={node.achievement.id}
                  title={node.achievement.title}
                  description={node.achievement.description}
                  iconUrl={node.achievement.iconUrl}
                  tier={node.achievement.tier}
                  gameName={node.achievement.achievementSet.gameFamily.title}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Star size={48} />}
              title="No trophies yet"
              description="Start playing games and mark your trophies!"
              action={<Button href="/games">Browse games</Button>}
            />
          )}
        </section>

        <section>
          <div className={headingRowClass}>
            <h2 className="heading-display text-[24px]">Your Platinums</h2>
            <Link href="/trophy-room" className={linkClass}>
              Open room
            </Link>
          </div>

          {trophies.length > 0 ? (
            <ul className="divide-y divide-line">
              {trophies.map(({ node }: { node: TrophyNode }) => (
                <li key={node.id}>
                  <Link
                    href={`/games/${node.game.id}`}
                    className="flex items-center gap-4 rounded-sm py-3 focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                  >
                    <div className="aspect-[3/4] w-10 shrink-0 overflow-hidden rounded-sm ring-1 ring-white/[0.06]">
                      <AppImage
                        src={node.game.coverUrl}
                        alt=""
                        className="size-full object-cover"
                        fallback={
                          <span className="flex size-full items-center justify-center bg-surface text-platinum">
                            <Trophy size={18} />
                          </span>
                        }
                      />
                    </div>
                    <span className="min-w-0 flex-1 text-[15px] font-medium">{node.game.title}</span>
                    <time
                      dateTime={node.createdAt}
                      className="shrink-0 text-[13px] tabular-nums text-fg-3"
                    >
                      {new Date(node.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </time>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={<Trophy size={48} />}
              title="No Platinums yet"
              description="Earn every trophy in a game to get its Platinum!"
            />
          )}
        </section>
      </div>
    </PageShell>
  );
}

"use client";

import { useQuery } from "@apollo/client";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import Link from "next/link";
import { Trophy, Star } from "lucide-react";
import { GET_ME, GET_MY_RECENT_TICKS, GET_MY_TROPHIES } from "@/graphql/queries";
import {
  AppImage,
  PageShell,
  SectionHeading,
  SummaryStats,
  AchievementCard,
  PageSkeleton,
  Skeleton,
  EmptyState,
  ErrorState,
  Button,
} from "@/components";
import type { AchievementTier } from "@/components/AchievementCard";
import { gameHref } from "@/lib/links";

interface PlayedRelease {
  id: string;
  coverUrl: string | null;
  platform: { name: string };
  edition: { game: { slug: string; title: string; coverUrl: string | null } };
}

interface TickRun {
  id: string;
  release: PlayedRelease;
  achievements: {
    id: string;
    earnedAt: string;
    achievement: {
      id: string;
      title: string;
      description?: string | null;
      iconUrl?: string | null;
      tier: AchievementTier;
    };
  }[];
}

interface TrophyNode {
  id: string;
  earnedAt: string;
  run: { id: string } | null;
  release: PlayedRelease;
}

// Loading placeholder in the page's own layout, so the heading, stats and
// columns sit where the real ones will
function DashboardSkeleton() {
  return (
    <PageShell className="py-10">
      <div role="status" aria-label="Loading your dashboard">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* The heading wraps to two lines on phones */}
          <div className="flex w-[min(420px,100%)] flex-col gap-[3px] sm:block">
            <Skeleton className="h-8 w-full sm:h-[42px]" />
            <Skeleton className="h-8 w-1/2 sm:hidden" />
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-9 w-36" />
            <Skeleton className="h-9 w-40" />
          </div>
        </div>
        <div className="mt-8 flex flex-wrap gap-x-10 gap-y-4 border-b border-line pb-8">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col gap-1">
              <Skeleton className="h-[29px] w-16" />
              <Skeleton className="h-5 w-20" />
            </div>
          ))}
        </div>
        <div className="mt-10 grid gap-12 lg:grid-cols-2">
          <div>
            <div className="border-b border-line pb-4">
              <Skeleton className="h-[29px] w-40" />
            </div>
            <PageSkeleton variant="rows" header={false} count={5} />
          </div>
          <div>
            <div className="border-b border-line pb-4">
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
  // So "Try again" shows the skeleton while it retries
  const options = { skip: !isSignedIn, notifyOnNetworkStatusChange: true };

  const me = useQuery(GET_ME, options);
  const ticks = useQuery<{ myRuns: TickRun[] }>(GET_MY_RECENT_TICKS, options);
  const trophies = useQuery(GET_MY_TROPHIES, { ...options, variables: { first: 5 } });

  if (!isLoaded) {
    return <DashboardSkeleton />;
  }

  if (!isSignedIn) {
    return <RedirectToSignIn />;
  }

  const queries = [me, ticks, trophies];
  if (queries.some((query) => query.loading && !query.data)) {
    return <DashboardSkeleton />;
  }

  const failed = queries.find((query) => query.error);
  if (failed) {
    return (
      <PageShell className="py-10">
        <ErrorState
          title="Couldn’t load your dashboard"
          description={failed.error?.message}
          action={
            <Button variant="secondary" onClick={() => queries.forEach((query) => query.refetch())}>
              Try again
            </Button>
          }
        />
      </PageShell>
    );
  }

  const user = me.data?.me;
  // The five latest ticks across every run. A replay ticks an achievement
  // again, so each one shows once, at its latest date. The Platinum has its
  // own column.
  const latest = new Map<string, TickRun["achievements"][number] & { game: string }>();
  for (const run of ticks.data?.myRuns ?? []) {
    for (const tick of run.achievements) {
      const seen = latest.get(tick.achievement.id);
      if (tick.achievement.tier !== "PLATINUM" && (!seen || seen.earnedAt < tick.earnedAt)) {
        latest.set(tick.achievement.id, { ...tick, game: run.release.edition.game.title });
      }
    }
  }
  const recentTicks = [...latest.values()].sort((a, b) => b.earnedAt.localeCompare(a.earnedAt)).slice(0, 5);
  const platinums: TrophyNode[] = (trophies.data?.myTrophies?.edges ?? []).map(
    (edge: { node: TrophyNode }) => edge.node
  );
  const firstName = user?.name?.split(" ")[0] || "Player";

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
          { label: "Platinums", value: user?.trophyCount ?? 0 },
          { label: "Trophies", value: user?.achievementCount ?? 0 },
          { label: "Games played", value: user?.gamesPlayedCount ?? 0 },
        ]}
      />

      <div className="mt-10 grid gap-12 lg:grid-cols-2">
        <section>
          <SectionHeading title="Trophies" />

          {recentTicks.length > 0 ? (
            <div className="divide-y divide-line">
              {recentTicks.map((tick) => (
                <AchievementCard
                  key={tick.id}
                  id={tick.achievement.id}
                  title={tick.achievement.title}
                  description={tick.achievement.description}
                  iconUrl={tick.achievement.iconUrl}
                  tier={tick.achievement.tier}
                  isCompleted
                  earnedAt={tick.earnedAt}
                  gameName={tick.game}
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
          <SectionHeading title="Your Platinums" link={{ href: "/trophy-room", label: "Open room" }} />

          {platinums.length > 0 ? (
            <ul className="divide-y divide-line">
              {platinums.map((node) => (
                <li key={node.id}>
                  <Link
                    href={gameHref(node.release.edition.game.slug, node.release.id, node.run?.id)}
                    className="flex items-center gap-4 rounded-sm py-3 focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                  >
                    <div className="aspect-[3/4] w-10 shrink-0 overflow-hidden rounded-sm ring-1 ring-white/[0.06]">
                      <AppImage
                        src={node.release.coverUrl ?? node.release.edition.game.coverUrl}
                        alt=""
                        className="size-full object-cover"
                        fallback={
                          <span className="flex size-full items-center justify-center bg-surface text-platinum">
                            <Trophy size={18} />
                          </span>
                        }
                      />
                    </div>
                    {/* The platform tells two Platinums of one game apart */}
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[15px] font-medium">{node.release.edition.game.title}</span>
                      <span className="text-[13px] text-fg-3">{node.release.platform.name}</span>
                    </span>
                    <time
                      dateTime={node.earnedAt}
                      className="shrink-0 text-[13px] tabular-nums text-fg-3"
                    >
                      {new Date(node.earnedAt).toLocaleDateString(undefined, {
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

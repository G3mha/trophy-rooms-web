"use client";

import { useState, type ReactNode } from "react";
import { useQuery } from "@apollo/client";
import { useAuth } from "@/lib/auth";
import { Trophy, Medal, Gamepad2, Zap, type LucideIcon } from "lucide-react";
import {
  GET_LEADERBOARD_BY_TROPHIES,
  GET_LEADERBOARD_BY_ACHIEVEMENTS,
  GET_LEADERBOARD_BY_GAMES,
  GET_FASTEST_COMPLETIONS,
  GET_ME,
} from "@/graphql/queries";
import Link from "next/link";
import {
  Button,
  ErrorState,
  PageSkeleton,
  LeaderboardEntry,
  FastestCompletionEntry,
  CatalogHero,
  EmptyState,
  FilterTabs,
  PageShell,
} from "@/components";

type LeaderboardTab = "platinums" | "trophies" | "games" | "fastest";

interface LeaderboardEntryData {
  rank: number;
  userId: string;
  userName: string | null;
  value: number;
  secondaryValue?: number;
}

interface FastestCompletionData {
  rank: number;
  userId: string;
  userName: string | null;
  gameSlug: string;
  gameTitle: string;
  releaseId: string;
  completionTimeHours: number;
  completedAt: string;
}

const TABS: { value: LeaderboardTab; label: string; icon: LucideIcon }[] = [
  { value: "platinums", label: "Platinums", icon: Trophy },
  { value: "trophies", label: "Trophies", icon: Medal },
  { value: "games", label: "Games played", icon: Gamepad2 },
  { value: "fastest", label: "Fastest Platinum", icon: Zap },
];

// Trophies show as a trophy icon; the word stays for screen readers
const TROPHIES_LABEL = (
  <>
    <Trophy size={12} className="inline align-[-0.125em]" aria-hidden />
    <span className="sr-only">Trophies</span>
  </>
);

const VALUE_LABELS: Record<LeaderboardTab, ReactNode> = {
  platinums: "Platinums",
  trophies: TROPHIES_LABEL,
  games: "Games played",
  fastest: "",
};

const SECONDARY_LABELS: Record<LeaderboardTab, ReactNode> = {
  platinums: TROPHIES_LABEL,
  trophies: "Platinums",
  games: "Platinums",
  fastest: "",
};

// Each board's field in its query's answer
const FIELDS: Record<LeaderboardTab, string> = {
  platinums: "leaderboardByTrophies",
  trophies: "leaderboardByAchievements",
  games: "leaderboardByGamesPlayed",
  fastest: "fastestCompletions",
};

// "1 Platinum" and "1 Game played", not "1 Platinums". Icon labels pass through unchanged
function labelFor(label: ReactNode, count?: number): ReactNode {
  return count === 1 && typeof label === "string" ? label.replace(/s\b/, "") : label;
}

export default function LeaderboardsPage() {
  const [activeTab, setActiveTab] = useState<LeaderboardTab>("platinums");
  const { isLoaded, isSignedIn } = useAuth();
  // Leaderboard entries carry the database user id, so match against me.id
  const { data: meData } = useQuery(GET_ME, { skip: !isSignedIn });

  // So "Try again" shows the skeleton while it retries
  const options = { variables: { limit: 25 }, notifyOnNetworkStatusChange: true };
  const boards = {
    platinums: useQuery(GET_LEADERBOARD_BY_TROPHIES, { ...options, skip: activeTab !== "platinums" }),
    trophies: useQuery(GET_LEADERBOARD_BY_ACHIEVEMENTS, { ...options, skip: activeTab !== "trophies" }),
    games: useQuery(GET_LEADERBOARD_BY_GAMES, { ...options, skip: activeTab !== "games" }),
    fastest: useQuery(GET_FASTEST_COMPLETIONS, { ...options, skip: activeTab !== "fastest" }),
  };
  const board = boards[activeTab];
  const leaderboardData: LeaderboardEntryData[] | FastestCompletionData[] | undefined =
    board.data?.[FIELDS[activeTab]];

  const currentTab = TABS.find((t) => t.value === activeTab)!;
  const currentUserId = meData?.me?.id;

  return (
    <PageShell className="py-10">
      <CatalogHero title="Leaderboards" divider={false} />

      <FilterTabs label="Board" className="mb-2" tabs={TABS} value={activeTab} onChange={setActiveTab} />

      {board.loading && !leaderboardData ? (
        <PageSkeleton variant="rows" label="Loading leaderboard" header={false} count={10} />
      ) : board.error ? (
        <ErrorState
          title="Couldn’t load the leaderboard"
          description={board.error.message}
          action={
            <Button variant="secondary" onClick={() => board.refetch()}>
              Try again
            </Button>
          }
        />
      ) : !leaderboardData || leaderboardData.length === 0 ? (
        <EmptyState icon={<currentTab.icon />} title="No entries yet" />
      ) : activeTab === "fastest" ? (
        <ul className="divide-y divide-line">
          {(leaderboardData as FastestCompletionData[]).map((entry) => (
            <FastestCompletionEntry
              key={`${entry.userId}-${entry.releaseId}`}
              rank={entry.rank}
              userId={entry.userId}
              userName={entry.userName}
              gameSlug={entry.gameSlug}
              gameTitle={entry.gameTitle}
              releaseId={entry.releaseId}
              completionTimeHours={entry.completionTimeHours}
              completedAt={entry.completedAt}
              highlight={entry.userId === currentUserId}
            />
          ))}
        </ul>
      ) : (
        <ul className="divide-y divide-line">
          {(leaderboardData as LeaderboardEntryData[]).map((entry) => (
            <LeaderboardEntry
              key={entry.userId}
              rank={entry.rank}
              userId={entry.userId}
              userName={entry.userName}
              value={entry.value}
              valueLabel={labelFor(VALUE_LABELS[activeTab], entry.value)}
              secondaryValue={entry.secondaryValue}
              secondaryLabel={labelFor(SECONDARY_LABELS[activeTab], entry.secondaryValue)}
              highlight={entry.userId === currentUserId}
            />
          ))}
        </ul>
      )}

      {isLoaded && !isSignedIn && (
        <p className="mt-6 text-sm text-fg-2">
          <Link
            href="/sign-in"
            className="rounded-sm text-fg underline decoration-line-strong underline-offset-4 focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            Sign in
          </Link>{" "}
          to see your rank.
        </p>
      )}
    </PageShell>
  );
}

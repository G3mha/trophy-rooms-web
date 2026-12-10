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
  PageSkeleton,
  LeaderboardEntry,
  FastestCompletionEntry,
  CatalogHero,
  EmptyState,
  FilterTabs,
  PageShell,
} from "@/components";

type LeaderboardTab =
  | "trophies"
  | "achievements"
  | "games"
  | "fastest";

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
  gameId: string;
  gameTitle: string;
  completionTimeHours: number;
  completedAt: string;
}

const TABS: { value: LeaderboardTab; label: string; icon: LucideIcon }[] = [
  { value: "trophies", label: "Platinums", icon: Trophy },
  { value: "achievements", label: "Trophies", icon: Medal },
  { value: "games", label: "Games", icon: Gamepad2 },
  { value: "fastest", label: "Fastest Platinum", icon: Zap },
];

// Trophies show as a trophy icon; the word stays for screen readers
const ACHIEVEMENTS_LABEL = (
  <>
    <Trophy size={12} className="inline align-[-0.125em]" aria-hidden />
    <span className="sr-only">Trophies</span>
  </>
);

const VALUE_LABELS: Record<LeaderboardTab, ReactNode> = {
  trophies: "Platinums",
  achievements: ACHIEVEMENTS_LABEL,
  games: "Games",
  fastest: "",
};

const SECONDARY_LABELS: Record<LeaderboardTab, ReactNode> = {
  trophies: ACHIEVEMENTS_LABEL,
  achievements: "Platinums",
  games: "Platinums",
  fastest: "",
};

// "1 Platinum", not "1 Platinums". Icon labels pass through unchanged
function labelFor(label: ReactNode, count?: number): ReactNode {
  return count === 1 && typeof label === "string" ? label.replace(/s$/, "") : label;
}

export default function LeaderboardsPage() {
  const [activeTab, setActiveTab] = useState<LeaderboardTab>("trophies");
  const { isLoaded, isSignedIn } = useAuth();
  // Leaderboard entries carry the database user id, so match against me.id
  const { data: meData } = useQuery(GET_ME, { skip: !isSignedIn });

  const { data: trophiesData, loading: trophiesLoading } = useQuery(
    GET_LEADERBOARD_BY_TROPHIES,
    {
      variables: { limit: 25 },
      skip: activeTab !== "trophies",
    }
  );

  const { data: achievementsData, loading: achievementsLoading } = useQuery(
    GET_LEADERBOARD_BY_ACHIEVEMENTS,
    {
      variables: { limit: 25 },
      skip: activeTab !== "achievements",
    }
  );

  const { data: gamesData, loading: gamesLoading } = useQuery(
    GET_LEADERBOARD_BY_GAMES,
    {
      variables: { limit: 25 },
      skip: activeTab !== "games",
    }
  );

  const { data: fastestData, loading: fastestLoading } = useQuery(
    GET_FASTEST_COMPLETIONS,
    {
      variables: { limit: 25 },
      skip: activeTab !== "fastest",
    }
  );

  const getLeaderboardData = (): LeaderboardEntryData[] | FastestCompletionData[] | null => {
    switch (activeTab) {
      case "trophies":
        return trophiesData?.leaderboardByTrophies || null;
      case "achievements":
        return achievementsData?.leaderboardByAchievements || null;
      case "games":
        return gamesData?.leaderboardByGamesPlayed || null;
      case "fastest":
        return fastestData?.fastestCompletions || null;
      default:
        return null;
    }
  };

  const isLoading = () => {
    switch (activeTab) {
      case "trophies":
        return trophiesLoading;
      case "achievements":
        return achievementsLoading;
      case "games":
        return gamesLoading;
      case "fastest":
        return fastestLoading;
      default:
        return false;
    }
  };

  const currentTab = TABS.find((t) => t.value === activeTab)!;
  const leaderboardData = getLeaderboardData();
  const loading = isLoading();
  const currentUserId = meData?.me?.id;

  return (
    <PageShell className="py-10">
      <CatalogHero title="Leaderboards" />

      <FilterTabs label="Board" className="mb-2" tabs={TABS} value={activeTab} onChange={setActiveTab} />

      {loading ? (
        <PageSkeleton variant="rows" label="Loading leaderboard" header={false} count={10} />
      ) : !leaderboardData || leaderboardData.length === 0 ? (
        <EmptyState icon={<currentTab.icon />} title="No entries yet" />
      ) : activeTab === "fastest" ? (
        <ul className="divide-y divide-line">
          {(leaderboardData as FastestCompletionData[]).map((entry) => (
            <FastestCompletionEntry
              key={`${entry.userId}-${entry.gameId}`}
              rank={entry.rank}
              userId={entry.userId}
              userName={entry.userName}
              gameId={entry.gameId}
              gameTitle={entry.gameTitle}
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

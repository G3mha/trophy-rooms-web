"use client";

import { useState } from "react";
import { useQuery } from "@apollo/client";
import { useAuth } from "@/lib/auth";
import { Gamepad2, Trophy, Inbox } from "lucide-react";
import {
  GET_ACTIVITY_FEED,
  GET_ME,
  GET_RECENT_TROPHY_ACTIVITY,
} from "@/graphql/queries";
import {
  PageSkeleton,
  ActivityFeedEntry,
  CatalogHero,
  EmptyState,
  FilterTabs,
  PageShell,
} from "@/components";

type ActivityFilter = "all" | "trophies";

interface ActivityEntry {
  id: string;
  type: "achievement" | "trophy";
  userId: string;
  userName: string | null;
  achievementId?: string;
  achievementTitle?: string;
  achievementTier?: "BRONZE" | "SILVER" | "GOLD" | "PLATINUM";
  gameFamilyId: string;
  gameTitle: string;
  earnedAt: string;
}

interface TrophyEntry {
  id: string;
  userId: string;
  userName: string | null;
  gameFamilyId: string;
  gameTitle: string;
  earnedAt: string;
}

export default function ActivityPage() {
  const [filter, setFilter] = useState<ActivityFilter>("all");
  const { isSignedIn } = useAuth();
  // Feed entries carry the database user id, so match against me.id
  const { data: meData } = useQuery(GET_ME, { skip: !isSignedIn });

  const { data: allData, loading: allLoading } = useQuery(GET_ACTIVITY_FEED, {
    variables: { limit: 50 },
    skip: filter !== "all",
  });

  const { data: trophyData, loading: trophyLoading } = useQuery(
    GET_RECENT_TROPHY_ACTIVITY,
    {
      variables: { limit: 30 },
      skip: filter !== "trophies",
    }
  );

  const loading = filter === "all" ? allLoading : trophyLoading;

  const getActivityData = (): ActivityEntry[] => {
    if (filter === "all") {
      return allData?.activityFeed || [];
    }

    return (trophyData?.recentTrophyActivity || []).map((t: TrophyEntry) => ({
      id: `trophy-${t.id}`,
      type: "trophy" as const,
      userId: t.userId,
      userName: t.userName,
      gameFamilyId: t.gameFamilyId,
      gameTitle: t.gameTitle,
      earnedAt: t.earnedAt,
    }));
  };

  const activityData = getActivityData();
  const currentUserId = meData?.me?.id;

  return (
    <PageShell className="py-10">
      <CatalogHero title="Activity Feed" />

      <FilterTabs
        label="Show"
        className="mb-2"
        value={filter}
        onChange={setFilter}
        tabs={[
          { label: "All activity", value: "all", icon: Gamepad2 },
          { label: "Platinums only", value: "trophies", icon: Trophy },
        ]}
      />

      {loading ? (
        <PageSkeleton variant="rows" label="Loading activity" header={false} />
      ) : activityData.length === 0 ? (
        <EmptyState
          icon={<Inbox />}
          title="No activity yet"
          description="Be the first to earn a trophy."
        />
      ) : (
        <ul className="divide-y divide-line">
          {activityData.map((entry) => (
            <ActivityFeedEntry
              key={entry.id}
              id={entry.id}
              type={entry.type}
              userId={entry.userId}
              userName={entry.userName}
              achievementId={entry.achievementId}
              achievementTitle={entry.achievementTitle}
              achievementTier={entry.achievementTier}
              gameId={entry.gameFamilyId}
              gameTitle={entry.gameTitle}
              earnedAt={entry.earnedAt}
              highlight={entry.userId === currentUserId}
            />
          ))}
        </ul>
      )}
    </PageShell>
  );
}

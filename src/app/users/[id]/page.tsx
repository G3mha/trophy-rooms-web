"use client";

import { use } from "react";
import { useQuery } from "@apollo/client";
import { User } from "lucide-react";
import {
  GET_USER,
  GET_USER_TROPHIES,
  GET_USER_GAME_PROGRESS,
} from "@/graphql/queries";
import {
  PageShell,
  PageSkeleton,
  EmptyState,
  Button,
  ProfileHeader,
  ProfileShowcases,
  RecentActivity,
} from "@/components";
import { ProfileGames, type GameProgress } from "@/components/ProfileGames";

export default function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const { data: userData, loading: userLoading, error: userError } = useQuery(
    GET_USER,
    {
      variables: { id },
    }
  );

  const { data: trophiesData, loading: trophiesLoading } = useQuery(
    GET_USER_TROPHIES,
    {
      variables: { userId: id, first: 100 },
    }
  );

  const { data: progressData, loading: progressLoading } = useQuery(
    GET_USER_GAME_PROGRESS,
    {
      variables: { userId: id },
    }
  );

  const loading = userLoading || trophiesLoading || progressLoading;
  const user = userData?.user;
  const trophyCount = trophiesData?.userTrophies?.totalCount || 0;
  const gameProgress: GameProgress[] = progressData?.userGameProgress || [];

  if (loading) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="profile" label="Loading profile" />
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

  return (
    <PageShell className="py-10">
      <div className="flex flex-col gap-12">
        <ProfileHeader
          name={user.name}
          userId={id}
          memberSince={user.createdAt || new Date().toISOString()}
          achievementCount={user.achievementCount || 0}
          trophyCount={trophyCount}
          gamesPlayed={gameProgress.length}
          stats={user.stats}
          avatarUrl={user.avatarUrl}
          bio={user.bio}
          socialLinks={user.socialLinks}
        />
        <ProfileShowcases profile={user} />
        <RecentActivity achievements={user.recentAchievements ?? []} />
        <ProfileGames progress={gameProgress} isOwnProfile={false} />
      </div>
    </PageShell>
  );
}

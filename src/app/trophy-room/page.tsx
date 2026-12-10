"use client";

import { useQuery } from "@apollo/client";
import { toast } from "sonner";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import {
  GET_ME,
  GET_MY_TROPHIES,
  GET_MY_GAME_PROGRESS,
  GET_MY_PROFILE,
} from "@/graphql/queries";
import {
  PageShell,
  PageSkeleton,
  ProfileHeader,
  ProfileShowcases,
} from "@/components";
import { ProfileGames, type GameProgress } from "@/components/ProfileGames";

export default function TrophyRoom() {
  const { isSignedIn, isLoaded } = useAuth();

  const { data: userData, loading: userLoading } = useQuery(GET_ME, {
    skip: !isSignedIn,
  });

  const { data: trophiesData, loading: trophiesLoading } = useQuery(
    GET_MY_TROPHIES,
    {
      variables: { first: 100 },
      skip: !isSignedIn,
    }
  );

  const { data: progressData, loading: progressLoading } = useQuery(
    GET_MY_GAME_PROGRESS,
    {
      skip: !isSignedIn,
    }
  );

  const { data: profileData, loading: profileLoading } = useQuery(GET_MY_PROFILE, {
    skip: !isSignedIn,
  });

  if (!isLoaded) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="rows" label="Loading your trophy room" />
      </PageShell>
    );
  }

  if (!isSignedIn) {
    return <RedirectToSignIn />;
  }

  const loading = userLoading || trophiesLoading || progressLoading || profileLoading;
  const profile = profileData?.me;
  const user = userData?.me;
  const trophyCount = trophiesData?.myTrophies?.totalCount || 0;
  const gameProgress: GameProgress[] = progressData?.myGameProgress || [];

  if (loading) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="rows" label="Loading your trophy room" />
      </PageShell>
    );
  }

  const handleShare = () => {
    const url = `${window.location.origin}/users/${user?.id}`;
    navigator.clipboard.writeText(url);
    toast.success("Profile link copied to clipboard!");
  };

  return (
    <PageShell className="py-10">
      <div className="flex flex-col gap-12">
        <ProfileHeader
          name={user?.name}
          userId={user?.id || ""}
          memberSince={user?.createdAt || new Date().toISOString()}
          achievementCount={user?.achievementCount || 0}
          trophyCount={trophyCount}
          gamesPlayed={gameProgress.length}
          stats={user?.stats}
          isOwnProfile={true}
          onShare={handleShare}
          avatarUrl={profile?.avatarUrl}
          bio={profile?.bio}
          socialLinks={profile?.socialLinks}
        />
        {profile && <ProfileShowcases profile={profile} />}
        <ProfileGames progress={gameProgress} isOwnProfile />
      </div>
    </PageShell>
  );
}

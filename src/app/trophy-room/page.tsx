"use client";

import { useQuery } from "@apollo/client";
import { toast } from "sonner";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import { userHref } from "@/lib/links";
import { GET_ME, GET_MY_TROPHIES, GET_MY_RUNS, GET_MY_PROFILE } from "@/graphql/queries";
import {
  Button,
  ErrorState,
  PageShell,
  PageSkeleton,
  ProfileHeader,
  ProfileShowcases,
} from "@/components";
import { ProfileGames, type ProfileRun, type ProfileTrophy } from "@/components/ProfileGames";

export default function TrophyRoom() {
  const { isSignedIn, isLoaded } = useAuth();
  // So "Try again" shows the skeleton while it retries
  const options = { skip: !isSignedIn, notifyOnNetworkStatusChange: true };

  const me = useQuery(GET_ME, options);
  // shortcut: the newest 100 Platinums; page with `after` once someone holds more
  const trophies = useQuery(GET_MY_TROPHIES, { ...options, variables: { first: 100 } });
  // The library's list, so the two share one cache entry
  const runs = useQuery<{ myRuns: ProfileRun[] }>(GET_MY_RUNS, options);
  const myProfile = useQuery(GET_MY_PROFILE, options);

  const queries = [me, trophies, runs, myProfile];
  if (!isLoaded || (isSignedIn && queries.some((query) => query.loading && !query.data))) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="profile" label="Loading your trophy room" />
      </PageShell>
    );
  }

  if (!isSignedIn) {
    return <RedirectToSignIn />;
  }

  const user = me.data?.me;
  const profile = myProfile.data?.me;
  const failed = queries.find((query) => query.error);
  if (failed || !user) {
    return (
      <PageShell className="py-10">
        <ErrorState
          title="Couldn’t load your trophy room"
          description={failed?.error?.message}
          action={
            <Button variant="secondary" onClick={() => queries.forEach((query) => query.refetch())}>
              Try again
            </Button>
          }
        />
      </PageShell>
    );
  }

  const handleShare = () => {
    navigator.clipboard.writeText(`${window.location.origin}${userHref(user.id)}`);
    toast.success("Profile link copied to clipboard!");
  };

  return (
    <PageShell className="py-10">
      <div className="flex flex-col gap-12">
        <ProfileHeader
          name={user.name}
          userId={user.id}
          memberSince={user.createdAt}
          achievementCount={user.achievementCount}
          trophyCount={user.trophyCount}
          gamesPlayed={user.gamesPlayedCount}
          stats={user.stats}
          isOwnProfile={true}
          onShare={handleShare}
          avatarUrl={profile?.avatarUrl}
          bio={profile?.bio}
          socialLinks={profile?.socialLinks}
        />
        {profile && <ProfileShowcases profile={profile} />}
        <ProfileGames
          trophies={(trophies.data?.myTrophies?.edges ?? []).map((edge: { node: ProfileTrophy }) => edge.node)}
          runs={runs.data?.myRuns ?? []}
          isOwnProfile
        />
      </div>
    </PageShell>
  );
}

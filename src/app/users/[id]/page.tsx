"use client";

import { use } from "react";
import { useQuery } from "@apollo/client";
import { User } from "lucide-react";
import { GET_USER, GET_USER_RUNS, GET_USER_TROPHIES } from "@/graphql/queries";
import {
  PageShell,
  PageSkeleton,
  EmptyState,
  ErrorState,
  Button,
  ProfileHeader,
  ProfileShowcases,
} from "@/components";
import { ProfileGames, type ProfileRun, type ProfileTrophy } from "@/components/ProfileGames";

export default function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  // So "Try again" shows the skeleton while it retries
  const options = { notifyOnNetworkStatusChange: true };

  const user = useQuery(GET_USER, { ...options, variables: { id } });
  // shortcut: the newest 100 Platinums; page with `after` once someone holds more
  const trophies = useQuery(GET_USER_TROPHIES, { ...options, variables: { userId: id, first: 100 } });
  // shortcut: the first 100 playing runs; page with `after` if anyone plays more at once
  const runs = useQuery<{ userRuns: ProfileRun[] }>(GET_USER_RUNS, {
    ...options,
    variables: { userId: id, status: "PLAYING", first: 100 },
  });

  const queries = [user, trophies, runs];
  if (queries.some((query) => query.loading && !query.data)) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="profile" label="Loading profile" />
      </PageShell>
    );
  }

  const failed = queries.find((query) => query.error);
  if (failed) {
    return (
      <PageShell className="py-10">
        <ErrorState
          title="Couldn’t load this profile"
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

  const profile = user.data?.user;
  if (!profile) {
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
          name={profile.name}
          userId={id}
          memberSince={profile.createdAt}
          achievementCount={profile.achievementCount}
          trophyCount={profile.trophyCount}
          gamesPlayed={profile.gamesPlayedCount}
          stats={profile.stats}
          avatarUrl={profile.avatarUrl}
          bio={profile.bio}
          socialLinks={profile.socialLinks}
        />
        <ProfileShowcases profile={profile} />
        <ProfileGames
          trophies={(trophies.data?.userTrophies?.edges ?? []).map((edge: { node: ProfileTrophy }) => edge.node)}
          runs={runs.data?.userRuns ?? []}
          isOwnProfile={false}
        />
      </div>
    </PageShell>
  );
}

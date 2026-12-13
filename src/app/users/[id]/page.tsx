"use client";

import { use, useState } from "react";
import { useMutation, useQuery } from "@apollo/client";
import { Ellipsis, User } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { getDisplayName } from "@/lib/avatar-utils";
import { BLOCK_USER, GET_ME, GET_MY_BLOCKED_USERS, GET_USER, GET_USER_RUNS, GET_USER_TROPHIES, UNBLOCK_USER } from "@/graphql";
import { AdminConfirmDialog } from "@/components/admin";
import { ReportDialog } from "@/components/ReportDialog";
import { UserAvatar } from "@/components/UserAvatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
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

  const { isSignedIn } = useAuth();
  const { data: meData } = useQuery<{ me: { id: string } | null }>(GET_ME, { skip: !isSignedIn });
  const [reporting, setReporting] = useState(false);
  const [confirmingBlock, setConfirmingBlock] = useState(false);
  const refetchQueries = [{ query: GET_USER, variables: { id } }, { query: GET_MY_BLOCKED_USERS }];
  const [blockUser, { loading: blocking }] = useMutation(BLOCK_USER, { refetchQueries });
  const [unblockUser, { loading: unblocking }] = useMutation(UNBLOCK_USER, { refetchQueries });

  const run = async (
    action: typeof blockUser,
    fallback: string,
  ) => {
    try {
      const { data } = await action({ variables: { userId: id } });
      const result = data?.blockUser ?? data?.unblockUser;
      if (!result?.success) throw new Error(result?.error?.message ?? fallback);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : fallback);
      return false;
    }
  };

  const queries = [user, trophies, runs];

  // A person the viewer blocked: only their name, picture and Unblock
  if (user.data?.user?.isBlockedByMe) {
    const blocked = user.data.user;
    return (
      <PageShell className="py-10">
        <section aria-label="Profile" className="flex items-center gap-4 border-b border-line pb-8 sm:gap-6">
          <UserAvatar
            name={blocked.name}
            userId={id}
            avatarUrl={blocked.avatarUrl}
            className="size-16 text-2xl sm:size-[88px]"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <h1 className="heading-display text-[32px] break-words sm:text-[40px]">
              {getDisplayName(blocked.name, id)}
            </h1>
            <Button
              variant="secondary"
              size="sm"
              className="self-start"
              loading={unblocking}
              onClick={() => run(unblockUser, "Couldn’t unblock this person.")}
            >
              Unblock
            </Button>
          </div>
        </section>
      </PageShell>
    );
  }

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
          description="This user doesn’t exist or their profile is not available."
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
          shinyRadarUrl={profile.shinyRadarUrl}
          actions={
            isSignedIn && meData?.me && meData.me.id !== id ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="secondary" size="icon" className="h-9 w-9" aria-label="More options">
                      <Ellipsis size={16} aria-hidden />
                    </Button>
                  }
                />
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setReporting(true)}>Report</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setConfirmingBlock(true)}>Block</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : undefined
          }
        />
        <ProfileShowcases profile={profile} />
        <ProfileGames
          trophies={(trophies.data?.userTrophies?.edges ?? []).map((edge: { node: ProfileTrophy }) => edge.node)}
          runs={runs.data?.userRuns ?? []}
          isOwnProfile={false}
        />
      </div>
      <ReportDialog target="USER" targetId={id} open={reporting} onOpenChange={setReporting} />
      <AdminConfirmDialog
        open={confirmingBlock}
        title={`Block ${getDisplayName(profile.name, id)}?`}
        description="You won’t see each other’s profiles or activity."
        confirmLabel="Block"
        loading={blocking}
        onOpenChange={(open) => !blocking && setConfirmingBlock(open)}
        onConfirm={async () => {
          if (await run(blockUser, "Couldn’t block this person.")) setConfirmingBlock(false);
        }}
      />
    </PageShell>
  );
}

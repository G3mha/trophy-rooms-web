"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@apollo/client";
import { signInPicture } from "shared-account";
import { toast } from "sonner";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import { userHref } from "@/lib/links";
import { useProfileForm } from "@/lib/use-profile-form";
import { GET_ME, GET_MY_TROPHIES, GET_MY_RUNS, GET_MY_PROFILE } from "@/graphql/queries";
import {
  Button,
  ErrorState,
  PageShell,
  PageSkeleton,
  ProfileHeader,
  ProfileShowcases,
} from "@/components";
import { AdminConfirmDialog } from "@/components/admin";
import { AvatarEditor, BioEditor, LinksEditor, NameEditor, ShowcaseEditors } from "@/components/ProfileEditor";
import { ProfileGames, type ProfileRun, type ProfileTrophy } from "@/components/ProfileGames";

const loadingState = (
  <PageShell className="py-10">
    <PageSkeleton variant="profile" label="Loading your trophy room" />
  </PageShell>
);

// useSearchParams needs a Suspense boundary on a page Next renders ahead of time
export default function TrophyRoomPage() {
  return (
    <Suspense fallback={loadingState}>
      <TrophyRoom />
    </Suspense>
  );
}

function TrophyRoom() {
  const { isSignedIn, isLoaded, user: login, userId: supabaseId } = useAuth();
  const router = useRouter();
  // ?edit turns the profile into its editor, in place
  const editing = useSearchParams().has("edit");
  const [discarding, setDiscarding] = useState(false);
  // So "Try again" shows the skeleton while it retries
  const options = { skip: !isSignedIn, notifyOnNetworkStatusChange: true };

  const me = useQuery(GET_ME, options);
  // shortcut: the newest 100 Platinums; page with `after` once someone holds more
  const trophies = useQuery(GET_MY_TROPHIES, { ...options, variables: { first: 100 } });
  // The library's list, so the two share one cache entry
  const runs = useQuery<{ myRuns: ProfileRun[] }>(GET_MY_RUNS, options);
  const myProfile = useQuery(GET_MY_PROFILE, options);
  const form = useProfileForm(myProfile.data?.me, supabaseId, editing);

  const queries = [me, trophies, runs, myProfile];
  if (!isLoaded || (isSignedIn && queries.some((query) => query.loading && !query.data))) {
    return loadingState;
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
    toast.success("Profile link copied.");
  };
  const stopEditing = () => router.replace("/trophy-room");
  const save = async () => {
    if (!(await form.save())) return;
    toast.success("Profile saved.");
    stopEditing();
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
          shinyRadarUrl={profile?.shinyRadarUrl}
          editor={
            editing && profile
              ? {
                  avatar: (
                    <AvatarEditor
                      form={form}
                      name={user.name}
                      userId={user.id}
                      avatarUrl={profile.avatarUrl}
                      signInPicture={signInPicture(login)}
                    />
                  ),
                  name: <NameEditor form={form} userId={user.id} />,
                  bio: <BioEditor form={form} />,
                  links: <LinksEditor form={form} shinyRadarUrl={profile.shinyRadarUrl} />,
                  // Where Edit profile and Share sat
                  actions: (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={form.saving}
                        onClick={() => (form.dirty ? setDiscarding(true) : stopEditing())}
                      >
                        Cancel
                      </Button>
                      <Button size="sm" loading={form.saving} disabled={!form.dirty} onClick={save}>
                        Save
                      </Button>
                    </>
                  ),
                }
              : undefined
          }
        />
        {editing ? <ShowcaseEditors form={form} /> : profile && <ProfileShowcases profile={profile} />}
        <ProfileGames
          trophies={(trophies.data?.myTrophies?.edges ?? []).map((edge: { node: ProfileTrophy }) => edge.node)}
          runs={runs.data?.myRuns ?? []}
          isOwnProfile
        />
      </div>
      <AdminConfirmDialog
        open={discarding}
        title="Discard your changes?"
        description="Your profile stays as it was before you started editing."
        confirmLabel="Discard"
        onOpenChange={setDiscarding}
        onConfirm={() => {
          setDiscarding(false);
          stopEditing();
        }}
      />
    </PageShell>
  );
}

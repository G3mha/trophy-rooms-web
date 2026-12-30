"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@apollo/client";
import posthog from "posthog-js";
import { Link as LinkIcon, RefreshCw, X } from "lucide-react";
import { AccountRow, RemoveDialog, SharedAccount } from "shared-account";
import { toast } from "sonner";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { PageSkeleton, FormAlert, Button, CatalogHero, PageShell, SectionHeading, UserAvatar } from "@/components";
import { AdminConfirmDialog } from "@/components/admin";
import { PlayStationLogo, RetroAchievementsLogo } from "@/components/auth";
import { DELETE_MY_ACCOUNT, GET_ME, GET_MY_BLOCKED_USERS, GET_MY_SYNC_TIMES, UNBLOCK_USER, UNLINK_PLAYSTATION, UNLINK_RETROACHIEVEMENTS } from "@/graphql";
import { formatTimeAgo } from "@/lib/format";
import { getMutationMessage } from "@/lib/mutation-utils";
import { getDisplayName } from "@/lib/avatar-utils";
import { userHref } from "@/lib/links";
import { accountUI, SHARED_PROFILE_URL } from "@/lib/shared-account";
import { Checkbox } from "@/components/ui/checkbox";

interface SyncTimes {
  id: string;
  steamSyncedAt: string | null;
  xboxSyncedAt: string | null;
  playStationSyncedAt: string | null;
  playStationOnlineId: string | null;
  retroAchievementsSyncedAt: string | null;
  retroAchievementsUsername: string | null;
}

type UnlinkResult = { success: boolean; error: { code: string; message: string; field: string | null } | null };

const rowClass = "flex flex-wrap items-center gap-x-4 gap-y-3 py-4";

const LastSynced = ({ at }: { at?: string | null }) =>
  at && <span className="text-[13px] tabular-nums text-fg-3">Last synced {formatTimeAgo(at)}</span>;

/** The round button to a page that syncs or links an account. `label` names it for screen readers, and in its tooltip. */
const RoundLink = ({ href, label, children }: { href: string; label: string; children: ReactNode }) => (
  <Button href={href} variant="secondary" size="icon-round" aria-label={label} title={label}>
    {children}
  </Button>
);

/**
 * An account that's linked with a code, for its trophies. It isn't a way to
 * sign in: Sony only offers that to partners, and RetroAchievements has none
 * for other sites. So only Trophy Rooms lists these.
 */
function LinkedRow({
  logo,
  label,
  href,
  username,
  syncedAt,
  deletes,
  unlink,
}: {
  logo: ReactNode;
  label: string;
  href: string;
  username?: string | null;
  syncedAt?: string | null;
  /** What unlinking removes, as the privacy policy lists it */
  deletes: string;
  unlink: () => Promise<UnlinkResult | undefined>;
}) {
  const [confirming, setConfirming] = useState(false);
  const handleUnlink = async () => {
    try {
      const result = await unlink();
      if (!result?.success) return getMutationMessage(result?.error);
    } catch (err) {
      return getMutationMessage(err as Error);
    }
    toast.success("Unlinked.");
    return null;
  };

  return (
    <AccountRow
      logo={logo}
      label={label}
      detail={
        username && (
          <>
            <span className="text-sm text-fg-2 break-all">{username}</span>
            <LastSynced at={syncedAt} />
          </>
        )
      }
    >
      <RoundLink href={href} label={`${username ? "Sync" : "Link"} ${label}`}>
        {username ? <RefreshCw /> : <LinkIcon />}
      </RoundLink>
      {username && (
        <Button
          variant="secondary"
          size="icon-round"
          aria-label={`Unlink ${label}`}
          title={`Unlink ${label}`}
          onClick={() => setConfirming(true)}
        >
          <X />
        </Button>
      )}
      {confirming && (
        <RemoveDialog
          ui={accountUI}
          title={`Unlink ${label}?`}
          action="Unlink"
          onConfirm={handleUnlink}
          onClose={() => setConfirming(false)}
        >
          This deletes {deletes} from Trophy Rooms. The games you imported stay.
        </RemoveDialog>
      )}
    </AccountRow>
  );
}

export default function AccountPage() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) {
    return (
      <PageShell width="reading" className="py-10">
        <PageSkeleton variant="rows" label="Loading account" />
      </PageShell>
    );
  }
  return isSignedIn ? <Account /> : <RedirectToSignIn />;
}

function Account() {
  // Supabase sends OAuth link failures (e.g. that Google account already
  // belongs to another user) back here as query params.
  const [connectError] = useState(() => new URLSearchParams(window.location.search).get("error_description"));
  const [sharingUsage, setSharingUsage] = useState(() => posthog.__loaded && !posthog.has_opted_out_capturing());

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();
  const [deleteMyAccount, { loading: deleting, client }] = useMutation(DELETE_MY_ACCOUNT);

  const { data: blockedData } = useQuery<{
    myBlockedUsers: { id: string; name?: string | null; avatarUrl?: string | null }[];
  }>(GET_MY_BLOCKED_USERS);
  const [unblockUser] = useMutation(UNBLOCK_USER, { refetchQueries: [{ query: GET_MY_BLOCKED_USERS }] });
  const [unblocking, setUnblocking] = useState<{ id: string; name: string } | null>(null);

  // Last syncs and the linked PlayStation and RetroAchievements accounts; without them the rows just leave them out
  const { data: syncData } = useQuery<{ me: SyncTimes | null }>(GET_MY_SYNC_TIMES, { fetchPolicy: "network-only" });
  const [unlinkPlayStation] = useMutation<{ unlinkPlayStation: UnlinkResult }>(UNLINK_PLAYSTATION, {
    refetchQueries: [{ query: GET_MY_SYNC_TIMES }],
  });
  const [unlinkRetroAchievements] = useMutation<{ unlinkRetroAchievements: UnlinkResult }>(UNLINK_RETROACHIEVEMENTS, {
    refetchQueries: [{ query: GET_MY_SYNC_TIMES }],
  });
  const synced = syncData?.me;

  const handleUnblock = async (userId: string) => {
    try {
      const { data } = await unblockUser({ variables: { userId } });
      return data?.unblockUser?.success ? null : (data?.unblockUser?.error?.message ?? "Couldn’t unblock this person.");
    } catch (err) {
      return err instanceof Error ? err.message : "Couldn’t unblock this person.";
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteError(undefined);
    try {
      const { data } = await deleteMyAccount();
      if (!data?.deleteMyAccount?.success) {
        throw new Error(data?.deleteMyAccount?.error?.message ?? "Couldn’t delete your account.");
      }
    } catch (err) {
      setConfirmingDelete(false);
      setDeleteError(err instanceof Error ? err.message : "Couldn’t delete your account.");
      return;
    }
    // The identity is already gone server-side, so only clear this browser's session
    await getSupabaseBrowserClient().auth.signOut({ scope: "local" });
    // Full reload so the Apollo cache drops the deleted user's data
    window.location.assign("/");
  };

  return (
    <PageShell width="reading" className="py-10">
      <CatalogHero title="Account" />

      <div className="pt-4">
        <SharedAccount
          supabase={getSupabaseBrowserClient()}
          apiUrl={SHARED_PROFILE_URL}
          redirectTo={`${window.location.origin}/account`}
          ui={accountUI}
          connectError={connectError}
          // The header's picture and name; other pages ask again when they open
          onProfileSaved={() => client.refetchQueries({ include: [GET_ME] })}
          // Steam and Xbox also sync
          connected={(id) => {
            const sync =
              id === "custom:steam"
                ? { href: "/sync/steam", label: "Sync Steam", at: synced?.steamSyncedAt }
                : id === "custom:xbox" && { href: "/sync/xbox", label: "Sync Xbox", at: synced?.xboxSyncedAt };
            if (!sync) return {};
            return {
              detail: <LastSynced at={sync.at} />,
              action: (
                <RoundLink href={sync.href} label={sync.label}>
                  <RefreshCw />
                </RoundLink>
              ),
            };
          }}
        >
          <LinkedRow
            logo={<PlayStationLogo className="size-5 text-[#0070D1]" />}
            label="PlayStation"
            href="/sync/playstation"
            username={synced?.playStationOnlineId}
            syncedAt={synced?.playStationSyncedAt}
            deletes="your Online ID and account ID"
            unlink={async () => (await unlinkPlayStation()).data?.unlinkPlayStation}
          />
          <LinkedRow
            logo={<RetroAchievementsLogo className="size-5 text-[#1065DF]" />}
            label="RetroAchievements"
            href="/sync/retroachievements"
            username={synced?.retroAchievementsUsername}
            syncedAt={synced?.retroAchievementsSyncedAt}
            deletes="your username, account ID and key"
            unlink={async () => (await unlinkRetroAchievements()).data?.unlinkRetroAchievements}
          />
        </SharedAccount>
      </div>

      {posthog.__loaded && (
        <section aria-labelledby="usage-heading" className="mt-10">
          <SectionHeading id="usage-heading" title="Usage data" />
          <label className="mt-4 flex items-start gap-3 text-sm text-fg">
            <Checkbox
              className="mt-0.5"
              checked={sharingUsage}
              onCheckedChange={(checked) => {
                if (checked) posthog.opt_in_capturing();
                else posthog.opt_out_capturing();
                setSharingUsage(checked);
              }}
            />
            <span>
              Share how I use Trophy Rooms
              <span className="mt-1 block text-fg-3">
                The pages and features you use go to PostHog so we can see what to improve. This
                setting applies to this browser.
              </span>
            </span>
          </label>
        </section>
      )}

      <section aria-labelledby="blocked-heading" className="mt-10">
        <SectionHeading id="blocked-heading" title="Blocked people" />
        {blockedData?.myBlockedUsers.length === 0 && (
          <p className="py-4 text-sm text-fg-3">You haven’t blocked anyone.</p>
        )}
        <ul className="divide-y divide-line">
          {blockedData?.myBlockedUsers.map((person) => {
            const name = getDisplayName(person.name, person.id);
            return (
              <li key={person.id} className={rowClass}>
                <UserAvatar userId={person.id} name={person.name} avatarUrl={person.avatarUrl} className="size-8" />
                <Link href={userHref(person.id)} className="min-w-0 flex-1 truncate text-sm font-medium hover:underline">
                  {name}
                </Link>
                <Button
                  variant="secondary"
                  size="icon-round"
                  aria-label={`Unblock ${name}`}
                  title={`Unblock ${name}`}
                  onClick={() => setUnblocking({ id: person.id, name })}
                >
                  <X />
                </Button>
              </li>
            );
          })}
        </ul>
        {unblocking && (
          <RemoveDialog
            ui={accountUI}
            title={`Unblock ${unblocking.name}?`}
            action="Unblock"
            kind="primary"
            onConfirm={() => handleUnblock(unblocking.id)}
            onClose={() => setUnblocking(null)}
          />
        )}
      </section>

      <section aria-labelledby="delete-heading" className="mt-10">
        <SectionHeading id="delete-heading" title="Delete account" />
        <div className={rowClass}>
          <p className="min-w-0 flex-1 text-sm text-fg-2">
            Deletes everything you’ve tracked: library, collection, trophies, play journal, buylist,
            sell list, the people you blocked, and any achievement sets you made. Products you added
            stay in the catalog without your name, and their box photos are deleted. Reports you’ve
            filed stay, without your name. Your sign-in and shared profile (name, picture, bio and
            handles) are deleted too, unless you also use Shiny Radar. Then they stay so you can keep
            using it.
          </p>
          <Button variant="secondary" size="sm" onClick={() => setConfirmingDelete(true)}>
            Delete
          </Button>
        </div>
        {deleteError && <FormAlert message={deleteError} />}
      </section>

      <AdminConfirmDialog
        open={confirmingDelete}
        title="Delete your account?"
        description="This deletes your Trophy Rooms data for good, and you’ll be signed out. If you also use Shiny Radar, your sign-in and shared profile stay so you can keep using it."
        confirmLabel="Delete account"
        loading={deleting}
        onOpenChange={(open) => !deleting && setConfirmingDelete(open)}
        onConfirm={handleDeleteAccount}
      />
    </PageShell>
  );
}

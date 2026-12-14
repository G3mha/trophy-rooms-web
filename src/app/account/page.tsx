"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@apollo/client";
import { toast } from "sonner";
import type { User } from "@supabase/supabase-js";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { PageSkeleton, FormAlert, Button, CatalogHero, PageShell, SectionHeading } from "@/components";
import { AdminConfirmDialog } from "@/components/admin";
import { GoogleLogo, AppleLogo, SteamLogo, XboxLogo, PlayStationLogo, DiscordLogo, RetroAchievementsLogo, VerificationCodeInput } from "@/components/auth";
import { DELETE_MY_ACCOUNT, GET_MY_BLOCKED_USERS, GET_MY_SYNC_TIMES, UNBLOCK_USER, UNLINK_PLAYSTATION, UNLINK_RETROACHIEVEMENTS } from "@/graphql";
import { formatTimeAgo } from "@/lib/format";
import { getMutationMessage } from "@/lib/mutation-utils";
import { getDisplayName } from "@/lib/avatar-utils";
import { userHref } from "@/lib/links";
import { UserAvatar } from "@/components";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import posthog from "posthog-js";
import { FormField } from "@/components/ui/form-field";

// Game platforms also sync: their rows link to the sync page and show the last sync.
// Marks take their brand color; Apple's and Steam's are black, so they stay the text color.
const PROVIDERS = [
  { id: "google", label: "Google", Logo: GoogleLogo, color: "", sync: null },
  { id: "apple", label: "Apple", Logo: AppleLogo, color: "", sync: null },
  { id: "custom:steam", label: "Steam", Logo: SteamLogo, color: "", sync: { href: "/sync/steam", syncedAt: "steamSyncedAt" } },
  { id: "custom:xbox", label: "Xbox", Logo: XboxLogo, color: "text-[#107C10]", sync: { href: "/sync/xbox", syncedAt: "xboxSyncedAt" } },
  { id: "discord", label: "Discord", Logo: DiscordLogo, color: "text-[#5865F2]", sync: null },
] as const;

interface SyncTimes {
  id: string;
  steamSyncedAt: string | null;
  xboxSyncedAt: string | null;
  playStationSyncedAt: string | null;
  playStationOnlineId: string | null;
  retroAchievementsSyncedAt: string | null;
  retroAchievementsUsername: string | null;
}

const MIN_PASSWORD_LENGTH = 8;

export default function AccountPage() {
  const { isLoaded, isSignedIn } = useAuth();
  // Fetched from the server (not the session) so identities and a pending
  // email change are current after linking, unlinking, or confirming.
  const [user, setUser] = useState<User | null>(null);
  const [editing, setEditing] = useState<"email" | "password" | null>(null);

  const [newEmail, setNewEmail] = useState("");
  const [emailError, setEmailError] = useState<string>();
  const [savingEmail, setSavingEmail] = useState(false);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string>();
  const [savingPassword, setSavingPassword] = useState(false);
  // Supabase wants an emailed code when the sign-in is over 24 hours old
  const [needsCode, setNeedsCode] = useState(false);

  const [providerError, setProviderError] = useState<string>();
  const [busyProvider, setBusyProvider] = useState<string | null>(null);

  const [sharingUsage, setSharingUsage] = useState(() => posthog.__loaded && !posthog.has_opted_out_capturing());

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();
  const [deleteMyAccount, { loading: deleting }] = useMutation(DELETE_MY_ACCOUNT);

  const { data: blockedData } = useQuery<{
    myBlockedUsers: { id: string; name?: string | null; avatarUrl?: string | null }[];
  }>(GET_MY_BLOCKED_USERS, { skip: !isSignedIn });
  const [unblockUser] = useMutation(UNBLOCK_USER, { refetchQueries: [{ query: GET_MY_BLOCKED_USERS }] });
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  // Last syncs and the linked PlayStation and RetroAchievements accounts; without them the rows just leave them out
  const { data: syncData } = useQuery<{ me: SyncTimes | null }>(GET_MY_SYNC_TIMES, { skip: !isSignedIn, fetchPolicy: "network-only" });
  const [unlinkPlayStation, { loading: unlinking }] = useMutation<{
    unlinkPlayStation: { success: boolean; error: { code: string; message: string; field: string | null } | null };
  }>(UNLINK_PLAYSTATION, { refetchQueries: [{ query: GET_MY_SYNC_TIMES }] });
  const [unlinkRetroAchievements, { loading: unlinkingRa }] = useMutation<{
    unlinkRetroAchievements: { success: boolean; error: { code: string; message: string; field: string | null } | null };
  }>(UNLINK_RETROACHIEVEMENTS, { refetchQueries: [{ query: GET_MY_SYNC_TIMES }] });

  const handleUnblock = async (userId: string) => {
    setUnblockingId(userId);
    try {
      const { data } = await unblockUser({ variables: { userId } });
      if (!data?.unblockUser?.success) throw new Error(data?.unblockUser?.error?.message ?? "Couldn’t unblock this person.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn’t unblock this person.");
    }
    setUnblockingId(null);
  };

  const loadUser = useCallback(async () => {
    const { data } = await getSupabaseBrowserClient().auth.getUser();
    setUser(data.user);
  }, []);

  useEffect(() => {
    if (!isSignedIn) return;
    loadUser();
    // Supabase sends OAuth link failures (e.g. that Google account already
    // belongs to another user) back here as query params.
    const linkError = new URLSearchParams(window.location.search).get("error_description");
    if (linkError) setProviderError(linkError);
  }, [isSignedIn, loadUser]);

  // The skeleton has no sections, so a link to one (#connected-accounts) scrolls once they're in
  const loaded = Boolean(user);
  useEffect(() => {
    if (loaded && window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [loaded]);

  if (!isLoaded || (isSignedIn && !user)) {
    return (
      <PageShell width="reading" className="py-10">
        <PageSkeleton variant="rows" label="Loading account" />
      </PageShell>
    );
  }
  if (!isSignedIn || !user) return <RedirectToSignIn />;

  const identities = user.identities ?? [];
  const redirectTo = `${window.location.origin}/account`;

  const closeEditor = () => {
    setEditing(null);
    setNewEmail("");
    setEmailError(undefined);
    setPassword("");
    setConfirmPassword("");
    setPasswordError(undefined);
    setNeedsCode(false);
  };

  const handleEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEmail(true);
    setEmailError(undefined);
    const { error } = await getSupabaseBrowserClient().auth.updateUser(
      { email: newEmail.trim() },
      { emailRedirectTo: redirectTo }
    );
    setSavingEmail(false);
    if (error) {
      setEmailError(error.message);
      return;
    }
    closeEditor();
    toast.success("Check both inboxes to confirm the change.");
    loadUser();
  };

  const sendPasswordCode = async () => {
    const { error } = await getSupabaseBrowserClient().auth.reauthenticate();
    if (error) setPasswordError(error.message);
    return !error;
  };

  const savePassword = async (nonce?: string) => {
    setSavingPassword(true);
    setPasswordError(undefined);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.updateUser({ password, nonce });
    if (error?.code === "reauthentication_needed") {
      if (await sendPasswordCode()) setNeedsCode(true);
      setSavingPassword(false);
      return;
    }
    setSavingPassword(false);
    if (error) {
      setPasswordError(error.message);
      return;
    }
    closeEditor();
    toast.success("Password saved.");
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setPasswordError("Passwords don’t match.");
      return;
    }
    savePassword();
  };

  const handleResendCode = async () => {
    setPasswordError(undefined);
    if (await sendPasswordCode()) toast.success("New code sent.");
  };

  const handleConnect = async (provider: (typeof PROVIDERS)[number]["id"]) => {
    setBusyProvider(provider);
    setProviderError(undefined);
    const { error } = await getSupabaseBrowserClient().auth.linkIdentity({
      // supabase-js types don't list custom providers
      provider: provider as "google",
      options: { redirectTo },
    });
    // On success the browser is already leaving for the provider
    if (error) {
      setProviderError(error.message);
      setBusyProvider(null);
    }
  };

  const handleDisconnect = async (provider: string) => {
    const identity = identities.find((i) => i.provider === provider);
    if (!identity) return;
    setBusyProvider(provider);
    setProviderError(undefined);
    const { error } = await getSupabaseBrowserClient().auth.unlinkIdentity(identity);
    setBusyProvider(null);
    if (error) {
      setProviderError(error.message);
      return;
    }
    toast.success("Disconnected.");
    loadUser();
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

  const rowClass = "flex flex-wrap items-center gap-x-4 gap-y-3 py-4";
  const listClass = "divide-y divide-line";

  return (
    <PageShell width="reading" className="py-10">
      <CatalogHero title="Account" />

      <section aria-labelledby="sign-in-heading" className="pt-4">
        <SectionHeading id="sign-in-heading" title="Sign-in" />
        <ul className={listClass}>
          <li className={rowClass}>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-sm font-medium">Email</span>
              <span className="text-sm text-fg-2 break-all">{user.email || "None"}</span>
              {user.new_email && (
                <span className="text-[13px] text-fg-3 wrap-anywhere">
                  {user.email
                    ? `Switching to ${user.new_email} once you open the links sent to both addresses`
                    : `Adding ${user.new_email} once you open the link we sent there`}
                </span>
              )}
            </div>
            {editing !== "email" && (
              <Button variant="secondary" size="sm" onClick={() => { closeEditor(); setEditing("email"); }}>
                {user.email ? "Change" : "Add email"}
              </Button>
            )}
            {editing === "email" && (
              <form className="flex basis-full flex-col gap-4" onSubmit={handleEmailChange}>
                <FormField
                  htmlFor="account-new-email"
                  label={user.email ? "New email" : "Email"}
                  hint={
                    user.email
                      ? "Nothing changes until you open the links we send to both addresses"
                      : "Nothing changes until you open the link we send to this address"
                  }
                >
                  <Input
                    id="account-new-email"
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    autoComplete="email"
                    autoFocus
                    required
                    disabled={savingEmail}
                  />
                </FormField>
                {emailError && <FormAlert message={emailError} />}
                <div className="flex gap-2">
                  <Button type="submit" size="sm" loading={savingEmail} disabled={!newEmail.trim()}>
                    Save email
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={closeEditor}>
                    Cancel
                  </Button>
                </div>
              </form>
            )}
          </li>

          {user.email && (
            <li className={rowClass}>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-sm font-medium">Password</span>
              </div>
              {editing !== "password" && (
                <Button variant="secondary" size="sm" onClick={() => { closeEditor(); setEditing("password"); }}>
                  Change
                </Button>
              )}
              {editing === "password" && needsCode && (
                <div className="flex basis-full flex-col gap-4">
                  <p className="text-sm text-fg-2 wrap-anywhere">
                    Enter the code we emailed to {user.email} to confirm it’s you.
                  </p>
                  <VerificationCodeInput
                    onComplete={(code) => savePassword(code)}
                    loading={savingPassword}
                    error={passwordError}
                  />
                  <div className="flex gap-2">
                    <Button type="button" variant="ghost" size="sm" onClick={handleResendCode}>
                      Resend code
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={closeEditor}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
              {editing === "password" && !needsCode && (
                <form className="flex basis-full flex-col gap-4" onSubmit={handlePasswordChange}>
                  <FormField
                    htmlFor="account-new-password"
                    label="New password"
                    hint={`At least ${MIN_PASSWORD_LENGTH} characters`}
                  >
                    <Input
                      id="account-new-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      autoFocus
                      minLength={MIN_PASSWORD_LENGTH}
                      required
                      disabled={savingPassword}
                    />
                  </FormField>
                  <FormField htmlFor="account-confirm-password" label="Confirm new password">
                    <Input
                      id="account-confirm-password"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                      minLength={MIN_PASSWORD_LENGTH}
                      required
                      disabled={savingPassword}
                    />
                  </FormField>
                  {passwordError && <FormAlert message={passwordError} />}
                  <div className="flex gap-2">
                    <Button
                      type="submit"
                      size="sm"
                      loading={savingPassword}
                      disabled={!password || !confirmPassword}
                    >
                      Save password
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={closeEditor}>
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </li>
          )}
        </ul>
      </section>

      <section id="connected-accounts" aria-labelledby="connected-heading" className="mt-10 scroll-mt-20">
        <SectionHeading id="connected-heading" title="Connected accounts" />
        <ul className={listClass}>
          {PROVIDERS.map(({ id, label, Logo, color, sync }) => {
            const identity = identities.find((i) => i.provider === id);
            // Steam shares no email, so its row shows the Steam name instead
            const identityLabel = (identity?.identity_data?.email ??
              identity?.identity_data?.preferred_username ??
              identity?.identity_data?.name) as string | undefined;
            // Supabase refuses to remove the last way to sign in
            const onlySignIn = identities.length < 2;
            const lastSync = sync && identity ? syncData?.me?.[sync.syncedAt] : null;
            return (
              <li key={id} className={rowClass}>
                <span className="flex size-8 shrink-0 items-center justify-center">
                  <Logo className={`size-5 ${color}`} />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-sm font-medium">{label}</span>
                  {identity && identityLabel && (
                    <span className="text-sm text-fg-2 break-all">{identityLabel}</span>
                  )}
                  {lastSync && <span className="text-[13px] tabular-nums text-fg-3">Last synced {formatTimeAgo(lastSync)}</span>}
                </div>
                {identity && sync && (
                  <Button href={sync.href} variant="secondary" size="sm">
                    Sync
                  </Button>
                )}
                {identity ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={busyProvider === id}
                    disabled={onlySignIn}
                    aria-describedby={onlySignIn ? `${id}-disconnect-reason` : undefined}
                    onClick={() => handleDisconnect(id)}
                  >
                    Disconnect
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={busyProvider === id}
                    onClick={() => handleConnect(id)}
                  >
                    Connect
                  </Button>
                )}
                {identity && onlySignIn && (
                  <p id={`${id}-disconnect-reason`} className="basis-full text-[13px] text-fg-3">Add another way to sign in first</p>
                )}
              </li>
            );
          })}
          {/* Not a way to sign in: Sony only offers that to partners, so the account is linked with an About Me code */}
          <li className={rowClass}>
            <span className="flex size-8 shrink-0 items-center justify-center">
              <PlayStationLogo className="size-5 text-[#0070D1]" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-sm font-medium">PlayStation</span>
              {syncData?.me?.playStationOnlineId && <span className="text-sm text-fg-2 break-all">{syncData.me.playStationOnlineId}</span>}
              {syncData?.me?.playStationOnlineId && syncData.me.playStationSyncedAt && (
                <span className="text-[13px] tabular-nums text-fg-3">Last synced {formatTimeAgo(syncData.me.playStationSyncedAt)}</span>
              )}
            </div>
            {syncData?.me?.playStationOnlineId ? (
              <>
                <Button href="/sync/playstation" variant="secondary" size="sm">
                  Sync
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={unlinking}
                  onClick={async () => {
                    setProviderError(undefined);
                    try {
                      const result = (await unlinkPlayStation()).data?.unlinkPlayStation;
                      if (result?.success) toast.success("Unlinked.");
                      else setProviderError(getMutationMessage(result?.error));
                    } catch (err) {
                      setProviderError(getMutationMessage(err as Error));
                    }
                  }}
                >
                  Unlink
                </Button>
              </>
            ) : (
              <Button href="/sync/playstation" variant="secondary" size="sm">
                Link
              </Button>
            )}
          </li>
          {/* Not a way to sign in either: RetroAchievements has no sign-in for other sites, so the account is linked with a Motto code */}
          <li className={rowClass}>
            <span className="flex size-8 shrink-0 items-center justify-center">
              <RetroAchievementsLogo className="size-5 text-[#1065DF]" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-sm font-medium">RetroAchievements</span>
              {syncData?.me?.retroAchievementsUsername && <span className="text-sm text-fg-2 break-all">{syncData.me.retroAchievementsUsername}</span>}
              {syncData?.me?.retroAchievementsUsername && syncData.me.retroAchievementsSyncedAt && (
                <span className="text-[13px] tabular-nums text-fg-3">Last synced {formatTimeAgo(syncData.me.retroAchievementsSyncedAt)}</span>
              )}
            </div>
            {syncData?.me?.retroAchievementsUsername ? (
              <>
                <Button href="/sync/retroachievements" variant="secondary" size="sm">
                  Sync
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={unlinkingRa}
                  onClick={async () => {
                    setProviderError(undefined);
                    try {
                      const result = (await unlinkRetroAchievements()).data?.unlinkRetroAchievements;
                      if (result?.success) toast.success("Unlinked.");
                      else setProviderError(getMutationMessage(result?.error));
                    } catch (err) {
                      setProviderError(getMutationMessage(err as Error));
                    }
                  }}
                >
                  Unlink
                </Button>
              </>
            ) : (
              <Button href="/sync/retroachievements" variant="secondary" size="sm">
                Link
              </Button>
            )}
          </li>
        </ul>
        {providerError && <FormAlert message={providerError} className="mt-3" />}
      </section>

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
        <ul className={listClass}>
          {blockedData?.myBlockedUsers.map((person) => (
            <li key={person.id} className={rowClass}>
              <UserAvatar userId={person.id} name={person.name} avatarUrl={person.avatarUrl} className="size-8" />
              <Link href={userHref(person.id)} className="min-w-0 flex-1 truncate text-sm font-medium hover:underline">
                {getDisplayName(person.name, person.id)}
              </Link>
              <Button
                variant="secondary"
                size="sm"
                loading={unblockingId === person.id}
                onClick={() => handleUnblock(person.id)}
              >
                Unblock
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="delete-heading" className="mt-10">
        <SectionHeading id="delete-heading" title="Delete account" />
        <div className={rowClass}>
          <p className="min-w-0 flex-1 text-sm text-fg-2">
            Deletes everything you’ve tracked: library, collection,
            trophies, play journal, buylist, sell list, profile and picture, the people you blocked,
            and any achievement sets you made. Products you added stay in the catalog without
            your name, and their box photos are deleted. Reports you’ve filed stay, without
            your name. Your sign-in is deleted too, unless you also use Shiny Radar. Then it
            stays so you can keep using it.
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
        description="This deletes your Trophy Rooms data for good, and you’ll be signed out. If you also use Shiny Radar, your sign-in stays so you can keep using it."
        confirmLabel="Delete account"
        loading={deleting}
        onOpenChange={(open) => !deleting && setConfirmingDelete(open)}
        onConfirm={handleDeleteAccount}
      />
    </PageShell>
  );
}

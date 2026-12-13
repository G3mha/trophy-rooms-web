"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@apollo/client";
import { Gamepad2 } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button, CatalogHero, FormAlert, PageShell, PageSkeleton } from "@/components";
import { SteamLogo, XboxLogo } from "@/components/auth";
import { GET_MY_SYNC_TIMES, UNLINK_PLAYSTATION } from "@/graphql";
import { getMutationMessage } from "@/lib/mutation-utils";
import { formatTimeAgo } from "@/lib/format";

// One row per platform the user can bring games and achievements in from
const PLATFORMS = [
  { provider: "custom:steam", label: "Steam", Logo: SteamLogo, href: "/sync/steam", syncedAt: "steamSyncedAt" },
  { provider: "custom:xbox", label: "Xbox", Logo: XboxLogo, href: "/sync/xbox", syncedAt: "xboxSyncedAt" },
] as const;

export default function SyncPage() {
  const { isLoaded, isSignedIn } = useAuth();
  // Fetched from the server (not the session) so a platform connected a moment ago shows
  const [user, setUser] = useState<User | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  // Without it the rows just leave the date out
  const { data, loading } = useQuery<{
    me: {
      id: string;
      steamSyncedAt: string | null;
      xboxSyncedAt: string | null;
      playStationSyncedAt: string | null;
      playStationOnlineId: string | null;
    } | null;
  }>(GET_MY_SYNC_TIMES, {
    skip: !isSignedIn,
  });
  const [unlink, { loading: unlinking }] = useMutation<{ unlinkPlayStation: { success: boolean; error: { code: string; message: string; field: string | null } | null } }>(
    UNLINK_PLAYSTATION,
    { refetchQueries: [GET_MY_SYNC_TIMES] }
  );

  useEffect(() => {
    if (!isSignedIn) return;
    getSupabaseBrowserClient()
      .auth.getUser()
      .then(({ data }) => setUser(data.user));
    // Supabase sends link failures (e.g. that Steam account belongs to another user) back here as query params
    const linkError = new URLSearchParams(window.location.search).get("error_description");
    if (linkError) setError(linkError);
  }, [isSignedIn]);

  if (!isLoaded || (isSignedIn && (!user || (loading && !data)))) {
    return (
      <PageShell width="reading" className="py-10">
        <PageSkeleton variant="rows" label="Loading sync" count={1} />
      </PageShell>
    );
  }
  if (!isSignedIn || !user) return <RedirectToSignIn />;

  const connect = async (provider: string) => {
    setConnecting(provider);
    setError(undefined);
    const { error } = await getSupabaseBrowserClient().auth.linkIdentity({
      // supabase-js types don't list custom providers
      provider: provider as "google",
      options: { redirectTo: `${window.location.origin}/sync` },
    });
    // On success the browser is already leaving for the provider
    if (error) {
      setError(error.message);
      setConnecting(null);
    }
  };

  return (
    <PageShell width="reading" className="py-10">
      <CatalogHero title="Sync" />
      <ul className="divide-y divide-line pt-4">
        {PLATFORMS.map(({ provider, label, Logo, href, syncedAt }) => {
          const identity = user.identities?.find((i) => i.provider === provider);
          const lastSync = data?.me?.[syncedAt];
          const name = (identity?.identity_data?.preferred_username ?? identity?.identity_data?.name) as
            | string
            | undefined;
          return (
            <li key={provider} className="flex items-center gap-4 py-4">
              <span className="flex size-8 shrink-0 items-center justify-center">
                <Logo className="size-5" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-sm font-medium">{label}</span>
                <span className="truncate text-sm text-fg-2">
                  {identity ? (name ? `Connected as ${name}` : "Connected") : "Not connected"}
                </span>
                {identity && lastSync && (
                  <span className="text-[13px] tabular-nums text-fg-3">Last synced {formatTimeAgo(lastSync)}</span>
                )}
              </div>
              {identity ? (
                <Button href={href} variant="secondary" size="sm">
                  Sync
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  loading={connecting === provider}
                  onClick={() => connect(provider)}
                >
                  Connect
                </Button>
              )}
            </li>
          );
        })}
        <li className="flex items-center gap-4 py-4">
          <span className="flex size-8 shrink-0 items-center justify-center">
            <Gamepad2 className="size-5" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-sm font-medium">PlayStation</span>
            <span className="truncate text-sm text-fg-2">
              {data?.me?.playStationOnlineId ? `Linked as ${data.me.playStationOnlineId}` : "Not linked"}
            </span>
            {data?.me?.playStationOnlineId && data.me.playStationSyncedAt && (
              <span className="text-[13px] tabular-nums text-fg-3">Last synced {formatTimeAgo(data.me.playStationSyncedAt)}</span>
            )}
          </div>
          {data?.me?.playStationOnlineId ? (
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                loading={unlinking}
                onClick={async () => {
                  setError(undefined);
                  try {
                    const result = (await unlink()).data?.unlinkPlayStation;
                    if (!result?.success) setError(getMutationMessage(result?.error));
                  } catch (err) {
                    setError(getMutationMessage(err as Error));
                  }
                }}
              >
                Unlink
              </Button>
              <Button href="/sync/playstation" variant="secondary" size="sm">
                Sync
              </Button>
            </div>
          ) : (
            <Button href="/sync/playstation" variant="secondary" size="sm">
              Link
            </Button>
          )}
        </li>
      </ul>
      {error && <FormAlert message={error} className="mt-3" />}
    </PageShell>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Gamepad2, Link2 } from "lucide-react";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { GET_XBOX_SYNC_PREVIEW, SYNC_XBOX_GAMES } from "@/graphql";
import { Button, EmptyState, FormAlert, PageShell, PageSkeleton } from "@/components";
import { ConsoleSync } from "@/components/sync/ConsoleSync";

// What the API's Xbox sign-in sends back in ?error=
const SIGN_IN_ERRORS: Record<string, string> = {
  no_xbox_profile: "Your Microsoft account has no Xbox profile.",
  child_account: "Xbox needs a parent’s permission for this account.",
  cancelled: "Xbox sign-in was cancelled.",
};

// Sync gets a fresh Xbox token from the API's bridge, which comes back here
function connectUrl() {
  const api = new URL(process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:4000/graphql");
  return `${api.origin}/auth/xbox/connect?return=web`;
}

export default function XboxSyncPage() {
  const { isSignedIn, isLoaded } = useAuth();
  const [gamertag, setGamertag] = useState<string | null>(null);
  const [signInError, setSignInError] = useState<string>();

  useEffect(() => {
    if (!isSignedIn) return;
    const code = new URLSearchParams(window.location.search).get("error");
    if (code) setSignInError(SIGN_IN_ERRORS[code] ?? "Couldn’t sign in with Xbox. Try again.");
    getSupabaseBrowserClient()
      .auth.getUser()
      .then(({ data }) => {
        const identity = data.user?.identities?.find((i) => i.provider === "custom:xbox");
        const name = identity?.identity_data?.preferred_username ?? identity?.identity_data?.name;
        setGamertag(typeof name === "string" ? name : null);
      });
  }, [isSignedIn]);

  if (!isLoaded) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="rows" label="Loading your Xbox games" />
      </PageShell>
    );
  }
  if (!isSignedIn) return <RedirectToSignIn />;

  return (
    <ConsoleSync
      title="Xbox sync"
      platform="Xbox"
      previewQuery={GET_XBOX_SYNC_PREVIEW}
      previewField="xboxSyncPreview"
      syncMutation={SYNC_XBOX_GAMES}
      syncField="syncXboxGames"
      noun={["achievement", "achievements"]}
      unmatchedNote="They aren’t in our catalog yet, or they’re Xbox 360 games, which sync can’t bring in yet."
      notice={signInError && <FormAlert message={signInError} className="mt-4" />}
      notReady={(status, refetch) => {
        if (status === "NOT_CONNECTED") {
          return (
            <EmptyState
              icon={<Link2 size={48} />}
              title="Connect Xbox first"
              description="Connect your Xbox account in Connected accounts on your Account page, then come back here to bring in your games."
              action={<Button href="/account#connected-accounts">Open account</Button>}
            />
          );
        }
        if (status === "NEEDS_AUTHORIZATION") {
          return (
            <EmptyState
              icon={<Gamepad2 size={48} />}
              title={gamertag ? `Sign in with Xbox as ${gamertag}` : "Sign in with Xbox"}
              description="Xbox lets us read your games and achievements for an hour after you sign in."
              action={<Button href={connectUrl()}>Sign in with Xbox</Button>}
            />
          );
        }
        return (
          <EmptyState
            icon={<Gamepad2 size={48} />}
            title="Xbox didn’t share any games"
            description="Play a game on Xbox, or check that your Xbox privacy settings let others see your game history. Then try again."
            action={
              <Button onClick={refetch} variant="secondary">
                Try again
              </Button>
            }
          />
        );
      }}
    />
  );
}

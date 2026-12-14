"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client";
import { Gamepad2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import {
  GET_MY_SYNC_TIMES,
  GET_RETROACHIEVEMENTS_SYNC_PREVIEW,
  START_RETROACHIEVEMENTS_LINK,
  SYNC_RETROACHIEVEMENTS_GAMES,
  VERIFY_RETROACHIEVEMENTS_LINK,
} from "@/graphql";
import { Button, CatalogHero, EmptyState, FormAlert, PageShell, PageSkeleton } from "@/components";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { ConsoleSync } from "@/components/sync/ConsoleSync";
import { getMutationMessage } from "@/lib/mutation-utils";

type MutationError = { code: string; message: string; field: string | null } | null;

// Where people edit their Motto
const RA_SETTINGS = "https://retroachievements.org/settings";

function SettingsLink() {
  return (
    <a
      href={RA_SETTINGS}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded-sm text-fg underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
    >
      RetroAchievements settings
    </a>
  );
}

/** Linking: the username, then a code for the Motto, then a check that it's there. */
function LinkRetroAchievements({ onLinked }: { onLinked: () => void }) {
  const [username, setUsername] = useState("");
  const [pending, setPending] = useState<{ code: string; username: string } | null>(null);
  const [error, setError] = useState<string>();
  const [start, { loading: starting }] = useMutation<{
    startRetroAchievementsLink: { success: boolean; code: string | null; username: string | null; error: MutationError };
  }>(START_RETROACHIEVEMENTS_LINK);
  const [verify, { loading: checking }] = useMutation<{ verifyRetroAchievementsLink: { success: boolean; error: MutationError } }>(
    VERIFY_RETROACHIEVEMENTS_LINK
  );

  async function getCode(event: React.FormEvent) {
    event.preventDefault();
    setError(undefined);
    try {
      const result = (await start({ variables: { username } })).data?.startRetroAchievementsLink;
      if (result?.success && result.code && result.username) setPending({ code: result.code, username: result.username });
      else setError(getMutationMessage(result?.error));
    } catch (err) {
      setError(getMutationMessage(err as Error));
    }
  }

  async function check() {
    setError(undefined);
    try {
      const result = (await verify()).data?.verifyRetroAchievementsLink;
      if (result?.success) {
        toast.success("RetroAchievements linked. You can take the code out of your Motto now.");
        onLinked();
      } else {
        setError(getMutationMessage(result?.error));
        // An expired code or too many checks means starting over
        if (/Start linking again/.test(result?.error?.message ?? "")) setPending(null);
      }
    } catch (err) {
      setError(getMutationMessage(err as Error));
    }
  }

  return (
    <PageShell width="reading" className="py-10">
      <CatalogHero title="Link RetroAchievements" />
      {pending ? (
        <section className="mt-8 flex flex-col gap-4">
          <p className="text-sm text-fg-2">
            Put this code anywhere in {pending.username}’s Motto, save it, then check. The Motto is in your <SettingsLink />. The code
            works for 30 minutes.
          </p>
          <p className="font-display text-3xl tabular-nums tracking-[0.08em] text-fg" aria-label={`Code ${pending.code.split("").join(" ")}`}>
            {pending.code}
          </p>
          {error && <FormAlert message={error} />}
          <div className="flex flex-wrap gap-3">
            <Button onClick={check} loading={checking}>
              Check Motto
            </Button>
            <Button variant="secondary" onClick={() => setPending(null)} disabled={checking}>
              Use another username
            </Button>
          </div>
        </section>
      ) : (
        <form onSubmit={getCode} className="mt-8 flex flex-col gap-4">
          <p className="text-sm text-fg-2">
            We read your RetroAchievements progress with our own key, so you never give us a password or your API key. To show the
            account is yours, you’ll put a short code in your profile’s Motto.
          </p>
          <FormField label="RetroAchievements username" htmlFor="ra-username">
            <Input
              id="ra-username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
              required
              disabled={starting}
            />
          </FormField>
          {error && <FormAlert message={error} />}
          <div>
            <Button type="submit" loading={starting} disabled={!username.trim()}>
              Get a code
            </Button>
          </div>
        </form>
      )}
    </PageShell>
  );
}

export default function RetroAchievementsSyncPage() {
  const { isSignedIn, isLoaded } = useAuth();
  const { data, loading, refetch } = useQuery<{ me: { id: string; retroAchievementsUsername: string | null } | null }>(GET_MY_SYNC_TIMES, {
    skip: !isSignedIn,
    fetchPolicy: "network-only",
  });

  if (!isLoaded || (isSignedIn && loading && !data)) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="rows" label="Loading your RetroAchievements games" />
      </PageShell>
    );
  }
  if (!isSignedIn) return <RedirectToSignIn />;
  if (!data?.me?.retroAchievementsUsername) return <LinkRetroAchievements onLinked={() => refetch()} />;

  return (
    <ConsoleSync
      title="RetroAchievements sync"
      platform="RetroAchievements"
      previewQuery={GET_RETROACHIEVEMENTS_SYNC_PREVIEW}
      previewField="retroAchievementsSyncPreview"
      syncMutation={SYNC_RETROACHIEVEMENTS_GAMES}
      syncField="syncRetroAchievementsGames"
      noun={["achievement", "achievements"]}
      unmatchedNote="They aren’t in our catalog yet, RetroAchievements names them differently from us, or they’re hacks, subsets or on consoles we don’t have."
      notReady={(status, retry) => {
        if (status === "NOT_LINKED") return <LinkRetroAchievements onLinked={() => refetch()} />;
        const retryButton = (
          <Button onClick={retry} variant="secondary">
            Try again
          </Button>
        );
        if (status === "UNAVAILABLE") {
          return (
            <EmptyState
              icon={<Gamepad2 size={48} />}
              title="RetroAchievements sync isn’t available right now"
              description="Try again in a few minutes."
              action={retryButton}
            />
          );
        }
        return (
          <EmptyState
            icon={<Gamepad2 size={48} />}
            title="RetroAchievements didn’t share any games"
            description="Sync brings in games you’ve started that have a RetroAchievements set."
            action={retryButton}
          />
        );
      }}
    />
  );
}

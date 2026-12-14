"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client";
import { Gamepad2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import { GET_MY_SYNC_TIMES, GET_RETROACHIEVEMENTS_SYNC_PREVIEW, LINK_RETROACHIEVEMENTS, SYNC_RETROACHIEVEMENTS_GAMES } from "@/graphql";
import { Button, CatalogHero, EmptyState, FormAlert, PageShell, PageSkeleton } from "@/components";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { ConsoleSync } from "@/components/sync/ConsoleSync";
import { getMutationMessage } from "@/lib/mutation-utils";

type MutationError = { code: string; message: string; field: string | null } | null;

// Where people find their web API key (under Keys)
const RA_SETTINGS = "https://retroachievements.org/settings";

/** Linking: the username and the person's own web API key, checked with RetroAchievements in one step. */
function LinkRetroAchievements({ onLinked, notice }: { onLinked: () => void; notice?: string }) {
  const [username, setUsername] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState<MutationError>(null);
  const [link, { loading }] = useMutation<{ linkRetroAchievements: { success: boolean; username: string | null; error: MutationError } }>(
    LINK_RETROACHIEVEMENTS
  );

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      const result = (await link({ variables: { username, apiKey } })).data?.linkRetroAchievements;
      if (result?.success) {
        toast.success(`Linked ${result.username ?? "RetroAchievements"}.`);
        onLinked();
      } else {
        setError(result?.error ?? { code: "", message: getMutationMessage(result?.error), field: null });
      }
    } catch (err) {
      setError({ code: "", message: getMutationMessage(err as Error), field: null });
    }
  }

  const fieldError = (field: string) => (error?.field === field ? error.message : undefined);

  return (
    <PageShell width="reading" className="py-10">
      <CatalogHero title="Link RetroAchievements" />
      <form onSubmit={submit} className="mt-8 flex flex-col gap-5">
        <p className="text-sm text-fg-2">
          We read your progress with your own web API key, as RetroAchievements asks of other sites. The key only reads what’s
          already public on your profile, and we keep it encrypted.
        </p>
        {notice && <FormAlert message={notice} />}
        <FormField label="RetroAchievements username" htmlFor="ra-username" error={fieldError("username")}>
          <Input
            id="ra-username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            required
            disabled={loading}
          />
        </FormField>
        <FormField label="Web API key" htmlFor="ra-api-key" error={fieldError("apiKey")}>
          <Input
            id="ra-api-key"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            required
            disabled={loading}
            className="font-mono"
          />
        </FormField>
        <p className="-mt-2 text-[13px] text-fg-3">
          It’s under Keys in your{" "}
          <a
            href={RA_SETTINGS}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm text-fg-2 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            RetroAchievements settings
          </a>
          . Copy the whole key.
        </p>
        {error && !error.field && <FormAlert message={error.message} />}
        <div>
          <Button type="submit" loading={loading} disabled={!username.trim() || !apiKey.trim()}>
            Link RetroAchievements
          </Button>
        </div>
      </form>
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
        if (status === "KEY_REFUSED") {
          return (
            <LinkRetroAchievements
              onLinked={() => refetch()}
              notice="RetroAchievements didn’t accept your saved API key. It may have been reset. Link again with your current key."
            />
          );
        }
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

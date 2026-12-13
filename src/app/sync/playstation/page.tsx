"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client";
import Link from "next/link";
import { Gamepad2, Lock } from "lucide-react";
import { toast } from "sonner";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import {
  GET_MY_SYNC_TIMES,
  GET_PLAYSTATION_SYNC_PREVIEW,
  START_PLAYSTATION_LINK,
  SYNC_PLAYSTATION_GAMES,
  VERIFY_PLAYSTATION_LINK,
} from "@/graphql";
import { Button, CatalogHero, EmptyState, FormAlert, PageShell, PageSkeleton } from "@/components";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { ConsoleSync } from "@/components/sync/ConsoleSync";
import { getMutationMessage } from "@/lib/mutation-utils";

type MutationError = { code: string; message: string; field: string | null } | null;

const GUIDE = "/help/link-playstation";

function LearnMore() {
  return (
    <Link
      href={GUIDE}
      className="rounded-sm text-fg underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
    >
      Learn more
    </Link>
  );
}

/** Linking: the Online ID, then a code for About Me, then a check that it's there. */
function LinkPlayStation({ onLinked }: { onLinked: () => void }) {
  const [onlineId, setOnlineId] = useState("");
  const [pending, setPending] = useState<{ code: string; onlineId: string } | null>(null);
  const [error, setError] = useState<string>();
  const [start, { loading: starting }] = useMutation<{
    startPlayStationLink: { success: boolean; code: string | null; onlineId: string | null; error: MutationError };
  }>(START_PLAYSTATION_LINK);
  const [verify, { loading: checking }] = useMutation<{ verifyPlayStationLink: { success: boolean; error: MutationError } }>(
    VERIFY_PLAYSTATION_LINK
  );

  async function getCode(event: React.FormEvent) {
    event.preventDefault();
    setError(undefined);
    try {
      const result = (await start({ variables: { onlineId } })).data?.startPlayStationLink;
      if (result?.success && result.code && result.onlineId) setPending({ code: result.code, onlineId: result.onlineId });
      else setError(getMutationMessage(result?.error));
    } catch (err) {
      setError(getMutationMessage(err as Error));
    }
  }

  async function check() {
    setError(undefined);
    try {
      const result = (await verify()).data?.verifyPlayStationLink;
      if (result?.success) {
        toast.success("PlayStation linked. You can take the code out of About Me now.");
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
      <CatalogHero title="Link PlayStation" />
      {pending ? (
        <section className="mt-8 flex flex-col gap-4">
          <p className="text-sm text-fg-2">
            Put this code anywhere in {pending.onlineId}’s About Me, save it, then check. On PS5, it’s in Profile, then Edit
            profile. You can also use the PlayStation App. The code works for 30 minutes. <LearnMore />
          </p>
          <p className="font-display text-3xl tabular-nums tracking-[0.08em] text-fg" aria-label={`Code ${pending.code.split("").join(" ")}`}>
            {pending.code}
          </p>
          {error && <FormAlert message={error} />}
          <div className="flex flex-wrap gap-3">
            <Button onClick={check} loading={checking}>
              Check About Me
            </Button>
            <Button variant="secondary" onClick={() => setPending(null)} disabled={checking}>
              Use another Online ID
            </Button>
          </div>
        </section>
      ) : (
        <form onSubmit={getCode} className="mt-8 flex flex-col gap-4">
          <p className="text-sm text-fg-2">
            We read your trophies with our own PlayStation account, so you never give us a password. To show the account is yours,
            you’ll put a short code in your profile’s About Me. <LearnMore />
          </p>
          <FormField label="PlayStation Online ID" htmlFor="psn-online-id">
            <Input
              id="psn-online-id"
              value={onlineId}
              onChange={(e) => setOnlineId(e.target.value)}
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
            <Button type="submit" loading={starting} disabled={!onlineId.trim()}>
              Get a code
            </Button>
          </div>
        </form>
      )}
    </PageShell>
  );
}

export default function PlayStationSyncPage() {
  const { isSignedIn, isLoaded } = useAuth();
  const { data, loading, refetch } = useQuery<{ me: { id: string; playStationOnlineId: string | null } | null }>(GET_MY_SYNC_TIMES, {
    skip: !isSignedIn,
    fetchPolicy: "network-only",
  });

  if (!isLoaded || (isSignedIn && loading && !data)) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="rows" label="Loading your PlayStation games" />
      </PageShell>
    );
  }
  if (!isSignedIn) return <RedirectToSignIn />;
  if (!data?.me?.playStationOnlineId) return <LinkPlayStation onLinked={() => refetch()} />;

  return (
    <ConsoleSync
      title="PlayStation sync"
      platform="PlayStation"
      previewQuery={GET_PLAYSTATION_SYNC_PREVIEW}
      previewField="playStationSyncPreview"
      syncMutation={SYNC_PLAYSTATION_GAMES}
      syncField="syncPlayStationGames"
      noun={["PlayStation trophy", "PlayStation trophies"]}
      unmatchedNote="They aren’t in our catalog yet, or PlayStation names them differently from us."
      notReady={(status, retry) => {
        if (status === "NOT_LINKED") return <LinkPlayStation onLinked={() => refetch()} />;
        const retryButton = (
          <Button onClick={retry} variant="secondary">
            Try again
          </Button>
        );
        if (status === "PRIVATE") {
          return (
            <EmptyState
              icon={<Lock size={48} />}
              title="Your trophies are private"
              description="In your PlayStation privacy settings, let anyone see your trophies. Then try again."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  {retryButton}
                  <Button href={GUIDE} variant="ghost">
                    Learn more
                  </Button>
                </div>
              }
            />
          );
        }
        if (status === "UNAVAILABLE") {
          return (
            <EmptyState
              icon={<Gamepad2 size={48} />}
              title="PlayStation sync isn’t available right now"
              description="Try again in a few minutes."
              action={retryButton}
            />
          );
        }
        return (
          <EmptyState
            icon={<Gamepad2 size={48} />}
            title="PlayStation didn’t share any games"
            description="Sync brings in PS5, PS4, PS3 and PS Vita games with trophies."
            action={retryButton}
          />
        );
      }}
    />
  );
}

"use client";

import { useState } from "react";
import { useApolloClient, useMutation, useQuery, type DocumentNode } from "@apollo/client";
import { toast } from "sonner";
import { PageShell, PageSkeleton, ErrorState, Button, CatalogHero, SectionHeading } from "@/components";
import { AppImage } from "@/components/AppImage";
import { Checkbox } from "@/components/ui/checkbox";
import { getMutationMessage } from "@/lib/mutation-utils";
import { formatTimeAgo } from "@/lib/format";

// Xbox and PlayStation sync share this flow: preview, pick, sync in batches,
// summary. Steam has its own page, since it shows playtime and owns copies.

export interface ConsoleGame {
  id: string;
  name: string;
  lastPlayedAt: string | null;
  earned: number;
  total: number;
  synced: boolean;
  playedSinceSync: boolean;
  release: { id: string; coverUrl: string | null; edition: { game: { id: string; coverUrl: string | null } } };
}

interface Preview {
  status: string;
  games: ConsoleGame[];
  unmatched: { id: string; name: string }[];
}

interface GameResult {
  id: string;
  runId: string | null;
  ticked: number;
  trophyEarned: boolean;
  error: string | null;
}

interface SyncResult {
  success: boolean;
  error: { code: string; message: string; field: string | null } | null;
  games: GameResult[];
}

// One title per call (the API takes up to 10), so the counter moves after every game, about every 2 seconds
const BATCH = 1;

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

function GameRow({ game, noun, note, children }: { game: ConsoleGame; noun: [string, string]; note?: string; children?: React.ReactNode }) {
  const progress = `${game.earned.toLocaleString()} of ${plural(game.total, ...noun)}`;
  const line = note ?? (game.lastPlayedAt ? `${progress}, last played ${formatTimeAgo(game.lastPlayedAt)}` : progress);
  return (
    <>
      {children}
      <div className="w-9 flex-none overflow-hidden rounded-sm bg-surface ring-1 ring-white/[0.06]">
        <AppImage
          src={game.release.coverUrl ?? game.release.edition.game.coverUrl}
          alt=""
          className="aspect-[3/4] w-full object-cover"
          fallback={<div aria-hidden className="aspect-[3/4] w-full" />}
        />
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-fg">{game.name}</p>
        <p className="truncate text-[13px] tabular-nums text-fg-3">{line}</p>
      </div>
    </>
  );
}

interface ConsoleSyncProps {
  /** "Xbox sync" */
  title: string;
  /** "Xbox": used in loading and error copy */
  platform: string;
  previewQuery: DocumentNode;
  previewField: string;
  syncMutation: DocumentNode;
  syncField: string;
  /** Singular and plural for what gets ticked: achievements, PlayStation trophies */
  noun: [string, string];
  unmatchedNote: string;
  /** What to show for a status other than READY, or null for READY */
  notReady: (status: string, refetch: () => void) => React.ReactNode;
  /** Above the list, e.g. an error from signing in */
  notice?: React.ReactNode;
}

export function ConsoleSync({ title, platform, previewQuery, previewField, syncMutation, syncField, noun, unmatchedNote, notReady, notice }: ConsoleSyncProps) {
  const client = useApolloClient();
  const { data, loading, error, refetch } = useQuery<Record<string, Preview>>(previewQuery, {
    // The platform may have new games or unlocks since the last visit
    fetchPolicy: "network-only",
    notifyOnNetworkStatusChange: true,
  });
  const [syncGames] = useMutation<Record<string, SyncResult>>(syncMutation);
  // Null until the player changes a pick: until then, every new game is picked
  const [picks, setPicks] = useState<Set<string> | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [results, setResults] = useState<GameResult[] | null>(null);
  const [names, setNames] = useState<Map<string, string>>(new Map());

  const preview = data?.[previewField];
  const fresh = preview?.games.filter((game) => !game.synced) ?? [];
  const synced = preview?.games.filter((game) => game.synced) ?? [];
  const picked = picks ?? new Set(fresh.map((game) => game.id));
  const toSync = [...fresh.filter((game) => picked.has(game.id)), ...synced.filter((game) => game.playedSinceSync)];
  const syncing = progress !== null;

  function toggle(id: string, on: boolean) {
    const next = new Set(picked);
    if (on) next.add(id);
    else next.delete(id);
    setPicks(next);
  }

  async function sync() {
    const ids = toSync.map((game) => game.id);
    const done: GameResult[] = [];
    setNames(new Map(toSync.map((game) => [game.id, game.name])));
    setProgress({ done: 0, total: ids.length });
    for (let i = 0; i < ids.length; i += BATCH) {
      const batch = ids.slice(i, i + BATCH);
      let result: SyncResult | undefined;
      try {
        result = (await syncGames({ variables: { ids: batch } })).data?.[syncField];
      } catch (err) {
        toast.error(getMutationMessage(err as Error));
        break;
      }
      if (!result?.success) {
        // The preview expired (it lasts 15 minutes), or the platform needs signing in again: load it again
        toast.error(getMutationMessage(result?.error));
        refetch();
        break;
      }
      done.push(...result.games);
      setProgress({ done: i + batch.length, total: ids.length });
    }
    setProgress(null);
    if (done.length > 0) {
      setResults(done);
      setPicks(null);
      // New runs, ticks and trophies touch most cached queries
      await client.resetStore();
    }
  }

  let body: React.ReactNode;
  if (results) {
    const failed = results.filter((result) => result.error);
    const ok = results.length - failed.length;
    const ticked = results.reduce((sum, result) => sum + result.ticked, 0);
    const trophies = results.filter((result) => result.trophyEarned).length;
    body = (
      <section className="mt-10">
        <SectionHeading title={`Synced ${plural(ok, "game")}`} />
        <ul className="mt-1 divide-y divide-line">
          <li className="py-3 text-sm tabular-nums text-fg">{plural(ticked, ...noun)} ticked</li>
          <li className="py-3 text-sm tabular-nums text-fg">{plural(trophies, "trophy", "trophies")} earned</li>
        </ul>
        {failed.length > 0 && (
          <div className="mt-10">
            <SectionHeading title={`Couldn’t sync ${plural(failed.length, "game")}`} />
            <ul className="mt-1 divide-y divide-line">
              {failed.map((result) => (
                <li key={result.id} className="py-3 text-sm">
                  <span className="text-fg">{names.get(result.id) ?? result.id}</span>
                  <span className="text-fg-3">: {result.error}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <Button href="/library">Go to library</Button>
          <Button variant="secondary" onClick={() => setResults(null)}>
            Sync more games
          </Button>
        </div>
      </section>
    );
  } else if (loading && !data) {
    body = <PageSkeleton variant="rows" label={`Loading your ${platform} games`} header={false} />;
  } else if (error || !preview) {
    body = (
      <ErrorState
        title={`Couldn’t load your ${platform} games`}
        description={error?.message}
        action={
          <Button onClick={() => refetch()} variant="secondary">
            Try again
          </Button>
        }
      />
    );
  } else if (preview.status !== "READY") {
    body = notReady(preview.status, () => refetch());
  } else {
    body = (
      <>
        {fresh.length > 0 && (
          <section className="mt-10">
            <SectionHeading title="New games" count={plural(fresh.length, "game")} />
            <ul className="mt-1 divide-y divide-line">
              {fresh.map((game) => (
                <li key={game.id}>
                  <label className="flex cursor-pointer items-center gap-3 py-3">
                    <GameRow game={game} noun={noun}>
                      <Checkbox checked={picked.has(game.id)} disabled={syncing} onCheckedChange={(on) => toggle(game.id, on)} />
                    </GameRow>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        )}
        {synced.length > 0 && (
          <section className="mt-10">
            <SectionHeading title="Already synced" count={plural(synced.length, "game")} />
            <ul className="mt-1 divide-y divide-line">
              {synced.map((game) => (
                <li key={game.id} className="flex items-center gap-3 py-3">
                  <GameRow game={game} noun={noun} note={game.playedSinceSync ? "Played since your last sync, so it syncs again" : undefined} />
                </li>
              ))}
            </ul>
          </section>
        )}
        {preview.unmatched.length > 0 && (
          <details className="mt-10 border-t border-line pt-4">
            <summary className="cursor-pointer rounded-sm text-sm text-fg-2 transition-colors duration-150 hover:text-fg focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg">
              {plural(preview.unmatched.length, "game")} we couldn’t match
            </summary>
            <p className="mt-3 text-[13px] text-fg-3">{unmatchedNote}</p>
            <ul className="mt-2 divide-y divide-line">
              {preview.unmatched.map((game) => (
                <li key={game.id} className="py-2 text-sm text-fg-2">
                  {game.name}
                </li>
              ))}
            </ul>
          </details>
        )}
      </>
    );
  }

  const ready = !results && preview?.status === "READY";
  return (
    <PageShell className="py-10">
      <CatalogHero
        title={title}
        action={
          ready ? (
            <Button onClick={sync} disabled={toSync.length === 0} loading={syncing}>
              {toSync.length === 0 ? "Sync" : `Sync ${plural(toSync.length, "game")}`}
            </Button>
          ) : undefined
        }
      />
      {notice}
      <p role="status" className="mt-4 text-sm tabular-nums text-fg-2 empty:mt-0">
        {progress ? `Synced ${progress.done} of ${plural(progress.total, "game")}` : ""}
      </p>
      {body}
    </PageShell>
  );
}

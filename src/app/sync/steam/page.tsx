"use client";

import { useState } from "react";
import { useApolloClient, useMutation, useQuery } from "@apollo/client";
import { toast } from "sonner";
import { Gamepad2, Link2 } from "lucide-react";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import { GET_STEAM_SYNC_PREVIEW, SYNC_STEAM_GAMES } from "@/graphql";
import { PageShell, PageSkeleton, EmptyState, ErrorState, Button, CatalogHero, SectionHeading } from "@/components";
import { AppImage } from "@/components/AppImage";
import { Checkbox } from "@/components/ui/checkbox";
import { getMutationMessage } from "@/lib/mutation-utils";
import { formatTimeAgo } from "@/lib/format";

interface SteamGame {
  appId: number;
  name: string;
  playtimeMinutes: number;
  lastPlayedAt: string | null;
  synced: boolean;
  playedSinceSync: boolean;
  release: { id: string; coverUrl: string | null; edition: { game: { id: string; coverUrl: string | null } } };
}

interface Preview {
  status: "READY" | "NOT_CONNECTED" | "NO_GAMES";
  games: SteamGame[];
  unmatched: { appId: number; name: string }[];
}

interface GameResult {
  appId: number;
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

// The API takes at most 10 app ids per call
const BATCH = 10;

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

function played(game: SteamGame) {
  if (game.playtimeMinutes === 0) return "Not played";
  const time =
    game.playtimeMinutes < 60 ? plural(game.playtimeMinutes, "minute") : plural(Math.round(game.playtimeMinutes / 60), "hour");
  return game.lastPlayedAt ? `${time}, last played ${formatTimeAgo(game.lastPlayedAt)}` : time;
}

function GameRow({ game, note, children }: { game: SteamGame; note?: string; children?: React.ReactNode }) {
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
        <p className="truncate text-[13px] tabular-nums text-fg-3">{note ?? played(game)}</p>
      </div>
    </>
  );
}

export default function SteamSyncPage() {
  const { isSignedIn, isLoaded } = useAuth();
  const client = useApolloClient();
  const { data, loading, error, refetch } = useQuery<{ steamSyncPreview: Preview }>(GET_STEAM_SYNC_PREVIEW, {
    skip: !isSignedIn,
    // Steam may have new games or playtime since the last visit
    fetchPolicy: "network-only",
    notifyOnNetworkStatusChange: true,
  });
  const [syncGames] = useMutation<{ syncSteamGames: SyncResult }>(SYNC_STEAM_GAMES);
  // Null until the player changes a pick: until then, the played new games are picked
  const [picks, setPicks] = useState<Set<number> | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [results, setResults] = useState<GameResult[] | null>(null);
  const [names, setNames] = useState<Map<number, string>>(new Map());

  if (!isLoaded) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="rows" label="Loading your Steam games" />
      </PageShell>
    );
  }
  if (!isSignedIn) return <RedirectToSignIn />;

  const preview = data?.steamSyncPreview;
  const fresh = preview?.games.filter((game) => !game.synced) ?? [];
  const synced = preview?.games.filter((game) => game.synced) ?? [];
  const picked = picks ?? new Set(fresh.filter((game) => game.playtimeMinutes > 0).map((game) => game.appId));
  const toSync = [...fresh.filter((game) => picked.has(game.appId)), ...synced.filter((game) => game.playedSinceSync)];
  const syncing = progress !== null;

  function toggle(appId: number, on: boolean) {
    const next = new Set(picked);
    if (on) next.add(appId);
    else next.delete(appId);
    setPicks(next);
  }

  async function sync() {
    const ids = toSync.map((game) => game.appId);
    const done: GameResult[] = [];
    setNames(new Map(toSync.map((game) => [game.appId, game.name])));
    setProgress({ done: 0, total: ids.length });
    for (let i = 0; i < ids.length; i += BATCH) {
      const batch = ids.slice(i, i + BATCH);
      let result: SyncResult | undefined;
      try {
        result = (await syncGames({ variables: { appIds: batch } })).data?.syncSteamGames;
      } catch (err) {
        toast.error(getMutationMessage(err as Error));
        break;
      }
      if (!result?.success) {
        if (result?.error?.field === "appIds") {
          // The preview cache expired (it lasts 15 minutes), so load the games again
          toast.error("Your Steam games were out of date, so we loaded them again. Sync again to continue.");
          refetch();
        } else {
          toast.error(getMutationMessage(result?.error));
        }
        break;
      }
      done.push(...result.games);
      setProgress({ done: i + batch.length, total: ids.length });
    }
    setProgress(null);
    if (done.length > 0) {
      setResults(done);
      setPicks(null);
      // New copies, runs, ticks and trophies touch most cached queries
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
          <li className="py-3 text-sm tabular-nums text-fg">{plural(ticked, "achievement")} ticked</li>
          <li className="py-3 text-sm tabular-nums text-fg">{plural(trophies, "trophy", "trophies")} earned</li>
        </ul>
        {failed.length > 0 && (
          <div className="mt-10">
            <SectionHeading title={`Couldn’t sync ${plural(failed.length, "game")}`} />
            <ul className="mt-1 divide-y divide-line">
              {failed.map((result) => (
                <li key={result.appId} className="py-3 text-sm">
                  <span className="text-fg">{names.get(result.appId) ?? `App ${result.appId}`}</span>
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
    body = <PageSkeleton variant="rows" label="Loading your Steam games" header={false} />;
  } else if (error || !preview) {
    body = (
      <ErrorState
        title="Couldn’t load your Steam games"
        description={error?.message}
        action={
          <Button onClick={() => refetch()} variant="secondary">
            Try again
          </Button>
        }
      />
    );
  } else if (preview.status === "NOT_CONNECTED") {
    body = (
      <EmptyState
        icon={<Link2 size={48} />}
        title="Connect Steam first"
        description="Connect your Steam account in Connected accounts on your Account page, then come back here to bring in your games."
        action={<Button href="/account#connected-accounts">Open account</Button>}
      />
    );
  } else if (preview.status === "NO_GAMES") {
    body = (
      <EmptyState
        icon={<Gamepad2 size={48} />}
        title="Steam didn’t share any games"
        description="In Steam, open your profile’s privacy settings and set Game details to Public. Then try again."
        action={
          <Button onClick={() => refetch()} variant="secondary">
            Try again
          </Button>
        }
      />
    );
  } else {
    body = (
      <>
        {fresh.length > 0 && (
          <section className="mt-10">
            <SectionHeading title="New games" count={plural(fresh.length, "game")} />
            <ul className="mt-1 divide-y divide-line">
              {fresh.map((game) => (
                <li key={game.appId}>
                  <label className="flex cursor-pointer items-center gap-3 py-3">
                    <GameRow game={game}>
                      <Checkbox
                        checked={picked.has(game.appId)}
                        disabled={syncing}
                        onCheckedChange={(on) => toggle(game.appId, on)}
                      />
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
                <li key={game.appId} className="flex items-center gap-3 py-3">
                  <GameRow game={game} note={game.playedSinceSync ? "Played since your last sync, so it syncs again" : undefined} />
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
            <p className="mt-3 text-[13px] text-fg-3">
              They aren’t in our PC catalog yet, or Steam sells them as a bundle of several games.
            </p>
            <ul className="mt-2 divide-y divide-line">
              {preview.unmatched.map((game) => (
                <li key={game.appId} className="py-2 text-sm text-fg-2">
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
        title="Steam sync"
        action={
          ready ? (
            <Button onClick={sync} disabled={toSync.length === 0} loading={syncing}>
              {toSync.length === 0 ? "Sync" : `Sync ${plural(toSync.length, "game")}`}
            </Button>
          ) : undefined
        }
      />
      <p role="status" className="mt-4 text-sm tabular-nums text-fg-2 empty:mt-0">
        {progress ? `Synced ${progress.done} of ${plural(progress.total, "game")}` : ""}
      </p>
      {body}
    </PageShell>
  );
}

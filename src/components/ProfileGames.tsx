import { Gamepad2 } from "lucide-react";
import { gameHref } from "@/lib/links";
import { Button } from "./Button";
import { coverGridClass } from "./CardCover";
import { EmptyState } from "./EmptyState";
import { GameProgressCard } from "./GameProgressCard";
import { SectionHeading } from "./SectionHeading";

interface PlayedRelease {
  id: string;
  coverUrl: string | null;
  platform: { name: string };
  edition: { game: { id: string; slug: string; title: string; coverUrl: string | null } };
}

type Progress = { ticked: number; total: number };

export interface ProfileRun {
  id: string;
  status: string;
  progress: Progress;
  release: PlayedRelease;
}

export interface ProfileTrophy {
  id: string;
  earnedAt: string;
  run: { id: string; progress: Progress } | null;
  release: PlayedRelease;
}

// One entry per game, in the order each game first appears
function byGame<T extends { release: PlayedRelease }>(items: T[]): T[][] {
  const games = new Map<string, T[]>();
  for (const item of items) {
    const id = item.release.edition.game.id;
    games.set(id, [...(games.get(id) ?? []), item]);
  }
  return [...games.values()];
}

function Card({
  release,
  runId,
  progress,
  line,
  trophyEarnedAt,
}: {
  release: PlayedRelease;
  runId?: string;
  progress?: Progress;
  line: string;
  trophyEarnedAt?: string;
}) {
  const game = release.edition.game;
  return (
    <GameProgressCard
      href={gameHref(game.slug, release.id, runId)}
      gameTitle={game.title}
      gameCoverUrl={release.coverUrl ?? game.coverUrl}
      lines={[line]}
      earnedCount={progress?.ticked ?? 0}
      totalCount={progress?.total ?? 0}
      percentComplete={progress?.total ? progress.ticked / progress.total : 0}
      hasTrophy={trophyEarnedAt !== undefined}
      trophyEarnedAt={trophyEarnedAt}
    />
  );
}

// A player's Platinums, then the games they're playing. Lists come newest
// first, so each game's card is its latest Platinum or run.
export function ProfileGames({
  trophies,
  runs,
  isOwnProfile,
}: {
  trophies: ProfileTrophy[];
  runs: ProfileRun[];
  isOwnProfile: boolean;
}) {
  // A card opens the owner's own run; another player's run id means nothing to the viewer
  const platinums = byGame(trophies);
  const platinumGames = new Set(platinums.map(([trophy]) => trophy.release.edition.game.id));
  const playing = byGame(
    runs.filter((run) => run.status === "PLAYING" && !platinumGames.has(run.release.edition.game.id))
  );

  return (
    <>
      {platinums.length > 0 && (
        <section aria-labelledby="profile-platinums">
          {/* No count: the header's Platinums stat already shows it */}
          <SectionHeading id="profile-platinums" title="Platinums" />
          <div className={`${coverGridClass} mt-4`}>
            {platinums.map((group) => {
              const [trophy] = group;
              return (
                <Card
                  key={trophy.id}
                  release={trophy.release}
                  runId={isOwnProfile ? trophy.run?.id : undefined}
                  progress={trophy.run?.progress}
                  line={[...new Set(group.map((t) => t.release.platform.name))].join(" · ")}
                  trophyEarnedAt={trophy.earnedAt}
                />
              );
            })}
          </div>
        </section>
      )}

      <section aria-labelledby="profile-in-progress">
        {/* No count: it would often repeat the header's Games played */}
        <SectionHeading id="profile-in-progress" title="In progress" />

        {playing.length > 0 ? (
          <div className={`${coverGridClass} mt-4`}>
            {playing.map((group) => {
              const [run] = group;
              return (
                <Card
                  key={run.id}
                  release={run.release}
                  runId={isOwnProfile ? run.id : undefined}
                  progress={run.progress}
                  line={[run.release.platform.name, group.length > 1 && `${group.length} runs`].filter(Boolean).join(" · ")}
                />
              );
            })}
          </div>
        ) : platinums.length === 0 ? (
          <EmptyState
            icon={<Gamepad2 size={48} />}
            title="Nothing in progress"
            description={
              isOwnProfile
                ? "Start playing a game and it shows up here."
                : "This player isn’t playing anything right now."
            }
            action={isOwnProfile ? <Button href="/games">Browse games</Button> : undefined}
          />
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
            <p className="text-sm text-fg-3">Nothing in progress right now.</p>
            {isOwnProfile && (
              <Button href="/games" variant="secondary" size="sm">
                Browse games
              </Button>
            )}
          </div>
        )}
      </section>
    </>
  );
}

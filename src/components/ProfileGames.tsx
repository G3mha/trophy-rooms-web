import { Gamepad2 } from "lucide-react";
import { Button } from "./Button";
import { coverGridClass } from "./CardCover";
import { EmptyState } from "./EmptyState";
import { GameProgressCard } from "./GameProgressCard";

export type GameProgress = {
  gameFamilyId: string;
  gameTitle: string;
  gameCoverUrl: string | null;
  earnedCount: number;
  totalCount: number;
  percentComplete: number;
  hasTrophy: boolean;
  trophyEarnedAt: string | null;
  lastActivityAt: string | null;
};

const headingRowClass = "flex items-baseline justify-between gap-4 border-b border-line pb-4";

function ProgressGrid({ games }: { games: GameProgress[] }) {
  return (
    <div className={`${coverGridClass} mt-6`}>
      {games.map((game) => (
        <GameProgressCard
          key={game.gameFamilyId}
          gameTitle={game.gameTitle}
          gameCoverUrl={game.gameCoverUrl}
          earnedCount={game.earnedCount}
          totalCount={game.totalCount}
          percentComplete={game.percentComplete}
          hasTrophy={game.hasTrophy}
          trophyEarnedAt={game.trophyEarnedAt}
        />
      ))}
    </div>
  );
}

// A player's Platinums, then the games they're still working on.
export function ProfileGames({ progress, isOwnProfile }: { progress: GameProgress[]; isOwnProfile: boolean }) {
  const platinums = progress.filter((g) => g.hasTrophy);
  const inProgress = progress.filter((g) => !g.hasTrophy);

  return (
    <>
      {platinums.length > 0 && (
        <section aria-labelledby="profile-platinums">
          {/* No count: the header's Platinums stat already shows it */}
          <div className={headingRowClass}>
            <h2 id="profile-platinums" className="heading-display text-[24px]">
              Platinums
            </h2>
          </div>
          <ProgressGrid games={platinums} />
        </section>
      )}

      <section aria-labelledby="profile-in-progress">
        <div className={headingRowClass}>
          <h2 id="profile-in-progress" className="heading-display text-[24px]">
            In progress
          </h2>
          <span className="text-sm text-fg-3 tabular-nums">
            {inProgress.length === 1 ? "1 game" : `${inProgress.length} games`}
          </span>
        </div>

        {inProgress.length > 0 ? (
          <ProgressGrid games={inProgress} />
        ) : progress.length === 0 ? (
          <EmptyState
            icon={<Gamepad2 size={48} />}
            title="No trophies yet"
            description={
              isOwnProfile
                ? "Start playing games and marking your trophies to fill your trophy room!"
                : "This user hasn't earned any trophies yet."
            }
            action={isOwnProfile ? <Button href="/games">Browse games</Button> : undefined}
          />
        ) : (
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
            <p className="text-fg-2">Every tracked game has its Platinum.</p>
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

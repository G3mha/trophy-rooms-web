import Link from "next/link";
import { GameCard } from "../GameCard";

export interface PopularGame {
  id: string;
  title: string;
  coverUrl?: string | null;
  achievementCount: number;
  trophyCount: number;
  platform?: { id: string; name: string; slug: string } | null;
}

export function PopularShelf({ games }: { games: PopularGame[] }) {
  if (games.length === 0) return null;
  return (
    <section>
      <div className="flex items-baseline justify-between border-b border-line pb-4">
        <h2 className="heading-display text-[24px]">Popular this week</h2>
        <Link
          href="/games"
          className="rounded-sm text-[13px] text-fg-2 hover:text-fg focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          All games
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-5 pt-5 md:grid-cols-[repeat(auto-fill,minmax(160px,1fr))]">
        {games.map((game) => (
          <GameCard
            key={game.id}
            id={game.id}
            title={game.title}
            coverUrl={game.coverUrl}
            achievementCount={game.achievementCount}
            trophyCount={game.trophyCount}
            platform={game.platform}
          />
        ))}
      </div>
    </section>
  );
}

import { GameCard } from "../GameCard";
import { SectionHeading } from "../SectionHeading";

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
      <SectionHeading title="Popular this week" link={{ href: "/games", label: "All games" }} />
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

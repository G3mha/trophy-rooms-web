import { GameCard, type GameCardProps } from "../GameCard";
import { SectionHeading } from "../SectionHeading";

export type PopularGame = GameCardProps & { id: string };

export function PopularShelf({ games }: { games: PopularGame[] }) {
  if (games.length === 0) return null;
  return (
    <section>
      <SectionHeading title="Popular this week" link={{ href: "/games", label: "All games" }} />
      <div className="grid grid-cols-2 gap-5 pt-5 md:grid-cols-[repeat(auto-fill,minmax(160px,1fr))]">
        {games.map((game) => (
          <GameCard key={game.id} {...game} />
        ))}
      </div>
    </section>
  );
}

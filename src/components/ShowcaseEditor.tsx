"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@apollo/client";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";
import { ShowcaseCardContent, showcaseGridClass } from "./ProfileShowcases";
import { SectionHeading } from "./SectionHeading";
import { GameCombobox } from "./ui/game-combobox";
import { GET_GAME_AUTOCOMPLETE } from "@/graphql/queries";
import { SHOWCASE_MAX_GAMES, type ShowcaseGame } from "@/lib/profile";

// Edit mode's controls fade in on their first render (CSS @starting-style), so
// entering edit mode reads as the profile turning editable, not a new page
export const appearClass = "transition-opacity duration-300 starting:opacity-0 motion-reduce:transition-none";

interface ShowcaseEditorProps {
  id: string;
  title: string;
  games: ShowcaseGame[];
  onChange: (games: ShowcaseGame[]) => void;
  /** Games the list may hold. Undefined means any game, found by search. */
  candidates?: ShowcaseGame[];
  emptyCandidatesText?: string;
  disabled?: boolean;
}

export function ShowcaseEditor({
  id,
  title,
  games,
  onChange,
  candidates,
  emptyCandidatesText,
  disabled = false,
}: ShowcaseEditorProps) {
  const full = games.length >= SHOWCASE_MAX_GAMES;
  const pickedIds = games.map((game) => game.id);

  const add = (game: ShowcaseGame | null | undefined) => {
    if (game && !full && !pickedIds.includes(game.id)) onChange([...games, game]);
  };
  const move = (from: number, to: number) => {
    const next = [...games];
    const [game] = next.splice(from, 1);
    next.splice(to, 0, game!);
    onChange(next);
  };

  return (
    <section aria-labelledby={`${id}-heading`}>
      <SectionHeading id={`${id}-heading`} title={title} count={`${games.length}/${SHOWCASE_MAX_GAMES}`} />

      {games.length > 0 && (
        <ol className={showcaseGridClass}>
          {games.map((game, index) => (
            <li key={game.id} className="relative min-w-0">
              <ShowcaseCardContent game={game} index={index} />
              {/* On the cover's corner, so the grid keeps the profile's layout */}
              <div className={cn("absolute top-1.5 right-1.5 flex rounded-md bg-bg ring-1 ring-line-strong", appearClass)}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Move ${game.title} earlier`}
                  disabled={disabled || index === 0}
                  onClick={() => move(index, index - 1)}
                >
                  <ArrowLeft size={14} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Move ${game.title} later`}
                  disabled={disabled || index === games.length - 1}
                  onClick={() => move(index, index + 1)}
                >
                  <ArrowRight size={14} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Remove ${game.title}`}
                  disabled={disabled}
                  onClick={() => onChange(games.filter((g) => g.id !== game.id))}
                >
                  <X size={14} />
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {!full && (
        <div className={cn(games.length > 0 ? "mt-6" : "mt-4", "max-w-sm", appearClass)}>
          {candidates === undefined ? (
            <CatalogGamePicker pickedIds={pickedIds} onPick={add} disabled={disabled} />
          ) : candidates.length === 0 ? (
            <p className="text-sm text-fg-3">{emptyCandidatesText}</p>
          ) : (
            <GameCombobox
              games={candidates}
              value=""
              onChange={(id) => add(candidates.find((game) => game.id === id))}
              excludeIds={pickedIds}
              disabled={disabled}
              placeholder="Add a game..."
              label="Add a game"
            />
          )}
        </div>
      )}
    </section>
  );
}

/** Any catalog game, searched on the server as the user types */
function CatalogGamePicker({
  pickedIds,
  onPick,
  disabled,
}: {
  pickedIds: string[];
  onPick: (game: ShowcaseGame | undefined) => void;
  disabled: boolean;
}) {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const { data, loading } = useQuery<{ autocompleteGames: ShowcaseGame[] }>(GET_GAME_AUTOCOMPLETE, {
    variables: { query: term, limit: 20 },
    skip: term === "",
  });
  const results = term === "" ? [] : (data?.autocompleteGames ?? []);

  return (
    <GameCombobox
      games={results}
      value=""
      onChange={(id) => onPick(results.find((game) => game.id === id))}
      onSearchChange={setSearch}
      loading={loading || search.trim() !== term}
      excludeIds={pickedIds}
      disabled={disabled}
      placeholder="Add a game..."
      label="Add a game"
    />
  );
}

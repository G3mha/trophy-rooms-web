"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@apollo/client";
import { ArrowDown, ArrowUp, Gamepad2, X } from "lucide-react";
import { AppImage, Button, SectionHeading } from "@/components";
import { GameCombobox } from "@/components/ui/game-combobox";
import { GLOBAL_SEARCH } from "@/graphql/queries";
import { SHOWCASE_MAX_GAMES, type ShowcaseGame } from "@/lib/profile";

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
    <section aria-labelledby={`${id}-heading`} className="mt-10">
      <SectionHeading id={`${id}-heading`} title={title} count={`${games.length}/${SHOWCASE_MAX_GAMES}`} />

      {games.length > 0 && (
        <ol className="divide-y divide-line">
          {games.map((game, index) => (
            <li key={game.id} className="flex items-center gap-3 py-3">
              <span className="w-5 shrink-0 text-sm tabular-nums text-fg-3">{index + 1}</span>
              <span className="flex aspect-[3/4] w-10 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-surface text-fg-3 ring-1 ring-white/[0.06]">
                <AppImage src={game.coverUrl} alt="" className="size-full object-cover" fallback={<Gamepad2 size={18} aria-hidden />} />
              </span>
              <span className="min-w-0 flex-1 truncate">{game.title}</span>
              <div className="flex shrink-0 gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Move ${game.title} up`}
                  disabled={disabled || index === 0}
                  onClick={() => move(index, index - 1)}
                >
                  <ArrowUp size={16} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Move ${game.title} down`}
                  disabled={disabled || index === games.length - 1}
                  onClick={() => move(index, index + 1)}
                >
                  <ArrowDown size={16} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${game.title}`}
                  disabled={disabled}
                  onClick={() => onChange(games.filter((g) => g.id !== game.id))}
                >
                  <X size={16} />
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {full ? null : candidates === undefined ? (
        <div className="mt-4">
          <CatalogGamePicker pickedIds={pickedIds} onPick={add} disabled={disabled} />
        </div>
      ) : candidates.length === 0 ? (
        <p className="mt-4 text-[13px] text-fg-3">{emptyCandidatesText}</p>
      ) : (
        <div className="mt-4">
          <GameCombobox
            games={candidates}
            value=""
            onChange={(id) => add(candidates.find((game) => game.id === id))}
            excludeIds={pickedIds}
            disabled={disabled}
            placeholder="Add a game..."
            label="Add a game"
          />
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

  // The header's public search; its GAME results are game families, in rank order
  const { data, loading } = useQuery<{
    globalSearch: { items: { id: string; type: string; title: string; coverUrl: string | null }[] };
  }>(GLOBAL_SEARCH, { variables: { query: term, limit: 25 }, skip: term === "" });
  const results: ShowcaseGame[] =
    term === ""
      ? []
      : (data?.globalSearch.items ?? [])
          .filter((item) => item.type === "GAME")
          .map(({ id, title, coverUrl }) => ({ id, title, slug: "", coverUrl }));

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

"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@apollo/client";
import { GET_ADMIN_GAME_SEARCH } from "@/graphql/admin_queries";
import { GameCombobox } from "@/components/ui/game-combobox";

export interface PickedGame {
  id: string;
  title: string;
}

interface FoundGame extends PickedGame {
  coverUrl: string | null;
  releases: { platform: { name: string } }[];
}

/** Picks a game by searching its title on the server */
export function AdminGamePicker({
  value,
  onChange,
  label = "Game",
  excludeIds,
}: {
  value?: PickedGame;
  onChange: (game?: PickedGame) => void;
  label?: string;
  excludeIds?: string[];
}) {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  // Kept out of the cache, so a short picker page never replaces a games list
  const { data, loading } = useQuery<{ games: { edges: { node: FoundGame }[] } }>(GET_ADMIN_GAME_SEARCH, {
    variables: { search: term },
    skip: term === "",
    fetchPolicy: "no-cache",
  });
  const found = (term === "" ? [] : (data?.games.edges ?? [])).map(({ node }) => ({
    ...node,
    platform: { name: [...new Set(node.releases.map((r) => r.platform.name))].join(", ") },
  }));
  // The combobox shows the picked game's title only if it's in the list
  const games = value ? [value, ...found.filter((game) => game.id !== value.id)] : found;

  return (
    <GameCombobox
      label={label}
      games={games}
      value={value?.id ?? ""}
      onChange={(id) => {
        const game = games.find((g) => g.id === id);
        onChange(game && { id: game.id, title: game.title });
      }}
      onSearchChange={setSearch}
      loading={loading || search.trim() !== term}
      excludeIds={excludeIds}
    />
  );
}

/** The admin page's query string, with some values changed and the rest kept */
export function useAdminParams() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const href = (changes: Record<string, string | null | undefined>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const query = next.toString();
    return query ? `${pathname}?${query}` : pathname;
  };
  // replace swaps the history entry, for a change the Back button shouldn't undo
  const go = (changes: Record<string, string | null | undefined>, replace = false) =>
    replace ? router.replace(href(changes)) : router.push(href(changes));
  return { params, href, go };
}

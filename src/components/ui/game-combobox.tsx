"use client";

import * as React from "react";
import { useState, useRef, useEffect, useId } from "react";
import { flushSync } from "react-dom";
import { Search, X, ChevronDown } from "lucide-react";
import { AppImage } from "@/components/AppImage";
import { Skeleton } from "@/components/Skeleton";
import { cn } from "@/lib/utils";

interface Game {
  id: string;
  title: string;
  platform?: { name: string } | null;
  coverUrl?: string | null;
}

interface GameComboboxProps {
  games: Game[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  excludeIds?: string[];
  /** Search on the server instead: games is then the result list for the typed term */
  onSearchChange?: (search: string) => void;
  loading?: boolean;
  /** Visible label above the picker. Without it, the placeholder names the search input. */
  label?: string;
}

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export function GameCombobox({
  games,
  value,
  onChange,
  placeholder = "Search for a game...",
  disabled = false,
  excludeIds = [],
  onSearchChange,
  loading = false,
  label,
}: GameComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const listboxId = `${id}-listbox`;
  const optionId = (index: number) => `${id}-option-${index}`;

  const selectedGame = games.find((g) => g.id === value);

  const filteredGames = games
    .filter((g) => !excludeIds.includes(g.id))
    .filter(
      (g) =>
        onSearchChange !== undefined ||
        search === "" ||
        g.title.toLowerCase().includes(search.toLowerCase())
    );
  // Server results can shrink under the highlight
  const active = activeIndex < filteredGames.length ? activeIndex : -1;

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Keep the highlighted game visible inside the scrolling list, including on reopen
  useEffect(() => {
    if (!isOpen || active < 0) return;
    document.getElementById(`${id}-option-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [isOpen, active, id]);

  // flushSync mounts the input inside the click or key event, so phones raise the keyboard
  const open = () => {
    flushSync(() => {
      setIsOpen(true);
      setActiveIndex(filteredGames.findIndex((g) => g.id === value));
    });
    inputRef.current?.focus();
  };

  // Escape and picking hand focus back to the trigger; Tab and outside clicks leave it where it went
  const closeToTrigger = () => {
    flushSync(() => setIsOpen(false));
    triggerRef.current?.focus();
  };

  const handleSelect = (gameId: string) => {
    onChange(gameId);
    setSearch("");
    onSearchChange?.("");
    closeToTrigger();
  };

  const handleClear = () => {
    onChange("");
    setSearch("");
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActiveIndex(Math.min(active + 1, filteredGames.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActiveIndex(active > 0 ? active - 1 : -1);
        break;
      case "Enter":
        e.preventDefault();
        if (active >= 0) handleSelect(filteredGames[active].id);
        break;
      case "Escape":
        e.preventDefault();
        // Close only the list: a dialog around it listens for Escape on document too
        e.nativeEvent.stopImmediatePropagation();
        closeToTrigger();
        break;
    }
  };

  const count = filteredGames.length;
  const status = loading
    ? "Loading games"
    : count > 0
      ? `${count} ${count === 1 ? "game" : "games"}`
      : onSearchChange && search.trim() === ""
        ? "Type to search games"
        : "No games found";

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label
          id={labelId}
          htmlFor={isOpen ? `${id}-input` : `${id}-trigger`}
          className="mb-2 block text-sm font-medium text-fg"
        >
          {label}
        </label>
      )}

      {isOpen ? (
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-fg-3" />
          <input
            ref={inputRef}
            id={`${id}-input`}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-controls={listboxId}
            aria-expanded="true"
            aria-activedescendant={active >= 0 ? optionId(active) : undefined}
            aria-label={label ? undefined : placeholder}
            autoComplete="off"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setActiveIndex(-1);
              onSearchChange?.(e.target.value);
            }}
            onKeyDown={handleKeyDown}
            onBlur={(e) => {
              if (!containerRef.current?.contains(e.relatedTarget)) setIsOpen(false);
            }}
            placeholder={placeholder}
            className={cn(
              "h-12 w-full rounded-md border border-fg bg-transparent px-10 text-base text-fg placeholder:text-fg-3",
              focusRing
            )}
          />
          <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-fg-3" />
        </div>
      ) : (
        <div className="relative">
          <button
            ref={triggerRef}
            id={`${id}-trigger`}
            type="button"
            aria-haspopup="listbox"
            aria-expanded="false"
            aria-labelledby={label ? (selectedGame ? `${labelId} ${valueId}` : labelId) : undefined}
            disabled={disabled}
            onClick={open}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                open();
              }
            }}
            className={cn(
              "flex h-12 w-full cursor-pointer items-center gap-2 rounded-md border border-line-strong bg-transparent px-4 text-left text-base text-fg transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50",
              selectedGame && "pr-10",
              focusRing
            )}
          >
            <Search className="size-4 shrink-0 text-fg-3" />
            <span id={valueId} className={cn("flex-1 truncate", !selectedGame && "text-fg-3")}>
              {selectedGame ? selectedGame.title : placeholder}
            </span>
            {!selectedGame && <ChevronDown className="size-4 shrink-0 text-fg-3" />}
          </button>
          {selectedGame && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear selection"
              className={cn(
                "absolute right-4 top-1/2 -translate-y-1/2 rounded-sm text-fg-3 transition-colors duration-150 hover:text-fg",
                focusRing
              )}
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      )}

      {isOpen && (
        // Clicks inside the list keep focus in the search input. tabIndex -1 stops
        // Chrome making the scrolling list its own Tab stop.
        <div
          tabIndex={-1}
          onMouseDown={(e) => e.preventDefault()}
          className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-line bg-surface p-1 shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
        >
          {loading && count === 0 && (
            <div aria-hidden="true" className="py-1">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3 px-3 py-2">
                  <Skeleton className="size-8 shrink-0 rounded" />
                  <Skeleton className="h-3.5 w-2/3" />
                </div>
              ))}
            </div>
          )}
          <p
            role="status"
            className={!loading && count === 0 ? "px-3 py-6 text-center text-sm text-fg-3" : "sr-only"}
          >
            {status}
          </p>
          <ul id={listboxId} role="listbox" aria-label={label ?? placeholder}>
            {filteredGames.map((game, index) => (
              <li
                key={game.id}
                id={optionId(index)}
                role="option"
                aria-selected={index === active}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-sm px-3 py-2 transition-colors duration-150",
                  index === active && "bg-white/5"
                )}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => handleSelect(game.id)}
              >
                <AppImage
                  src={game.coverUrl}
                  alt=""
                  className="size-8 rounded object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">
                    {game.title}
                  </div>
                  {game.platform?.name && (
                    <div className="text-xs text-fg-3 truncate">
                      {game.platform.name}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

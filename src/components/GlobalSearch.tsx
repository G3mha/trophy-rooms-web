"use client";

import { Fragment, useState, useEffect, useId, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { useLazyQuery } from "@apollo/client";
import { Search, Gamepad2, Package, Puzzle, X } from "lucide-react";
import { GLOBAL_SEARCH } from "@/graphql/queries";
import { dlcHref, gameHref, productHref } from "@/lib/links";
import { AppImage } from "./AppImage";
import { cn } from "@/lib/utils";

type SearchResultType = "GAME" | "RELEASE" | "PRODUCT" | "DLC";

interface SearchItem {
  id: string;
  type: SearchResultType;
  title: string;
  coverUrl?: string | null;
  subtitle?: string | null;
  gameSlug?: string | null;
}

// A release hit is a named edition of a game, so it lists with the games
const GROUPS: { label: string; types: SearchResultType[] }[] = [
  { label: "Games", types: ["GAME", "RELEASE"] },
  { label: "Products", types: ["PRODUCT"] },
  { label: "DLC", types: ["DLC"] },
];

function getResultIcon(type: SearchResultType) {
  switch (type) {
    case "GAME":
    case "RELEASE":
      return <Gamepad2 size={16} />;
    case "PRODUCT":
      return <Package size={16} />;
    case "DLC":
      return <Puzzle size={16} />;
  }
}

function getResultHref(item: SearchItem): string {
  switch (item.type) {
    case "GAME":
      return gameHref(item.gameSlug!);
    case "RELEASE":
      return gameHref(item.gameSlug!, item.id);
    case "PRODUCT":
      return productHref(item.id);
    case "DLC":
      return dlcHref(item.id);
  }
}

interface GlobalSearchProps {
  placeholder?: string;
  className?: string;
  variant?: "hero" | "header";
  shortcut?: boolean;
}

export function GlobalSearch({
  placeholder = "Search games, products, DLC...",
  className = "",
  variant = "hero",
  shortcut = false,
}: GlobalSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  const optionId = (index: number) => `${listboxId}-option-${index}`;

  const [search, { data, loading }] = useLazyQuery<{
    globalSearch: { items: SearchItem[] };
  }>(GLOBAL_SEARCH);

  const groups = useMemo(() => {
    const items = data?.globalSearch?.items ?? [];
    return GROUPS.map((group) => ({
      label: group.label,
      items: items.filter((item) => group.types.includes(item.type)),
    })).filter((group) => group.items.length > 0);
  }, [data?.globalSearch?.items]);
  // Arrow keys walk the results in the order they're shown, group by group
  const results = useMemo(() => groups.flatMap((group) => group.items), [groups]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = query.trim();
      setDebouncedQuery(trimmed);
      if (trimmed.length >= 2) {
        search({ variables: { query: trimmed, limit: 10 } });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, search]);

  // Open dropdown when we have results
  useEffect(() => {
    if (debouncedQuery.length >= 2 && results.length > 0) {
      setIsOpen(true);
    }
  }, [debouncedQuery, results.length]);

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

  // "/" focuses the search unless the user is typing somewhere else
  useEffect(() => {
    if (!shortcut) return;
    function handleSlash(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      // Header input hidden at this width, or a dialog is open: leave "/" alone
      if (!inputRef.current || inputRef.current.offsetParent === null) return;
      if (target?.closest('[role="dialog"]') || document.activeElement?.closest('[role="dialog"]')) return;
      event.preventDefault();
      inputRef.current?.focus();
    }
    window.addEventListener("keydown", handleSlash);
    return () => window.removeEventListener("keydown", handleSlash);
  }, [shortcut]);

  // Reset selected index when results change
  useEffect(() => {
    setSelectedIndex(-1);
  }, [results]);

  // Keep the highlighted result visible inside the scrolling popup
  useEffect(() => {
    if (selectedIndex < 0) return;
    document.getElementById(`${listboxId}-option-${selectedIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex, listboxId]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < results.length - 1 ? prev + 1 : prev
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case "Enter":
        e.preventDefault();
        if (selectedIndex >= 0 && results[selectedIndex]) {
          handleSelect(results[selectedIndex]);
        }
        break;
      case "Escape":
        setIsOpen(false);
        setSelectedIndex(-1);
        break;
    }
  };

  const handleSelect = (item: SearchItem) => {
    setQuery("");
    setIsOpen(false);
    router.push(getResultHref(item));
  };

  const handleClear = () => {
    setQuery("");
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const handleFocus = () => {
    if (debouncedQuery.length >= 2 && results.length > 0) {
      setIsOpen(true);
    }
  };

  const isHeader = variant === "header";
  const open = isOpen && debouncedQuery.length >= 2;
  // "Searching..." and "No results" are not a listbox, so the combobox stays collapsed
  const listboxShown = open && !loading && results.length > 0;
  // One live region that stays mounted, so changes to it are announced
  const status = debouncedQuery.length < 2
    ? ""
    : loading
      ? "Searching..."
      : results.length === 0
        ? `No results found for \u201c${debouncedQuery}\u201d`
        : "";

  return (
    <div ref={containerRef} className={cn("relative w-full", !isHeader && "max-w-[600px]", className)}>
      <div className="relative">
        <Search
          className={cn(
            "pointer-events-none absolute top-1/2 -translate-y-1/2 text-fg-3",
            isHeader ? "left-3 size-3.5" : "left-4 size-5"
          )}
        />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={listboxShown}
          aria-controls={listboxShown ? listboxId : undefined}
          aria-activedescendant={listboxShown && selectedIndex >= 0 ? optionId(selectedIndex) : undefined}
          aria-label="Search games, products and DLC"
          className={cn(
            "w-full border bg-transparent text-fg outline-none transition-colors duration-150 placeholder:text-fg-3 focus:border-fg focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
            isHeader
              ? "h-[34px] rounded-md border-line-strong pl-9 pr-9 text-[13px]"
              : "h-[52px] rounded-md border-line-strong pl-12 pr-12 text-base"
          )}
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-fg-3 transition-colors duration-150 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg"
            onClick={handleClear}
          >
            <X size={14} />
          </button>
        ) : (
          isHeader &&
          shortcut && (
            <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-sm border border-line-strong px-1.5 font-sans text-[11px] text-fg-3">
              /
            </kbd>
          )
        )}
      </div>

      <div role="status" className="sr-only">
        {status}
      </div>

      {open && (
        <div tabIndex={-1} className="absolute left-0 top-full z-50 mt-2 max-h-[420px] w-full min-w-[280px] overflow-y-auto rounded-lg border border-line bg-surface shadow-[0_12px_32px_rgba(0,0,0,0.5)]">
          {loading && (
            <div aria-hidden="true" className="px-4 py-3 text-sm text-fg-3">Searching...</div>
          )}

          {!loading && results.length === 0 && (
            <div aria-hidden="true" className="px-4 py-3 text-sm text-fg-3">
              No results found for &ldquo;{debouncedQuery}&rdquo;
            </div>
          )}

          {listboxShown && (
            <div id={listboxId} role="listbox">
              {groups.map((group) => (
                <Fragment key={group.label}>
                  <div id={`${listboxId}-${group.label}`} aria-hidden className="px-3 pb-1 pt-3 text-xs text-fg-3">
                    {group.label}
                  </div>
                  <ul role="group" aria-labelledby={`${listboxId}-${group.label}`} className="divide-y divide-line">
                    {group.items.map((item) => {
                      const index = results.indexOf(item);
                      return (
                        <li
                          key={`${item.type}-${item.id}`}
                          id={optionId(index)}
                          role="option"
                          aria-selected={index === selectedIndex}
                          className={cn(
                            "flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left transition-colors duration-150",
                            index === selectedIndex && "bg-white/5"
                          )}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => handleSelect(item)}
                          onMouseEnter={() => setSelectedIndex(index)}
                        >
                          <div className="size-8 shrink-0 overflow-hidden rounded-sm bg-bg">
                            <AppImage
                              src={item.coverUrl}
                              alt=""
                              fallback={
                                <div className="flex size-8 items-center justify-center text-fg-3">
                                  {getResultIcon(item.type)}
                                </div>
                              }
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="block truncate text-sm text-fg">{item.title}</span>
                            {item.subtitle && (
                              <span className="block truncate text-xs text-fg-3">
                                {item.subtitle}
                              </span>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </Fragment>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

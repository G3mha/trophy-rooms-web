"use client";

import { useMemo, useState } from "react";
import { useQuery, useMutation } from "@apollo/client";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import { toast } from "sonner";
import { CalendarClock, Minus, Plus, Trash2 } from "lucide-react";
import { GET_MY_PLAY_JOURNAL, GET_MY_GAMES_BY_STATUS } from "@/graphql/queries";
import { LOG_PLAY_SESSION, DELETE_PLAY_SESSION } from "@/graphql/mutations";
import {
  PageShell,
  PageSkeleton,
  EmptyState,
  Button,
  AppImage,
  CatalogHero,
  SummaryStats,
} from "@/components";
import { CatalogSelectField } from "@/components/CatalogFilterPanel";
import { cardActionClass } from "@/components/CardCover";
import { Input } from "@/components/ui/input";

interface PlaySessionData {
  id: string;
  gameId: string;
  game: {
    id: string;
    title: string;
    coverUrl: string | null;
    platform: { id: string; name: string; slug: string | null } | null;
  };
  playedOn: string;
  minutes: number;
  notes: string | null;
}

interface LibraryGameData {
  id: string;
  gameId: string;
  gameTitle: string;
  status: string;
}

const DURATION_PRESETS = [15, 30, 45, 60, 90, 120, 180];

function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  return `${mins}m`;
}

function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

function localDayString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function dayLabel(key: string): string {
  const today = localDayString(new Date());
  const yesterday = localDayString(new Date(Date.now() - 86400000));
  if (key === today) return "Today";
  if (key === yesterday) return "Yesterday";
  return new Date(`${key}T12:00:00`).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function JournalPage() {
  const { isSignedIn, isLoaded } = useAuth();

  const { data, loading, refetch } = useQuery(GET_MY_PLAY_JOURNAL, {
    skip: !isSignedIn,
  });
  const { data: libraryData } = useQuery(GET_MY_GAMES_BY_STATUS, {
    skip: !isSignedIn,
  });

  const [logPlaySession, { loading: logging }] = useMutation(LOG_PLAY_SESSION);
  const [deletePlaySession] = useMutation(DELETE_PLAY_SESSION);

  const [selectedGameId, setSelectedGameId] = useState("");
  const [minutes, setMinutes] = useState(60);
  const [dayChoice, setDayChoice] = useState<"today" | "yesterday" | "other">("today");
  const [customDate, setCustomDate] = useState(localDayString(new Date()));
  const [notes, setNotes] = useState("");

  const sessions: PlaySessionData[] = useMemo(
    () => data?.myPlaySessions ?? [],
    [data]
  );
  const stats = data?.myPlayStats;

  const libraryGames: LibraryGameData[] = useMemo(() => {
    const items: LibraryGameData[] = libraryData?.myGamesByStatus ?? [];
    const recent = sessions.slice(0, 30).map((s) => s.gameId);
    const rank = (item: LibraryGameData): [number, number] => {
      if (item.status === "PLAYING") return [0, 0];
      const idx = recent.indexOf(item.gameId);
      if (idx >= 0) return [1, idx];
      return [2, 0];
    };
    return [...items].sort((a, b) => {
      const [ra, ia] = rank(a);
      const [rb, ib] = rank(b);
      if (ra !== rb) return ra - rb;
      if (ia !== ib) return ia - ib;
      return a.gameTitle.localeCompare(b.gameTitle);
    });
  }, [libraryData, sessions]);

  const dayGroups = useMemo(() => {
    const order: string[] = [];
    const grouped = new Map<string, PlaySessionData[]>();
    for (const session of sessions) {
      const key = dayKey(session.playedOn);
      if (!grouped.has(key)) {
        grouped.set(key, []);
        order.push(key);
      }
      grouped.get(key)!.push(session);
    }
    return order.map((key) => ({
      key,
      label: dayLabel(key),
      sessions: grouped.get(key)!,
      total: grouped.get(key)!.reduce((sum, s) => sum + s.minutes, 0),
    }));
  }, [sessions]);

  if (!isLoaded) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="rows" label="Loading journal" />
      </PageShell>
    );
  }
  if (!isSignedIn) return <RedirectToSignIn />;

  const playedOn = () => {
    if (dayChoice === "today") return localDayString(new Date());
    if (dayChoice === "yesterday") return localDayString(new Date(Date.now() - 86400000));
    return customDate;
  };

  const handleLog = async () => {
    if (!selectedGameId) {
      toast.error("Pick a game first");
      return;
    }
    try {
      const result = await logPlaySession({
        variables: {
          input: {
            gameId: selectedGameId,
            playedOn: `${playedOn()}T00:00:00.000Z`,
            minutes,
            notes: notes.trim() || null,
          },
        },
      });
      if (result.data?.logPlaySession?.success) {
        toast.success(`Logged ${formatMinutes(minutes)}`);
        setNotes("");
        refetch();
      } else {
        toast.error(result.data?.logPlaySession?.error?.message ?? "Failed to log session");
      }
    } catch {
      toast.error("Failed to log session");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const result = await deletePlaySession({ variables: { id } });
      if (result.data?.deletePlaySession?.success) {
        refetch();
      } else {
        toast.error("Failed to delete session");
      }
    } catch {
      toast.error("Failed to delete session");
    }
  };

  const playingGames = libraryGames.filter((g) => g.status === "PLAYING");
  const otherGames = libraryGames.filter((g) => g.status !== "PLAYING");
  const today = localDayString(new Date());

  return (
    <PageShell className="py-10">
      <CatalogHero title="Play Journal" />

      {stats && (
        <SummaryStats
          items={[
            {
              label: "Streak",
              value: `${stats.currentStreakDays} ${stats.currentStreakDays === 1 ? "day" : "days"}`,
            },
            { label: "This week", value: formatMinutes(stats.thisWeekMinutes) },
            { label: "All time", value: formatMinutes(stats.totalMinutes) },
          ]}
        />
      )}

      <div className="lg:grid lg:grid-cols-[340px_1fr] lg:gap-12">
        <form
          aria-labelledby="log-session-heading"
          className="mb-10 flex flex-col gap-5 lg:mb-0 lg:self-start"
          onSubmit={(e) => {
            e.preventDefault();
            handleLog();
          }}
        >
          <h2 id="log-session-heading" className="heading-display text-[24px]">
            Log a session
          </h2>

          <div className="flex flex-col gap-2">
            <label htmlFor="journal-game" className="text-sm text-fg-2">
              Game
            </label>
            <CatalogSelectField
              id="journal-game"
              value={selectedGameId}
              onChange={(e) => setSelectedGameId(e.target.value)}
            >
              <option value="">Select a game</option>
              {playingGames.length > 0 && (
                <optgroup label="Playing">
                  {playingGames.map((game) => (
                    <option key={game.id} value={game.gameId}>
                      {game.gameTitle}
                    </option>
                  ))}
                </optgroup>
              )}
              {otherGames.length > 0 && (
                <optgroup label="Library">
                  {otherGames.map((game) => (
                    <option key={game.id} value={game.gameId}>
                      {game.gameTitle}
                    </option>
                  ))}
                </optgroup>
              )}
            </CatalogSelectField>
          </div>

          <div className="flex flex-col gap-2">
            <span id="journal-how-long" className="text-sm text-fg-2">
              How long
            </span>
            <div role="group" aria-labelledby="journal-how-long" className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="icon"
                aria-label="15 minutes less"
                onClick={() => setMinutes((m) => Math.max(15, m - 15))}
              >
                <Minus size={14} />
              </Button>
              <span className="min-w-14 text-center tabular-nums">{formatMinutes(minutes)}</span>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                aria-label="15 minutes more"
                onClick={() => setMinutes((m) => Math.min(1440, m + 15))}
              >
                <Plus size={14} />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {DURATION_PRESETS.map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  size="sm"
                  variant={minutes === preset ? "primary" : "secondary"}
                  aria-pressed={minutes === preset}
                  onClick={() => setMinutes(preset)}
                >
                  {formatMinutes(preset)}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span id="journal-when" className="text-sm text-fg-2">
              When
            </span>
            <div role="group" aria-labelledby="journal-when" className="flex flex-wrap items-center gap-2">
              {(["today", "yesterday", "other"] as const).map((choice) => (
                <Button
                  key={choice}
                  type="button"
                  size="sm"
                  variant={dayChoice === choice ? "primary" : "secondary"}
                  aria-pressed={dayChoice === choice}
                  onClick={() => setDayChoice(choice)}
                >
                  {choice === "today" ? "Today" : choice === "yesterday" ? "Yesterday" : "Other"}
                </Button>
              ))}
            </div>
            {dayChoice === "other" && (
              <Input
                type="date"
                aria-label="Date played"
                max={today}
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
              />
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="journal-notes" className="text-sm text-fg-2">
              Notes (optional)
            </label>
            <Input
              id="journal-notes"
              placeholder="Beat the water temple…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={logging || !selectedGameId || (dayChoice === "other" && !customDate)}
          >
            Log {formatMinutes(minutes)}
          </Button>
        </form>

        <div>
          {loading && sessions.length === 0 ? (
            <PageSkeleton variant="rows" label="Loading sessions" header={false} />
          ) : sessions.length === 0 ? (
            <EmptyState
              icon={<CalendarClock size={48} />}
              title="No play sessions yet"
              description="Log what you played and for how long."
            />
          ) : (
            dayGroups.map((group) => (
              <section key={group.key} className="mb-8">
                <div className="flex justify-between border-b border-line pb-2 text-sm">
                  <span className="text-fg">{group.label}</span>
                  <span className="text-fg-3 tabular-nums">{formatMinutes(group.total)}</span>
                </div>
                <ul className="divide-y divide-line">
                  {group.sessions.map((session) => (
                    <li key={session.id} className="flex items-center gap-3 py-3">
                      {session.game.coverUrl ? (
                        <AppImage
                          src={session.game.coverUrl}
                          alt=""
                          width={40}
                          height={54}
                          className="w-10 aspect-[3/4] shrink-0 rounded-sm object-cover ring-1 ring-white/[0.06]"
                        />
                      ) : (
                        <div className="w-10 aspect-[3/4] shrink-0 rounded-sm bg-surface ring-1 ring-white/[0.06]" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-fg">{session.game.title}</div>
                        <div className="line-clamp-2 text-[13px] text-fg-3">
                          {[session.game.platform?.name, session.notes].filter(Boolean).join(" · ")}
                        </div>
                      </div>
                      <span className="tabular-nums">{formatMinutes(session.minutes)}</span>
                      <button
                        type="button"
                        className={cardActionClass}
                        onClick={() => handleDelete(session.id)}
                        aria-label={`Delete ${session.game.title} session from ${group.label}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      </div>
    </PageShell>
  );
}

"use client";

import { useMemo, useRef, useState } from "react";
import { useQuery, useMutation } from "@apollo/client";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import { toast } from "sonner";
import { Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { GET_MY_PLAY_JOURNAL, GET_MY_RUNS } from "@/graphql/queries";
import { LOG_PLAY_SESSION, UPDATE_PLAY_SESSION, DELETE_PLAY_SESSION } from "@/graphql/mutations";
import {
  PageShell,
  PageSkeleton,
  Button,
  AppImage,
  CatalogHero,
  PlatformIcons,
  SectionHeading,
  SummaryStats,
  Skeleton,
} from "@/components";
import { CatalogSelectField } from "@/components/CatalogFilterPanel";
import { cardActionClass } from "@/components/CardCover";
import { Input } from "@/components/ui/input";
import { RunDialog } from "@/components/RunDialog";
import { runsOf } from "@/lib/runs";

interface PlaySessionData {
  id: string;
  playedOn: string;
  minutes: number;
  notes: string | null;
  run: {
    id: string;
    release: {
      id: string;
      coverUrl: string | null;
      platform: { id: string; slug: string; name: string };
      edition: { game: { id: string; title: string; coverUrl: string | null } };
    };
  };
}

interface JournalRun {
  id: string;
  status: string;
  startedAt?: string | null;
  release: { id: string; platform: { name: string }; edition: { game: { title: string } } };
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

  // notifyOnNetworkStatusChange, so "Try again" shows its loading state while it retries
  const { data, loading, error, refetch } = useQuery(GET_MY_PLAY_JOURNAL, {
    skip: !isSignedIn,
    notifyOnNetworkStatusChange: true,
  });
  const {
    data: runsData,
    error: runsError,
    refetch: refetchRuns,
  } = useQuery<{ myRuns: JournalRun[] }>(GET_MY_RUNS, {
    skip: !isSignedIn,
    notifyOnNetworkStatusChange: true,
  });

  const [logPlaySession, { loading: logging }] = useMutation(LOG_PLAY_SESSION);
  const [updatePlaySession, { loading: updating }] = useMutation(UPDATE_PLAY_SESSION);
  const [deletePlaySession] = useMutation(DELETE_PLAY_SESSION);

  const [selectedRunId, setSelectedRunId] = useState("");
  const [startingRun, setStartingRun] = useState(false);
  // The session the form edits instead of logging a new one
  const [editing, setEditing] = useState<PlaySessionData>();
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Where focus goes when a deleted session's row, and the button in it, goes away
  const historyRef = useRef<HTMLHeadingElement>(null);
  const [minutes, setMinutes] = useState(60);
  const [dayChoice, setDayChoice] = useState<"today" | "yesterday" | "other">("today");
  const [customDate, setCustomDate] = useState(localDayString(new Date()));
  const [notes, setNotes] = useState("");

  const sessions: PlaySessionData[] = useMemo(
    () => data?.myPlaySessions ?? [],
    [data]
  );
  const stats = data?.myPlayStats;

  // Playing first, then the runs logged most recently, then A to Z
  const runs: JournalRun[] = useMemo(() => {
    const items = runsData?.myRuns ?? [];
    const recent = sessions.slice(0, 30).map((s) => s.run.id);
    const rank = (item: JournalRun): [number, number] => {
      if (item.status === "PLAYING") return [0, 0];
      const idx = recent.indexOf(item.id);
      if (idx >= 0) return [1, idx];
      return [2, 0];
    };
    return [...items].sort((a, b) => {
      const [ra, ia] = rank(a);
      const [rb, ib] = rank(b);
      if (ra !== rb) return ra - rb;
      if (ia !== ib) return ia - ib;
      return a.release.edition.game.title.localeCompare(b.release.edition.game.title);
    });
  }, [runsData, sessions]);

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
    if (!editing && !selectedRunId) {
      toast.error("Pick a run first.");
      return;
    }
    const fields = { playedOn: `${playedOn()}T00:00:00.000Z`, minutes, notes: notes.trim() || null };
    try {
      const result = editing
        ? (await updatePlaySession({ variables: { id: editing.id, input: fields } })).data?.updatePlaySession
        : (await logPlaySession({ variables: { input: { runId: selectedRunId, ...fields } } })).data?.logPlaySession;
      if (result?.success) {
        toast.success(editing ? "Session saved." : `Logged ${formatMinutes(minutes)}.`);
        setNotes("");
        setEditing(undefined);
        refetch();
      } else {
        toast.error(result?.error?.message ?? "Couldn’t save the session.");
      }
    } catch {
      toast.error("Couldn’t save the session.");
    }
  };

  // The form takes the session's minutes, day and notes; its run stays
  const startEditing = (session: PlaySessionData) => {
    const day = dayKey(session.playedOn);
    setEditing(session);
    setMinutes(session.minutes);
    setNotes(session.notes ?? "");
    if (day === localDayString(new Date())) setDayChoice("today");
    else if (day === localDayString(new Date(Date.now() - 86400000))) setDayChoice("yesterday");
    else {
      setDayChoice("other");
      setCustomDate(day);
    }
    headingRef.current?.scrollIntoView({ block: "nearest" });
    headingRef.current?.focus();
  };

  const runLabel = (run: JournalRun) => {
    const ofRelease = runsOf(runs, run.release.id);
    const number = ofRelease.length > 1 && `Run ${ofRelease.indexOf(run) + 1}`;
    return [run.release.edition.game.title, run.release.platform.name, number].filter(Boolean).join(" · ");
  };

  const handleDelete = async (id: string) => {
    try {
      const result = await deletePlaySession({ variables: { id } });
      if (result.data?.deletePlaySession?.success) {
        if (editing?.id === id) setEditing(undefined);
        historyRef.current?.focus();
        refetch();
      } else {
        toast.error("Couldn’t delete the session.");
      }
    } catch {
      toast.error("Couldn’t delete the session.");
    }
  };

  const playingRuns = runs.filter((r) => r.status === "PLAYING");
  const otherRuns = runs.filter((r) => r.status !== "PLAYING");
  const today = localDayString(new Date());

  return (
    <PageShell className="py-10">
      <CatalogHero title="Play journal" divider={!stats} />

      {stats && (
        <SummaryStats
          className="mb-10 mt-8 border-b border-line pb-8"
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
        <section className="mb-10 lg:mb-0 lg:self-start">
          <SectionHeading id="log-session-heading" ref={headingRef} title={editing ? "Edit session" : "Log a session"} />
          <form
            aria-labelledby="log-session-heading"
            className="mt-4 flex flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              handleLog();
            }}
          >
            {editing ? (
              <p className="text-sm text-fg-2">
                {editing.run.release.edition.game.title} · {editing.run.release.platform.name}
              </p>
            ) : !runsData ? (
              // Until the runs load, "Start a run" could start a duplicate of one that hasn't shown up yet
              runsError ? (
                <div className="flex flex-col items-start gap-2">
                  <p className="text-sm text-fg-2">Couldn’t load your runs.</p>
                  <Button type="button" variant="secondary" size="sm" onClick={() => refetchRuns()}>
                    Try again
                  </Button>
                </div>
              ) : (
                <Skeleton className="h-11 w-full" />
              )
            ) : (
              <div className="flex flex-col gap-2">
                {runs.length > 0 && (
                  <>
                    <label htmlFor="journal-run" className="text-sm font-medium text-fg">
                      Run
                    </label>
                    <CatalogSelectField
                      id="journal-run"
                      value={selectedRunId}
                      onChange={(e) => setSelectedRunId(e.target.value)}
                    >
                      <option value="">Select a run</option>
                      {playingRuns.length > 0 && (
                        <optgroup label="Playing">
                          {playingRuns.map((run) => (
                            <option key={run.id} value={run.id}>
                              {runLabel(run)}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {otherRuns.length > 0 && (
                        <optgroup label="Library">
                          {otherRuns.map((run) => (
                            <option key={run.id} value={run.id}>
                              {runLabel(run)}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </CatalogSelectField>
                  </>
                )}
                <Button type="button" variant="secondary" size="sm" className="self-start" onClick={() => setStartingRun(true)}>
                  <Plus size={16} />
                  {runs.length > 0 ? "Start a new run" : "Start a run"}
                </Button>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <span id="journal-how-long" className="text-sm font-medium text-fg">
                How long
              </span>
              <div role="group" aria-labelledby="journal-how-long" className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  aria-label="15 minutes less"
                  // aria-disabled, not disabled, so a keyboard user pressing it to the limit keeps focus
                  aria-disabled={minutes <= 15}
                  className="aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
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
                  aria-disabled={minutes >= 1440}
                  className="aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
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
              <span id="journal-when" className="text-sm font-medium text-fg">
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
                <>
                  <label htmlFor="journal-date" className="text-sm font-medium text-fg">
                    Date played
                  </label>
                  <Input
                    id="journal-date"
                    type="date"
                    max={today}
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                  />
                </>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="journal-notes" className="text-sm font-medium text-fg">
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
              disabled={logging || updating || (!editing && !selectedRunId) || (dayChoice === "other" && !customDate)}
            >
              {editing ? "Save" : `Log ${formatMinutes(minutes)}`}
            </Button>
            {editing && (
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={() => {
                  setEditing(undefined);
                  setNotes("");
                }}
              >
                Cancel
              </Button>
            )}
          </form>
        </section>

        <section>
          <SectionHeading ref={historyRef} title="Play history" />
          {loading && sessions.length === 0 ? (
            <div role="status" aria-label="Loading sessions" className="mt-1 divide-y divide-line">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 py-3">
                  <Skeleton className="aspect-[3/4] w-10 shrink-0" />
                  <Skeleton className="h-4 max-w-[240px] flex-1" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="mt-4 flex flex-col items-start gap-2">
              <p className="text-sm text-fg-2">Couldn’t load your sessions.</p>
              <Button variant="secondary" size="sm" onClick={() => refetch()}>
                Try again
              </Button>
            </div>
          ) : sessions.length === 0 ? (
            <p className="mt-4 text-sm text-fg-3">No play sessions yet.</p>
          ) : (
            dayGroups.map((group) => (
              // A day is a label over its rows; the heading's line is the only line above them
              <section key={group.key} className="mt-8 first-of-type:mt-4">
                <div className="flex justify-between text-sm">
                  <h3 className="text-fg">{group.label}</h3>
                  <span className="text-fg-3 tabular-nums">{formatMinutes(group.total)}</span>
                </div>
                <ul className="mt-1 divide-y divide-line">
                  {group.sessions.map((session) => {
                    const { release } = session.run;
                    const game = release.edition.game;
                    const cover = release.coverUrl ?? game.coverUrl;
                    return (
                      <li key={session.id} className="flex items-center gap-3 py-3">
                        {cover ? (
                          <AppImage
                            src={cover}
                            alt=""
                            width={40}
                            height={54}
                            className="w-10 aspect-[3/4] shrink-0 rounded-sm object-cover ring-1 ring-white/[0.06]"
                          />
                        ) : (
                          <div className="w-10 aspect-[3/4] shrink-0 rounded-sm bg-surface ring-1 ring-white/[0.06]" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <div className="min-w-0 truncate text-fg">{game.title}</div>
                            <span className="flex shrink-0">
                              <PlatformIcons platforms={[release.platform]} />
                            </span>
                          </div>
                          {session.notes && <div className="line-clamp-2 text-[13px] text-fg-3">{session.notes}</div>}
                        </div>
                        <span className="tabular-nums">{formatMinutes(session.minutes)}</span>
                        <button
                          type="button"
                          className={cardActionClass}
                          onClick={() => startEditing(session)}
                          aria-label={`Edit ${game.title} session from ${group.label}`}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className={cardActionClass}
                          onClick={() => handleDelete(session.id)}
                          aria-label={`Delete ${game.title} session from ${group.label}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          )}
        </section>
      </div>

      {startingRun && (
        <RunDialog
          onDone={(runId) => {
            setStartingRun(false);
            if (runId) setSelectedRunId(runId);
          }}
        />
      )}
    </PageShell>
  );
}

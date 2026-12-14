"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useMutation, useQuery } from "@apollo/client";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { CREATE_RUN, DELETE_RUN, UPDATE_RUN } from "@/graphql/mutations";
import { GET_MY_COPIES, GET_RUN_DEVICES, GET_RUN_GAMES, GET_RUN_RELEASE } from "@/graphql/queries";
import { addNewRun, type NewRun } from "@/lib/use-start-run";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { GameCombobox } from "@/components/ui/game-combobox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CatalogSelectField } from "./CatalogFilterPanel";
import { PageSkeleton } from "./PageSkeleton";
import { RUN_STATUS, type RunStatus } from "./RunStatusControl";

export type PlayMethod = "NATIVE" | "BACKWARD_COMPATIBLE" | "OFFICIAL_EMULATION" | "EMULATOR" | "FPGA" | "STREAMING";

// How a run is played, as it reads after "on PlayStation 2, "
export const PLAY_METHODS: Record<PlayMethod, string> = {
  NATIVE: "native",
  BACKWARD_COMPATIBLE: "backward compatible",
  OFFICIAL_EMULATION: "official emulation",
  EMULATOR: "emulator",
  FPGA: "FPGA",
  STREAMING: "streaming",
};

const SUBSCRIPTIONS = {
  PLAYSTATION_PLUS: "PlayStation Plus",
  XBOX_GAME_PASS: "Xbox Game Pass",
  NINTENDO_SWITCH_ONLINE: "Nintendo Switch Online",
  APPLE_ARCADE: "Apple Arcade",
  OTHER: "Other",
};

interface Platform {
  id: string;
  name: string;
}

interface DialogRelease {
  id: string;
  platform: Platform;
  edition: { name: string; game: { title: string } };
}

export interface DialogRun {
  id: string;
  status: RunStatus;
  release: DialogRelease;
  device?: Platform | null;
  method?: string | null;
  subscription?: string | null;
  copy?: { id: string } | null;
  startedAt?: string | null;
  finishedAt?: string | null;
  notes?: string | null;
}

// What createRun and updateRun take, less the release
export interface RunFields {
  status: RunStatus;
  deviceId: string | null;
  method: string | null;
  subscription: string | null;
  copyId: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  notes: string | null;
}

interface Device extends Platform {
  compatibleWith: { method: PlayMethod; note: string | null; platform: { id: string } }[];
}

interface SearchGame {
  id: string;
  title: string;
  coverUrl: string | null;
  releases: DialogRelease[];
}

interface Result {
  success: boolean;
  run?: { id: string } | null;
  error: { message: string } | null;
}

/**
 * The device a run is played on and how, like PlayStation 2 and "backward
 * compatible". Null for the usual case, the release's own platform played
 * natively, so it only says something new.
 */
export const playedElsewhere = <D extends Platform>(run: {
  device?: D | null;
  method?: string | null;
  release: { platform: Platform };
}) =>
  run.device && (run.device.id !== run.release.platform.id || run.method !== "NATIVE")
    ? { device: run.device, method: run.method ? (PLAY_METHODS[run.method as PlayMethod] ?? run.method) : null }
    : null;

/** "on PlayStation 2, backward compatible", or null when it's played natively */
export const playedOn = (run: Parameters<typeof playedElsewhere>[0]) => {
  const elsewhere = playedElsewhere(run);
  return elsewhere && `on ${elsewhere.device.name}${elsewhere.method ? `, ${elsewhere.method}` : ""}`;
};

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// Picked days (a run's dates, a copy's purchase date) are saved at 00:00 UTC, so they're read back in UTC too
export const toDay = (iso?: string | null) => iso?.slice(0, 10) ?? "";
export const fromDay = (day: string) => (day ? `${day}T00:00:00.000Z` : null);

/**
 * Creates or edits one run. With run it edits that run; with releaseId it
 * starts a run of that release; with neither the player picks a game and
 * release first. start, when given, creates the run instead of the dialog's
 * own createRun. onDone gets the saved run's id, or nothing on cancel or delete.
 * After a delete, focus goes to focusAfterDelete, since the button that opened
 * the dialog went with the run; it's tabIndex -1 or holds a tabbable element.
 */
export function RunDialog({
  run,
  releaseId: givenReleaseId,
  start,
  onDone,
  onDeleted,
  focusAfterDelete,
}: {
  run?: DialogRun;
  releaseId?: string;
  start?: (fields: RunFields) => Promise<string | undefined>;
  onDone: (runId?: string) => void;
  onDeleted?: () => void;
  focusAfterDelete?: React.RefObject<HTMLElement | null>;
}) {
  const id = useId();
  const [pickedGame, setPickedGame] = useState<SearchGame & { platform: { name: string } }>();
  const [releaseId, setReleaseId] = useState(run?.release.id ?? givenReleaseId ?? "");
  const deletedRef = useRef(false);
  const [status, setStatus] = useState<RunStatus>(run?.status ?? "PLAYING");
  // Undefined until picked, so a new run follows its release's platform
  const [deviceId, setDeviceId] = useState(run ? (run.device?.id ?? "") : undefined);
  const [method, setMethod] = useState(run ? (run.method ?? "") : undefined);
  const [subscription, setSubscription] = useState(run?.subscription ?? "");
  const [copyId, setCopyId] = useState(run?.copy?.id ?? "");
  const [startedOn, setStartedOn] = useState(toDay(run?.startedAt));
  const [finishedOn, setFinishedOn] = useState(toDay(run?.finishedAt));
  const [notes, setNotes] = useState(run?.notes ?? "");
  const [busy, setBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // The button that opened the confirm is gone, so focus moves to its Cancel
  const keepRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (confirmingDelete) keepRef.current?.focus();
  }, [confirmingDelete]);

  const { data: devicesData, error: devicesError } = useQuery<{ platforms: Device[] }>(GET_RUN_DEVICES);
  const { data: releaseData, error: releaseError } = useQuery<{ release: DialogRelease | null }>(GET_RUN_RELEASE, {
    variables: { id: givenReleaseId },
    skip: Boolean(run) || !givenReleaseId,
  });
  const { data: copiesData } = useQuery<{ myCollection: { id: string; product: { name: string; releases: { id: string }[] } }[] | null }>(
    GET_MY_COPIES
  );

  const searching = !run && !givenReleaseId;
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  const { data: gamesData, loading: gamesLoading } = useQuery<{ games: { edges: { node: SearchGame }[] } }>(GET_RUN_GAMES, {
    variables: { search: term },
    skip: !searching || term === "",
  });
  // The picker shows each game's platforms under its title, and nothing for a term still being typed
  const found: (SearchGame & { platform: { name: string } })[] =
    term === "" || search.trim() !== term
      ? []
      : (gamesData?.games.edges ?? []).map(({ node }) => ({
          ...node,
          platform: { name: [...new Set(node.releases.map((r) => r.platform.name))].join(", ") },
        }));

  const release = run?.release ?? releaseData?.release ?? pickedGame?.releases.find((r) => r.id === releaseId);
  const platformId = release?.platform.id;
  const devices = devicesData?.platforms ?? [];
  const compatibility = (device?: Device) => device?.compatibleWith.find((c) => c.platform.id === platformId);
  // The release's own platform and whatever plays it are suggested; any device can be picked
  const suggested = devices.filter((d) => d.id === platformId || compatibility(d));
  const others = devices.filter((d) => !suggested.includes(d));
  const methodFor = (device: string) =>
    device === platformId ? "NATIVE" : (compatibility(devices.find((d) => d.id === device))?.method ?? "");

  const device = deviceId ?? platformId ?? "";
  const how = method ?? (device ? methodFor(device) : "");
  const note = compatibility(devices.find((d) => d.id === device))?.note;
  const copies = (copiesData?.myCollection ?? []).filter((copy) => copy.product.releases.some((r) => r.id === releaseId));
  // A cached run can still name a copy that's since been removed: it reads as none, and saves as none
  const pickedCopyId = copiesData && !copies.some((c) => c.id === copyId) ? "" : copyId;
  const planned = status === "BACKLOG";
  // A new release starts over from its own platform; the old device, method and copy were picked for the old one
  const pickRelease = (id: string) => {
    setReleaseId(id);
    setDeviceId(undefined);
    setMethod(undefined);
    setCopyId("");
  };

  const [createRun] = useMutation<{ createRun: Result & { run: NewRun | null } }>(CREATE_RUN, {
    update: (cache, { data }) => {
      if (data?.createRun.success && data.createRun.run) addNewRun(cache, data.createRun.run);
    },
  });
  const [updateRun] = useMutation<{ updateRun: Result }>(UPDATE_RUN);
  const [deleteRun] = useMutation<{ deleteRun: Result }>(DELETE_RUN, {
    // The run leaves every list that held it
    update: (cache, { data }) => {
      if (!data?.deleteRun.success || !run) return;
      cache.evict({ id: cache.identify({ __typename: "Run", id: run.id }) });
      cache.gc();
    },
  });

  // A failed write shows a toast and leaves the cache as the server last said
  const attempt = async (write: () => Promise<Result | null | undefined>, failure: string) => {
    setBusy(true);
    try {
      const result = await write();
      if (result?.success) return result;
      toast.error(result?.error?.message || failure);
    } catch (error) {
      toast.error((error as Error).message || failure);
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  const save = async () => {
    const fields: RunFields = {
      status,
      deviceId: device || null,
      method: how || null,
      subscription: subscription || null,
      copyId: pickedCopyId || null,
      startedAt: fromDay(startedOn),
      finishedAt: fromDay(finishedOn),
      notes: notes.trim() || null,
    };
    if (run) {
      const saved = await attempt(
        async () => (await updateRun({ variables: { id: run.id, input: fields } })).data?.updateRun,
        "Couldn’t save the run."
      );
      if (saved) onDone(run.id);
    } else if (start) {
      // The page's own start shows its failures
      setBusy(true);
      const startedId = await start(fields).finally(() => setBusy(false));
      if (startedId) onDone(startedId);
    } else {
      const created = await attempt(
        async () => (await createRun({ variables: { input: { releaseId, ...fields } } })).data?.createRun,
        "Couldn’t start a run."
      );
      if (created?.run) onDone(created.run.id);
    }
  };

  const remove = async () => {
    if (!run) return;
    const deleted = await attempt(
      async () => (await deleteRun({ variables: { id: run.id } })).data?.deleteRun,
      "Couldn’t delete the run."
    );
    if (deleted) {
      deletedRef.current = true;
      onDeleted?.();
      onDone();
    }
  };

  // An unknown release id reads as a failure, not an endless load
  const failed = devicesError || releaseError || (releaseData && !releaseData.release);
  const loading = !failed && (!devicesData || (!release && !searching));

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onDone()}>
      <DialogContent
        className="sm:max-w-[560px]"
        finalFocus={() => (deletedRef.current && focusAfterDelete?.current) || true}
      >
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <DialogHeader>
            <DialogTitle>{run ? "Edit run" : "Start a run"}</DialogTitle>
            {release && !searching && (
              <DialogDescription>
                {release.edition.game.title} · {release.platform.name}
              </DialogDescription>
            )}
          </DialogHeader>

          <DialogBody className="flex flex-col gap-5">
            {failed ? (
              <p className="text-sm text-fg-2">Couldn’t load this run’s options. Try again in a moment.</p>
            ) : loading ? (
              <PageSkeleton variant="rows" header={false} count={4} label="Loading the run" />
            ) : (
              <>
                {searching && (
                  <>
                    <GameCombobox
                      label="Game"
                      games={pickedGame ? [pickedGame, ...found.filter((g) => g.id !== pickedGame.id)] : found}
                      excludeIds={pickedGame ? [pickedGame.id] : []}
                      value={pickedGame?.id ?? ""}
                      onChange={(gameId) => {
                        const game = found.find((g) => g.id === gameId) ?? (gameId ? pickedGame : undefined);
                        setPickedGame(game);
                        pickRelease(game?.releases[0]?.id ?? "");
                      }}
                      onSearchChange={setSearch}
                      loading={gamesLoading || search.trim() !== term}
                      placeholder="Search for a game..."
                    />
                    {pickedGame && (
                      <FormField label="Release" htmlFor={`${id}-release`} required>
                        <CatalogSelectField
                          id={`${id}-release`}
                          value={releaseId}
                          required
                          onChange={(event) => pickRelease(event.target.value)}
                        >
                          {pickedGame.releases.length === 0 && <option value="">No releases yet</option>}
                          {pickedGame.releases.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.platform.name} · {r.edition.name}
                            </option>
                          ))}
                        </CatalogSelectField>
                      </FormField>
                    )}
                  </>
                )}

                <FormField label="Status" htmlFor={`${id}-status`}>
                  <CatalogSelectField
                    id={`${id}-status`}
                    value={status}
                    onChange={(event) => setStatus(event.target.value as RunStatus)}
                  >
                    {(Object.keys(RUN_STATUS) as RunStatus[]).map((value) => (
                      <option key={value} value={value}>
                        {RUN_STATUS[value].label}
                      </option>
                    ))}
                  </CatalogSelectField>
                </FormField>

                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField label="Device" htmlFor={`${id}-device`} required={!planned}>
                    <CatalogSelectField
                      id={`${id}-device`}
                      value={device}
                      required={!planned}
                      onChange={(event) => {
                        setDeviceId(event.target.value);
                        setMethod(methodFor(event.target.value));
                      }}
                    >
                      <option value="">{planned ? "None yet" : "Pick a device"}</option>
                      {suggested.length > 0 && (
                        <optgroup label="Plays this release">
                          {suggested.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <optgroup label={suggested.length > 0 ? "Other devices" : "Devices"}>
                        {others.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </optgroup>
                    </CatalogSelectField>
                  </FormField>

                  <FormField label="How you play it" htmlFor={`${id}-method`} required={!planned} hint={note ?? undefined}>
                    <CatalogSelectField
                      id={`${id}-method`}
                      value={how}
                      required={!planned}
                      onChange={(event) => setMethod(event.target.value)}
                    >
                      <option value="">{planned ? "None yet" : "Pick one"}</option>
                      {(Object.keys(PLAY_METHODS) as PlayMethod[]).map((value) => (
                        <option key={value} value={value}>
                          {sentence(PLAY_METHODS[value])}
                        </option>
                      ))}
                    </CatalogSelectField>
                  </FormField>
                </div>

                <FormField label="Subscription" htmlFor={`${id}-subscription`}>
                  <CatalogSelectField
                    id={`${id}-subscription`}
                    value={subscription}
                    onChange={(event) => setSubscription(event.target.value)}
                  >
                    <option value="">None</option>
                    {Object.entries(SUBSCRIPTIONS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </CatalogSelectField>
                </FormField>

                {copies.length > 0 && (
                  <FormField label="Copy" htmlFor={`${id}-copy`}>
                    <CatalogSelectField id={`${id}-copy`} value={pickedCopyId} onChange={(event) => setCopyId(event.target.value)}>
                      <option value="">None</option>
                      {copies.map((copy) => (
                        <option key={copy.id} value={copy.id}>
                          {copy.product.name}
                        </option>
                      ))}
                    </CatalogSelectField>
                  </FormField>
                )}

                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField label="Started" htmlFor={`${id}-started`}>
                    <Input
                      id={`${id}-started`}
                      type="date"
                      value={startedOn}
                      max={finishedOn || undefined}
                      onChange={(event) => setStartedOn(event.target.value)}
                    />
                  </FormField>
                  <FormField label="Finished" htmlFor={`${id}-finished`}>
                    <Input
                      id={`${id}-finished`}
                      type="date"
                      value={finishedOn}
                      min={startedOn || undefined}
                      onChange={(event) => setFinishedOn(event.target.value)}
                    />
                  </FormField>
                </div>

                <FormField label="Notes" htmlFor={`${id}-notes`}>
                  <Textarea
                    id={`${id}-notes`}
                    className="min-h-[88px]"
                    rows={3}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                  />
                </FormField>
              </>
            )}
          </DialogBody>

          <DialogFooter>
            {confirmingDelete ? (
              <>
                <p id={`${id}-confirm`} className="text-sm text-fg-2 sm:mr-auto sm:self-center">
                  Delete this run? Its ticks and logged sessions go with it. This can’t be undone.
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  ref={keepRef}
                  aria-describedby={`${id}-confirm`}
                  disabled={busy}
                  onClick={() => setConfirmingDelete(false)}
                >
                  Cancel
                </Button>
                <Button type="button" variant="destructive" aria-describedby={`${id}-confirm`} loading={busy} onClick={remove}>
                  Delete
                </Button>
              </>
            ) : (
              <>
                {run && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="sm:mr-auto"
                    disabled={busy}
                    onClick={() => setConfirmingDelete(true)}
                  >
                    <Trash2 size={16} />
                    Delete run
                  </Button>
                )}
                <Button type="button" variant="secondary" disabled={busy} onClick={() => onDone()}>
                  Cancel
                </Button>
                <Button type="submit" loading={busy} disabled={Boolean(failed) || loading || !releaseId}>
                  {run ? "Save" : "Start run"}
                </Button>
              </>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

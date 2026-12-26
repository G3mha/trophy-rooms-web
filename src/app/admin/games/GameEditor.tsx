"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@apollo/client";
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { GET_ADMIN_GAME } from "@/graphql/admin_queries";
import {
  CREATE_EDITION,
  DELETE_EDITION,
  DELETE_GAME,
  DELETE_RELEASE,
  RELATE_GAMES,
  SET_RELEASE_DATE,
  UPDATE_EDITION,
  UPDATE_RELEASE,
} from "@/graphql/admin_mutations";
import { Button, CatalogHero, CatalogSelectField, EmptyState, Facts, PageSkeleton, QueryState } from "@/components";
import { AdminConfirmDialog, CoverPreview, GameCloneModal, GameEditModal } from "@/components/admin";
import { AdminFormDialog, useFocusAfterRemove } from "@/components/admin/admin-form-dialog";
import type { AdminGameDetails } from "@/components/admin/GameEditModal";
import { AdminGamePicker, useAdminParams, type PickedGame } from "@/components/admin/game-picker";
import { GAME_TYPES, RELATION_KINDS, fromDateInput, toDateInput } from "@/components/admin/labels";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { gameHref } from "@/lib/links";
import { catalogWrite } from "@/lib/mutation-utils";
import { REGIONS } from "@/lib/product-labels";
import { formatReleaseDate } from "@/lib/utils";

interface Release {
  id: string;
  coverUrl: string | null;
  description: string | null;
  platform: { id: string; name: string };
  releaseDates: { region: string; date: string }[];
}

interface Edition {
  id: string;
  name: string;
  description: string | null;
  isDefault: boolean;
  includedDlcs: { id: string }[];
  releases: Release[];
}

interface AdminGame extends AdminGameDetails {
  slug: string;
  editions: Edition[];
  dlcs: { id: string; name: string }[];
  relations: { id: string; kind: string; fromGame: PickedGame; toGame: PickedGame }[];
}

type Open =
  | { kind: "details" }
  | { kind: "edition"; edition?: Edition }
  | { kind: "releases"; edition: Edition }
  | { kind: "release"; release: Release }
  | { kind: "delete"; what: "game" | "edition" | "release"; id: string; name: string };

const datesOf = (release: Release) =>
  release.releaseDates.map((d) => `${REGIONS[d.region] ?? d.region} ${formatReleaseDate(d.date)}`);

/** One game's details, editions, releases and relations */
export function GameEditor({ id }: { id: string }) {
  const router = useRouter();
  const { href } = useAdminParams();
  const { data, loading, error, refetch } = useQuery<{ game: AdminGame | null }>(GET_ADMIN_GAME, { variables: { id } });
  const game = data?.game;
  const [open, setOpen] = useState<Open>();
  const close = () => setOpen(undefined);
  const [deleteGame, { loading: deletingGame }] = useMutation(DELETE_GAME);
  const [deleteEdition, { loading: deletingEdition }] = useMutation(DELETE_EDITION);
  const [deleteRelease, { loading: deletingRelease }] = useMutation(DELETE_RELEASE);
  const focus = useFocusAfterRemove<HTMLElement>();

  const remove = async (target: Extract<Open, { kind: "delete" }>) => {
    const variables = { id: target.id };
    const write =
      target.what === "game"
        ? deleteGame({ variables })
        : target.what === "edition"
          ? deleteEdition({ variables })
          : deleteRelease({ variables });
    if (!(await catalogWrite(write, `Deleted ${target.name}.`))) return;
    if (target.what !== "game") focus.removed();
    close();
    if (target.what === "game") router.push(href({ game: null }));
    else refetch();
  };

  return (
    <div>
      <Button href={href({ game: null })} variant="ghost" size="sm" className="mb-4 -ml-3">
        <ArrowLeft size={16} />
        Games
      </Button>
      <QueryState
        isLoading={loading && !data}
        skeleton={<PageSkeleton variant="rows" label="Loading game" />}
        error={error}
        errorTitle="Couldn’t load this game"
        errorAction={
          <Button variant="secondary" onClick={() => refetch()}>
            Try again
          </Button>
        }
        isEmpty={!game}
        emptyState={<EmptyState title="Game not found" description="It may have been deleted." />}
      >
        {game && (
          <>
            <CatalogHero
              title={game.title}
              titleMeta={game.type !== "BASE_GAME" ? GAME_TYPES[game.type] : undefined}
            />
            <div className="-mt-2 mb-8 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
              <Button variant="secondary" size="sm" onClick={() => setOpen({ kind: "details" })}>
                <Pencil size={16} />
                Edit details
              </Button>
              {[
                [gameHref(game.slug), "Game page"],
                [`/admin/dlcs?game=${game.id}`, "DLC"],
                [`/admin/trophy-lists?game=${game.id}`, "Trophy lists"],
              ].map(([to, label]) => (
                <Button key={label} href={to} variant="link" size="sm" className="h-auto px-0">
                  {label}
                </Button>
              ))}
              <Button
                variant="ghost"
                size="icon-sm"
                className="ml-auto"
                aria-label={`Delete ${game.title}`}
                onClick={() => setOpen({ kind: "delete", what: "game", id: game.id, name: game.title })}
              >
                <Trash2 size={16} />
              </Button>
            </div>

            <section
              ref={focus.target}
              tabIndex={-1}
              aria-labelledby="editions-heading"
              className="mb-10 outline-none"
            >
              <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
                <h2 id="editions-heading" className="heading-display text-[24px] text-fg">
                  Editions
                </h2>
                <Button variant="secondary" size="sm" onClick={() => setOpen({ kind: "edition" })}>
                  <Plus size={16} />
                  Add edition
                </Button>
              </div>
              <ul className="divide-y divide-line">
                {game.editions.map((edition) => (
                  <li key={edition.id} className="py-4">
                    <div className="flex items-center gap-2">
                      <h3 className="min-w-0 flex-1 text-sm font-medium text-fg">
                        <Facts
                          facts={[edition.name, edition.isDefault && <span className="font-normal text-fg-3">Default</span>]}
                        />
                      </h3>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Add releases to ${edition.name}`}
                        onClick={() => setOpen({ kind: "releases", edition })}
                      >
                        <Plus size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${edition.name}`}
                        onClick={() => setOpen({ kind: "edition", edition })}
                      >
                        <Pencil size={16} />
                      </Button>
                      {!edition.isDefault && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${edition.name}`}
                          onClick={() => setOpen({ kind: "delete", what: "edition", id: edition.id, name: edition.name })}
                        >
                          <Trash2 size={16} />
                        </Button>
                      )}
                    </div>
                    {edition.releases.length === 0 ? (
                      <p className="mt-1 text-[13px] text-fg-3">No releases yet.</p>
                    ) : (
                      <ul className="mt-2 divide-y divide-line pl-4">
                        {edition.releases.map((release) => {
                          const name = `${edition.name} on ${release.platform.name}`;
                          return (
                            <li key={release.id} className="flex items-center gap-2 py-2">
                              <div className="min-w-0 flex-1">
                                <p className="text-sm text-fg">{release.platform.name}</p>
                                {release.releaseDates.length > 0 && (
                                  <p className="text-[13px] tabular-nums text-fg-3">
                                    <Facts facts={datesOf(release)} />
                                  </p>
                                )}
                              </div>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Edit ${name}`}
                                onClick={() => setOpen({ kind: "release", release })}
                              >
                                <Pencil size={16} />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Delete ${name}`}
                                onClick={() => setOpen({ kind: "delete", what: "release", id: release.id, name })}
                              >
                                <Trash2 size={16} />
                              </Button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            <Relations game={game} onChanged={refetch} />

            <GameEditModal gameId={game.id} open={open?.kind === "details"} onOpenChange={(next) => !next && close()} />
            {open?.kind === "releases" && (
              <GameCloneModal
                gameId={game.id}
                gameTitle={game.title}
                editionId={open.edition.id}
                open
                onOpenChange={(next) => !next && close()}
              />
            )}
            {open?.kind === "edition" && (
              <EditionDialog game={game} edition={open.edition} onClose={close} onSaved={refetch} />
            )}
            {open?.kind === "release" && <ReleaseDialog release={open.release} onClose={close} onSaved={refetch} />}
            {open?.kind === "delete" && (
              <AdminConfirmDialog
                open
                onOpenChange={(next) => !next && close()}
                title={`Delete ${open.name}?`}
                description={
                  open.what === "game"
                    ? "Its editions, releases, DLC, trophy lists and relations go with it. The API refuses while players have runs, copies, trophies or other data on it."
                    : open.what === "edition"
                      ? "Its releases go with it. The API refuses while players have runs, copies or trophies on them."
                      : "Its release dates go with it, and products, trophy lists and DLC no longer link it. The API refuses while players have runs, copies or trophies on it."
                }
                confirmLabel={`Delete ${open.what}`}
                loading={deletingGame || deletingEdition || deletingRelease}
                onConfirm={() => remove(open)}
                finalFocus={focus.finalFocus}
              />
            )}
          </>
        )}
      </QueryState>
    </div>
  );
}

function EditionDialog({
  game,
  edition,
  onClose,
  onSaved,
}: {
  game: AdminGame;
  edition?: Edition;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(edition?.name ?? "");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState(edition?.description ?? "");
  const [isDefault, setIsDefault] = useState(edition?.isDefault ?? false);
  const [dlcIds, setDlcIds] = useState(edition?.includedDlcs.map((dlc) => dlc.id) ?? []);
  const [createEdition] = useMutation(CREATE_EDITION);
  const [updateEdition] = useMutation(UPDATE_EDITION);

  const save = async () => {
    const input = { name: name.trim(), description: description.trim() || null, isDefault, includedDlcIds: dlcIds };
    const id = edition
      ? await catalogWrite(updateEdition({ variables: { id: edition.id, input } }), "Edition saved.")
      : await catalogWrite(
          createEdition({ variables: { input: { ...input, gameId: game.id, slug: slug.trim() || null } } }),
          `Added ${input.name}.`,
        );
    if (id) onSaved();
    return Boolean(id);
  };

  return (
    <AdminFormDialog
      title={edition ? `Edit ${edition.name}` : "Add edition"}
      submitLabel={edition ? "Save" : "Add edition"}
      onClose={onClose}
      onSubmit={save}
    >
      <FormField label="Name" htmlFor="edition-name" required>
        <Input id="edition-name" value={name} required onChange={(event) => setName(event.target.value)} />
      </FormField>
      {!edition && (
        <FormField label="Slug" htmlFor="edition-slug" hint="Made from the name when left empty. It can’t change later.">
          <Input id="edition-slug" value={slug} onChange={(event) => setSlug(event.target.value)} />
        </FormField>
      )}
      <FormField label="Description" htmlFor="edition-description">
        <Textarea id="edition-description" value={description} onChange={(event) => setDescription(event.target.value)} />
      </FormField>
      {/* A game always has one default, so the default changes by picking another */}
      {!edition?.isDefault && (
        <label className="flex items-center gap-3 text-sm text-fg">
          <Checkbox checked={isDefault} onCheckedChange={(checked) => setIsDefault(checked)} />
          Make it the default edition
        </label>
      )}
      {game.dlcs.length > 0 && (
        <fieldset className="flex flex-col gap-2.5">
          <legend className="mb-2 text-sm font-medium text-fg">Included DLC</legend>
          {game.dlcs.map((dlc) => (
            <label key={dlc.id} className="flex items-center gap-3 text-sm text-fg">
              <Checkbox
                checked={dlcIds.includes(dlc.id)}
                onCheckedChange={(checked) =>
                  setDlcIds((current) => (checked ? [...current, dlc.id] : current.filter((dlcId) => dlcId !== dlc.id)))
                }
              />
              {dlc.name}
            </label>
          ))}
        </fieldset>
      )}
    </AdminFormDialog>
  );
}

function ReleaseDialog({ release, onClose, onSaved }: { release: Release; onClose: () => void; onSaved: () => void }) {
  const [coverUrl, setCoverUrl] = useState(release.coverUrl ?? "");
  const [description, setDescription] = useState(release.description ?? "");
  const saved = Object.fromEntries(release.releaseDates.map((d) => [d.region, toDateInput(d.date)]));
  const [dates, setDates] = useState<Record<string, string>>(saved);
  const unset = Object.keys(REGIONS).filter((region) => !(region in dates));
  const [newRegion, setNewRegion] = useState("");
  const [updateRelease] = useMutation(UPDATE_RELEASE);
  const [setReleaseDate] = useMutation(SET_RELEASE_DATE);

  const save = async () => {
    const input = { coverUrl: coverUrl.trim() || null, description: description.trim() || null };
    if (input.coverUrl !== release.coverUrl || input.description !== release.description) {
      if (!(await catalogWrite(updateRelease({ variables: { id: release.id, input } })))) return false;
    }
    // A date can be set or moved; the API has no way to remove one
    for (const [region, date] of Object.entries(dates)) {
      if (!date || date === saved[region]) continue;
      const write = setReleaseDate({ variables: { releaseId: release.id, region, date: fromDateInput(date) } });
      if (!(await catalogWrite(write))) {
        onSaved();
        return false;
      }
    }
    toast.success("Release saved.");
    onSaved();
    return true;
  };

  return (
    <AdminFormDialog title={`Edit the ${release.platform.name} release`} onClose={onClose} onSubmit={save}>
      <FormField label="Cover URL" htmlFor="release-cover" hint="Leave empty to use the game’s cover">
        <Input id="release-cover" type="url" value={coverUrl} onChange={(event) => setCoverUrl(event.target.value)} />
      </FormField>
      <CoverPreview url={coverUrl.trim()} alt={`${release.platform.name} cover`} />
      <FormField label="Description" htmlFor="release-description">
        <Textarea id="release-description" value={description} onChange={(event) => setDescription(event.target.value)} />
      </FormField>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-medium text-fg">Release dates</legend>
        {Object.entries(dates).map(([region, date]) => (
          <div key={region} className="flex items-center gap-3">
            <label htmlFor={`release-date-${region}`} className="min-w-0 flex-1 text-sm text-fg">
              {REGIONS[region] ?? region}
            </label>
            <Input
              id={`release-date-${region}`}
              type="date"
              className="w-44"
              value={date}
              required={region in saved}
              onChange={(event) => setDates((current) => ({ ...current, [region]: event.target.value }))}
            />
          </div>
        ))}
        {unset.length > 0 && (
          <div className="flex items-end gap-3">
            <FormField label="Add a region" htmlFor="release-new-region" className="min-w-0 flex-1">
              <CatalogSelectField
                id="release-new-region"
                value={unset.includes(newRegion) ? newRegion : unset[0]}
                onChange={(event) => setNewRegion(event.target.value)}
              >
                {unset.map((region) => (
                  <option key={region} value={region}>
                    {REGIONS[region]}
                  </option>
                ))}
              </CatalogSelectField>
            </FormField>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDates((current) => ({ ...current, [unset.includes(newRegion) ? newRegion : unset[0]]: "" }))}
            >
              Add date
            </Button>
          </div>
        )}
      </fieldset>
    </AdminFormDialog>
  );
}

function Relations({ game, onChanged }: { game: AdminGame; onChanged: () => void }) {
  const [kind, setKind] = useState("REMAKE_OF");
  const [other, setOther] = useState<PickedGame>();
  const [busy, setBusy] = useState(false);
  const [relateGames] = useMutation(RELATE_GAMES);

  const add = async () => {
    setBusy(true);
    const id = await catalogWrite(relateGames({ variables: { from: game.id, kind, to: other!.id } }), "Relation added.");
    setBusy(false);
    if (id) {
      setOther(undefined);
      onChanged();
    }
  };

  return (
    <section aria-labelledby="relations-heading">
      <h2 id="relations-heading" className="heading-display border-b border-line pb-4 text-[24px] text-fg">
        Related games
      </h2>
      {game.relations.length > 0 && (
        <ul className="mb-4 mt-1 divide-y divide-line text-sm">
          {game.relations.map((relation) => (
            <li key={relation.id} className="py-3 text-fg-2">
              <span className="text-fg">{relation.fromGame.title}</span> is {RELATION_KINDS[relation.kind]}{" "}
              <span className="text-fg">{relation.toGame.title}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 grid grid-cols-1 items-end gap-3 sm:grid-cols-[200px_minmax(0,1fr)_auto]">
        <FormField label="This game is" htmlFor="relation-kind">
          <CatalogSelectField id="relation-kind" value={kind} onChange={(event) => setKind(event.target.value)}>
            {Object.entries(RELATION_KINDS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </CatalogSelectField>
        </FormField>
        <AdminGamePicker label="Game" value={other} onChange={setOther} excludeIds={[game.id]} />
        <Button variant="secondary" disabled={!other} loading={busy} onClick={add}>
          Add relation
        </Button>
      </div>
    </section>
  );
}

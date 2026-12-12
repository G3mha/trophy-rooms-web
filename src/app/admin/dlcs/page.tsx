"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@apollo/client";
import { Pencil, Plus, Puzzle, Trash2 } from "lucide-react";
import { GET_ADMIN_GAME } from "@/graphql/admin_queries";
import { CREATE_DLC, DELETE_DLC, UPDATE_DLC } from "@/graphql/admin_mutations";
import { Button, CatalogHero, CatalogSelectField, EmptyState, PageSkeleton, QueryState } from "@/components";
import { AdminConfirmDialog, CoverPreview } from "@/components/admin";
import { AdminFormDialog, useFocusAfterRemove } from "@/components/admin/admin-form-dialog";
import { AdminGamePicker, useAdminParams } from "@/components/admin/game-picker";
import { DLC_TYPES } from "@/components/admin/labels";
import { ReleaseChecklist } from "@/components/admin/release-checklist";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { dlcHref } from "@/lib/links";
import { catalogWrite } from "@/lib/mutation-utils";

interface Dlc {
  id: string;
  name: string;
  type: string;
  description: string | null;
  coverUrl: string | null;
  soldForReleases: { id: string }[];
}

interface Game {
  id: string;
  title: string;
  editions: { name: string; releases: { id: string; platform: { name: string } }[] }[];
  dlcs: Dlc[];
}

// ?game=<id> picks the game whose DLC this shows
export default function AdminDlcsPage() {
  const { params, go } = useAdminParams();
  const gameId = params.get("game");
  const { data, loading, error, refetch } = useQuery<{ game: Game | null }>(GET_ADMIN_GAME, {
    variables: { id: gameId },
    skip: !gameId,
  });
  const game = data?.game;
  const [editing, setEditing] = useState<Dlc | "new">();
  const [deleting, setDeleting] = useState<Dlc>();
  const [deleteDlc, { loading: removing }] = useMutation(DELETE_DLC);
  const focus = useFocusAfterRemove();
  const platformsOf = (dlc: Dlc) =>
    game!.editions
      .flatMap((edition) => edition.releases)
      .filter((release) => dlc.soldForReleases.some((r) => r.id === release.id))
      .map((release) => release.platform.name);

  const remove = async (dlc: Dlc) => {
    if (await catalogWrite(deleteDlc({ variables: { id: dlc.id } }), `Deleted ${dlc.name}.`)) {
      focus.removed();
      setDeleting(undefined);
      refetch();
    }
  };

  return (
    <div>
      <CatalogHero
        title="DLCs and expansions"
        action={
          <Button size="sm" disabled={!game} onClick={() => setEditing("new")}>
            <Plus size={16} />
            Add DLC
          </Button>
        }
      />
      <div className="mb-6 max-w-md">
        <AdminGamePicker
          value={game ? { id: game.id, title: game.title } : undefined}
          onChange={(picked) => go({ game: picked?.id })}
        />
      </div>

      {!gameId ? (
        <EmptyState icon={<Puzzle />} title="Pick a game" description="DLC belongs to a game. Pick one to see its DLC." />
      ) : (
        <div ref={focus.target} tabIndex={-1} className="outline-none">
          <QueryState
            isLoading={loading && !data}
            skeleton={<PageSkeleton variant="rows" label="Loading DLC" header={false} />}
            error={error}
            errorTitle="Couldn’t load this game’s DLC"
            errorAction={
              <Button variant="secondary" onClick={() => refetch()}>
                Try again
              </Button>
            }
            isEmpty={!game?.dlcs.length}
            emptyState={<EmptyState icon={<Puzzle />} title={game ? "No DLC yet" : "Game not found"} />}
          >
            <ul className="divide-y divide-line border-y border-line">
              {game?.dlcs.map((dlc) => (
                <li key={dlc.id} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <Link
                      href={dlcHref(dlc.id)}
                      className="rounded-sm text-sm font-medium text-fg underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                    >
                      {dlc.name}
                    </Link>
                    <p className="text-[13px] text-fg-3">
                      {[DLC_TYPES[dlc.type], [...new Set(platformsOf(dlc))].join(", ")].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon-sm" aria-label={`Edit ${dlc.name}`} onClick={() => setEditing(dlc)}>
                    <Pencil size={16} />
                  </Button>
                  <Button variant="ghost" size="icon-sm" aria-label={`Delete ${dlc.name}`} onClick={() => setDeleting(dlc)}>
                    <Trash2 size={16} />
                  </Button>
                </li>
              ))}
            </ul>
          </QueryState>
        </div>
      )}

      {editing && game && (
        <DlcDialog game={game} dlc={editing === "new" ? undefined : editing} onClose={() => setEditing(undefined)} onSaved={refetch} />
      )}
      {deleting && (
        <AdminConfirmDialog
          open
          onOpenChange={(open) => !open && setDeleting(undefined)}
          title={`Delete ${deleting.name}?`}
          description="Its trophy lists go with it. The API refuses while players have ticks, copies or buylist items that depend on it."
          confirmLabel="Delete DLC"
          loading={removing}
          onConfirm={() => remove(deleting)}
          finalFocus={focus.finalFocus}
        />
      )}
    </div>
  );
}

function DlcDialog({ game, dlc, onClose, onSaved }: { game: Game; dlc?: Dlc; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(dlc?.name ?? "");
  const [slug, setSlug] = useState("");
  const [type, setType] = useState(dlc?.type ?? "DLC");
  const [description, setDescription] = useState(dlc?.description ?? "");
  const [coverUrl, setCoverUrl] = useState(dlc?.coverUrl ?? "");
  const [releaseIds, setReleaseIds] = useState(dlc?.soldForReleases.map((release) => release.id) ?? []);
  const [createDlc] = useMutation(CREATE_DLC);
  const [updateDlc] = useMutation(UPDATE_DLC);

  const save = async () => {
    const input = {
      name: name.trim(),
      type,
      description: description.trim() || null,
      coverUrl: coverUrl.trim() || null,
      releaseIds,
    };
    const id = dlc
      ? await catalogWrite(updateDlc({ variables: { id: dlc.id, input } }), "DLC saved.")
      : await catalogWrite(
          createDlc({ variables: { input: { ...input, gameId: game.id, slug: slug.trim() || null } } }),
          `Added ${input.name}.`,
        );
    if (id) onSaved();
    return Boolean(id);
  };

  return (
    <AdminFormDialog title={dlc ? `Edit ${dlc.name}` : `Add DLC to ${game.title}`} submitLabel={dlc ? "Save" : "Add DLC"} onClose={onClose} onSubmit={save}>
      <FormField label="Name" htmlFor="dlc-name" required>
        <Input id="dlc-name" value={name} required onChange={(event) => setName(event.target.value)} />
      </FormField>
      {!dlc && (
        <FormField label="Slug" htmlFor="dlc-slug" hint="Made from the name when left empty. It can’t change later.">
          <Input id="dlc-slug" value={slug} onChange={(event) => setSlug(event.target.value)} />
        </FormField>
      )}
      <FormField label="Type" htmlFor="dlc-type">
        <CatalogSelectField id="dlc-type" value={type} onChange={(event) => setType(event.target.value)}>
          {Object.entries(DLC_TYPES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </CatalogSelectField>
      </FormField>
      <FormField label="Description" htmlFor="dlc-description">
        <Textarea id="dlc-description" value={description} onChange={(event) => setDescription(event.target.value)} />
      </FormField>
      <FormField label="Cover URL" htmlFor="dlc-cover">
        <Input id="dlc-cover" type="url" value={coverUrl} onChange={(event) => setCoverUrl(event.target.value)} />
      </FormField>
      <CoverPreview url={coverUrl.trim()} alt={`${name || "DLC"} cover`} />
      <ReleaseChecklist legend="Sold for" editions={game.editions} value={releaseIds} onChange={setReleaseIds} />
    </AdminFormDialog>
  );
}

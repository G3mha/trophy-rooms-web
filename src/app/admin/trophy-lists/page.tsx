"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@apollo/client";
import { ListChecks, Pencil, Plus, Trash2, Trophy } from "lucide-react";
import { GET_ACHIEVEMENT_SETS_ADMIN, GET_ADMIN_GAME } from "@/graphql/admin_queries";
import { CREATE_ACHIEVEMENT_SET, DELETE_ACHIEVEMENT_SET, UPDATE_ACHIEVEMENT_SET } from "@/graphql/admin_mutations";
import { GET_ME } from "@/graphql/queries";
import {
  Button,
  CatalogHero,
  CatalogSearchField,
  CatalogSelectField,
  EmptyState,
  PageSkeleton,
  QueryState,
  Skeleton,
} from "@/components";
import { AdminConfirmDialog } from "@/components/admin";
import { AdminFormDialog, useFocusAfterRemove } from "@/components/admin/admin-form-dialog";
import { AdminGamePicker, useAdminParams, type PickedGame } from "@/components/admin/game-picker";
import { LIST_TYPES } from "@/components/admin/labels";
import { ReleaseChecklist } from "@/components/admin/release-checklist";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { catalogWrite } from "@/lib/mutation-utils";

// GET_ACHIEVEMENT_SETS_ADMIN's page size, $first's default
const PAGE = 50;

interface List {
  id: string;
  title: string;
  type: string;
  visibility: string;
  achievementCount: number;
  game: PickedGame;
  dlc: { id: string; name: string } | null;
  releases: { id: string }[];
}

interface GameParts {
  id: string;
  title: string;
  editions: { name: string; releases: { id: string; platform: { name: string } }[] }[];
  dlcs: { id: string; name: string }[];
}

// ?game=<id> shows one game's lists; ?search= starts the title search
export default function AdminTrophyListsPage() {
  const { params, go } = useAdminParams();
  const gameId = params.get("game");
  const [search, setSearch] = useState(params.get("search") ?? "");
  const [term, setTerm] = useState(search.trim());
  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  // How many the last "Load more" brought, and on which list; a short page means
  // there's no more. Anything that starts the list over (a retry or a write) clears it.
  const [lastPage, setLastPage] = useState<{ list: string; size: number }>();
  const listKey = `${gameId}|${term}`;

  const { data: gameData } = useQuery<{ game: GameParts | null }>(GET_ADMIN_GAME, {
    variables: { id: gameId },
    skip: !gameId,
  });
  const game = gameData?.game ?? undefined;
  const { data, loading, error, refetch, fetchMore } = useQuery<{ achievementSets: List[] }>(GET_ACHIEVEMENT_SETS_ADMIN, {
    variables: { gameId: gameId || undefined, search: term || undefined },
    // Keeps "Load more" busy while a page loads, so a double click can't fetch it twice
    notifyOnNetworkStatusChange: true,
  });
  const lists = data?.achievementSets ?? [];
  const hasMore = lists.length > 0 && (lastPage?.list === listKey ? lastPage.size === PAGE : lists.length % PAGE === 0);
  const refresh = () => {
    setLastPage(undefined);
    refetch();
  };
  const { data: meData } = useQuery<{ me: { role: string } | null }>(GET_ME);
  const isAdmin = meData?.me?.role === "ADMIN";

  const [editing, setEditing] = useState<List | "new">();
  const [deleting, setDeleting] = useState<List>();
  const [deleteList, { loading: removing }] = useMutation(DELETE_ACHIEVEMENT_SET);
  const focus = useFocusAfterRemove();

  const loadMore = async () => {
    const { data: page } = await fetchMore({ variables: { after: lists.at(-1)!.id } });
    setLastPage({ list: listKey, size: page.achievementSets.length });
  };
  const remove = async (list: List) => {
    if (await catalogWrite(deleteList({ variables: { id: list.id } }), `Deleted ${list.title}.`)) {
      focus.removed();
      setDeleting(undefined);
      refresh();
    }
  };

  return (
    <div>
      <CatalogHero
        title="Trophy lists"
        action={
          <Button size="sm" onClick={() => setEditing("new")}>
            <Plus size={16} />
            Add list
          </Button>
        }
      />
      <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="list-search" className="text-sm font-medium text-fg">
            Title
          </label>
          <CatalogSearchField
            id="list-search"
            placeholder="Search by title..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <AdminGamePicker value={game} onChange={(picked) => go({ game: picked?.id })} />
      </div>

      <div ref={focus.target} tabIndex={-1} className="outline-none">
        <QueryState
          isLoading={loading && !data}
          skeleton={<PageSkeleton variant="rows" label="Loading trophy lists" header={false} />}
          error={error}
          errorTitle="Couldn’t load the trophy lists"
          errorAction={
            <Button variant="secondary" onClick={refresh}>
              Try again
            </Button>
          }
          isEmpty={lists.length === 0}
          emptyState={
            <EmptyState
              icon={<Trophy />}
              title={term || gameId ? "No lists match" : "No trophy lists yet"}
              action={
                term || gameId ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSearch("");
                      go({ game: null, search: null });
                    }}
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          }
        >
          <ul className="divide-y divide-line border-y border-line">
            {lists.map((list) => (
              <li key={list.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-fg">{list.title}</p>
                  <p className="text-[13px] text-fg-3">
                    {[
                      list.game.title,
                      list.dlc?.name,
                      LIST_TYPES[list.type],
                      list.visibility === "PRIVATE" && "Private",
                      `${list.achievementCount} ${list.achievementCount === 1 ? "trophy" : "trophies"}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <Button
                  href={`/admin/trophies?game=${list.game.id}&list=${list.id}`}
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Trophies in ${list.title}`}
                >
                  <ListChecks size={16} />
                </Button>
                <Button variant="ghost" size="icon-sm" aria-label={`Edit ${list.title}`} onClick={() => setEditing(list)}>
                  <Pencil size={16} />
                </Button>
                <Button variant="ghost" size="icon-sm" aria-label={`Delete ${list.title}`} onClick={() => setDeleting(list)}>
                  <Trash2 size={16} />
                </Button>
              </li>
            ))}
          </ul>
          {hasMore && (
            <div className="mt-8 flex justify-center">
              <Button variant="secondary" loading={loading} onClick={loadMore}>
                Load more
              </Button>
            </div>
          )}
        </QueryState>
      </div>

      {editing && (
        <ListDialog
          list={editing === "new" ? undefined : editing}
          game={editing === "new" ? game : editing.game}
          isAdmin={isAdmin}
          onClose={() => setEditing(undefined)}
          onSaved={refresh}
        />
      )}
      {deleting && (
        <AdminConfirmDialog
          open
          onOpenChange={(open) => !open && setDeleting(undefined)}
          title={`Delete ${deleting.title}?`}
          description="Its trophies and every tick of them go with it, and trophies on its releases are settled again."
          confirmLabel="Delete list"
          loading={removing}
          onConfirm={() => remove(deleting)}
          finalFocus={focus.finalFocus}
        />
      )}
    </div>
  );
}

function ListDialog({
  list,
  game: startGame,
  isAdmin,
  onClose,
  onSaved,
}: {
  list?: List;
  game?: PickedGame;
  isAdmin: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [game, setGame] = useState(startGame);
  const { data } = useQuery<{ game: GameParts | null }>(GET_ADMIN_GAME, { variables: { id: game?.id }, skip: !game });
  const parts = data?.game;
  const [title, setTitle] = useState(list?.title ?? "");
  const [type, setType] = useState(list?.type ?? "OFFICIAL");
  const [visibility, setVisibility] = useState(list?.visibility ?? "PRIVATE");
  const saved = list?.releases.map((release) => release.id) ?? [];
  const [releaseIds, setReleaseIds] = useState(saved);
  const [dlcId, setDlcId] = useState("");
  // The API refuses a new type for a private list
  const privateList = list?.visibility === "PRIVATE";
  const [createList] = useMutation(CREATE_ACHIEVEMENT_SET);
  const [updateList] = useMutation(UPDATE_ACHIEVEMENT_SET);

  const save = async () => {
    if (!list) {
      const input = {
        gameId: game!.id,
        title: title.trim(),
        type,
        visibility: type === "CUSTOM" ? visibility : undefined,
        releaseIds,
        dlcId: dlcId || null,
      };
      const id = await catalogWrite(createList({ variables: { input } }), `Added ${input.title}.`);
      if (id) onSaved();
      return Boolean(id);
    }
    // Each field goes only when it changed: a type change is for admins, and new releases settle trophies
    const input = {
      title: title.trim(),
      ...(type !== list.type ? { type } : {}),
      ...(type === "CUSTOM" && visibility !== list.visibility ? { visibility } : {}),
      ...(releaseIds.length !== saved.length || releaseIds.some((id) => !saved.includes(id)) ? { releaseIds } : {}),
    };
    const id = await catalogWrite(updateList({ variables: { id: list.id, input } }), "List saved.");
    if (id) onSaved();
    return Boolean(id);
  };

  return (
    <AdminFormDialog
      title={list ? `Edit ${list.title}` : "Add trophy list"}
      submitLabel={list ? "Save" : "Add list"}
      submitDisabled={!game}
      onClose={onClose}
      onSubmit={save}
    >
      {!list && (
        <AdminGamePicker
          value={game}
          onChange={(picked) => {
            setGame(picked);
            setReleaseIds([]);
            setDlcId("");
          }}
        />
      )}
      <FormField label="Title" htmlFor="list-title" required>
        <Input id="list-title" value={title} required onChange={(event) => setTitle(event.target.value)} />
      </FormField>
      {/* Only admins can change a list's type once it's made */}
      {(!list || isAdmin) && (
        <FormField
          label="Type"
          htmlFor="list-type"
          hint={privateList ? "A private list’s type can’t change until its owner publishes it." : undefined}
        >
          <CatalogSelectField
            id="list-type"
            value={type}
            disabled={privateList}
            onChange={(event) => setType(event.target.value)}
          >
            {Object.entries(LIST_TYPES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </CatalogSelectField>
        </FormField>
      )}
      {type === "CUSTOM" && (
        <FormField label="Visibility" htmlFor="list-visibility">
          <CatalogSelectField id="list-visibility" value={visibility} onChange={(event) => setVisibility(event.target.value)}>
            <option value="PRIVATE">Private</option>
            <option value="PUBLIC">Public</option>
          </CatalogSelectField>
        </FormField>
      )}
      {game &&
        (parts ? (
          <>
            <ReleaseChecklist legend="Releases it covers" editions={parts.editions} value={releaseIds} onChange={setReleaseIds} />
            {/* A list's DLC is set when it's made */}
            {!list && parts.dlcs.length > 0 && (
              <FormField label="DLC" htmlFor="list-dlc" hint="Leave empty for the base game’s list">
                <CatalogSelectField id="list-dlc" value={dlcId} onChange={(event) => setDlcId(event.target.value)}>
                  <option value="">None</option>
                  {parts.dlcs.map((dlc) => (
                    <option key={dlc.id} value={dlc.id}>
                      {dlc.name}
                    </option>
                  ))}
                </CatalogSelectField>
              </FormField>
            )}
          </>
        ) : (
          <Skeleton className="h-24 w-full" />
        ))}
    </AdminFormDialog>
  );
}

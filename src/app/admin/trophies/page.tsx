"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client";
import { Pencil, Plus, Star, Trash2 } from "lucide-react";
import { GET_ADMIN_GAME_TROPHIES } from "@/graphql/admin_queries";
import { CREATE_ACHIEVEMENT, DELETE_ACHIEVEMENT, UPDATE_ACHIEVEMENT } from "@/graphql/admin_mutations";
import { AppImage, Button, CatalogHero, CatalogSelectField, EmptyState, PageSkeleton, QueryState } from "@/components";
import { TIER_STYLES, type AchievementTier } from "@/components/AchievementCard";
import { AdminConfirmDialog } from "@/components/admin";
import { AdminFormDialog, useFocusAfterRemove } from "@/components/admin/admin-form-dialog";
import { AdminGamePicker, useAdminParams } from "@/components/admin/game-picker";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { catalogWrite } from "@/lib/mutation-utils";
import { cn } from "@/lib/utils";

interface Achievement {
  id: string;
  title: string;
  description: string | null;
  iconUrl: string | null;
  tier: AchievementTier;
}

interface Game {
  id: string;
  title: string;
  achievementSets: { id: string; title: string; achievements: Achievement[] }[];
}

// ?game=<id> picks the game, ?list=<id> one of its trophy lists
export default function AdminTrophiesPage() {
  const { params, go } = useAdminParams();
  const gameId = params.get("game");
  const { data, loading, error, refetch } = useQuery<{ game: Game | null }>(GET_ADMIN_GAME_TROPHIES, {
    variables: { id: gameId },
    skip: !gameId,
  });
  const game = data?.game;
  const list = game?.achievementSets.find((set) => set.id === params.get("list")) ?? game?.achievementSets[0];
  const [editing, setEditing] = useState<Achievement | "new">();
  const [deleting, setDeleting] = useState<Achievement>();
  const [deleteAchievement, { loading: removing }] = useMutation(DELETE_ACHIEVEMENT);
  const focus = useFocusAfterRemove();

  const remove = async (achievement: Achievement) => {
    if (await catalogWrite(deleteAchievement({ variables: { id: achievement.id } }), `Deleted ${achievement.title}.`)) {
      focus.removed();
      setDeleting(undefined);
      refetch();
    }
  };

  return (
    <div>
      <CatalogHero
        title="Trophies"
        titleMeta={
          list?.achievements.length
            ? `${list.achievements.length} ${list.achievements.length === 1 ? "trophy" : "trophies"}`
            : undefined
        }
        action={
          <Button size="sm" disabled={!list} onClick={() => setEditing("new")}>
            <Plus size={16} />
            Add trophy
          </Button>
        }
      />
      <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-2">
        <AdminGamePicker
          value={game ? { id: game.id, title: game.title } : undefined}
          onChange={(picked) => go({ game: picked?.id, list: null })}
        />
        {game && game.achievementSets.length > 0 && (
          <FormField label="Trophy list" htmlFor="trophies-list">
            <CatalogSelectField id="trophies-list" value={list?.id} onChange={(event) => go({ list: event.target.value })}>
              {game.achievementSets.map((set) => (
                <option key={set.id} value={set.id}>
                  {set.title}
                </option>
              ))}
            </CatalogSelectField>
          </FormField>
        )}
      </div>

      {!gameId ? (
        <EmptyState icon={<Star />} title="Pick a game" description="Trophies sit in a game’s lists. Pick a game to see them." />
      ) : (
        <div ref={focus.target} tabIndex={-1} className="outline-none">
          <QueryState
            isLoading={loading && !data}
            skeleton={<PageSkeleton variant="rows" label="Loading trophies" header={false} />}
            error={error}
            errorTitle="Couldn’t load this game’s trophies"
            errorAction={
              <Button variant="secondary" onClick={() => refetch()}>
                Try again
              </Button>
            }
            isEmpty={!list?.achievements.length}
            emptyState={
              !game ? (
                <EmptyState icon={<Star />} title="Game not found" />
              ) : !list ? (
                <EmptyState
                  icon={<Star />}
                  title="No trophy lists yet"
                  action={<Button href={`/admin/trophy-lists?game=${game.id}`}>Add a list</Button>}
                />
              ) : (
                <EmptyState icon={<Star />} title="No trophies in this list yet" />
              )
            }
          >
            <ul className="divide-y divide-line border-y border-line">
              {list?.achievements.map((achievement) => {
                const tier = TIER_STYLES[achievement.tier] ?? TIER_STYLES.BRONZE;
                return (
                  <li key={achievement.id} className="flex items-center gap-3 py-3">
                    <div className={cn("size-10 shrink-0 rounded-sm p-0.5 ring-1 ring-inset", tier.ring)}>
                      {achievement.iconUrl && (
                        <AppImage src={achievement.iconUrl} alt="" className="size-full rounded-[2px] object-cover" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-fg">{achievement.title}</p>
                      <p className={cn("text-[11px] font-semibold uppercase tracking-[0.1em]", tier.text)}>{tier.label}</p>
                      {achievement.description && (
                        <p className="line-clamp-2 text-[13px] text-fg-3">{achievement.description}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit ${achievement.title}`}
                      onClick={() => setEditing(achievement)}
                    >
                      <Pencil size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${achievement.title}`}
                      onClick={() => setDeleting(achievement)}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </li>
                );
              })}
            </ul>
          </QueryState>
        </div>
      )}

      {editing && list && (
        <TrophyDialog
          listId={list.id}
          achievement={editing === "new" ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSaved={refetch}
        />
      )}
      {deleting && (
        <AdminConfirmDialog
          open
          onOpenChange={(open) => !open && setDeleting(undefined)}
          title={`Delete ${deleting.title}?`}
          description="Every tick of it goes with it, and trophies on the list’s releases are settled again."
          confirmLabel="Delete trophy"
          loading={removing}
          onConfirm={() => remove(deleting)}
          finalFocus={focus.finalFocus}
        />
      )}
    </div>
  );
}

function TrophyDialog({
  listId,
  achievement,
  onClose,
  onSaved,
}: {
  listId: string;
  achievement?: Achievement;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(achievement?.title ?? "");
  const [description, setDescription] = useState(achievement?.description ?? "");
  const [iconUrl, setIconUrl] = useState(achievement?.iconUrl ?? "");
  const [tier, setTier] = useState<AchievementTier>(achievement?.tier ?? "BRONZE");
  const [createAchievement] = useMutation(CREATE_ACHIEVEMENT);
  const [updateAchievement] = useMutation(UPDATE_ACHIEVEMENT);

  const save = async () => {
    const input = { title: title.trim(), description: description.trim() || null, iconUrl: iconUrl.trim() || null, tier };
    const id = achievement
      ? await catalogWrite(updateAchievement({ variables: { id: achievement.id, input } }), "Trophy saved.")
      : await catalogWrite(
          createAchievement({ variables: { input: { ...input, achievementSetId: listId } } }),
          `Added ${input.title}.`,
        );
    if (id) onSaved();
    return Boolean(id);
  };

  return (
    <AdminFormDialog
      title={achievement ? `Edit ${achievement.title}` : "Add trophy"}
      submitLabel={achievement ? "Save" : "Add trophy"}
      onClose={onClose}
      onSubmit={save}
    >
      <FormField label="Title" htmlFor="trophy-title" required>
        <Input id="trophy-title" value={title} required onChange={(event) => setTitle(event.target.value)} />
      </FormField>
      <FormField label="Tier" htmlFor="trophy-tier">
        <CatalogSelectField id="trophy-tier" value={tier} onChange={(event) => setTier(event.target.value as AchievementTier)}>
          {Object.entries(TIER_STYLES).map(([value, style]) => (
            <option key={value} value={value}>
              {style.label}
            </option>
          ))}
        </CatalogSelectField>
      </FormField>
      <FormField label="Description" htmlFor="trophy-description">
        <Textarea id="trophy-description" value={description} onChange={(event) => setDescription(event.target.value)} />
      </FormField>
      <FormField label="Icon URL" htmlFor="trophy-icon">
        <Input id="trophy-icon" type="url" value={iconUrl} onChange={(event) => setIconUrl(event.target.value)} />
      </FormField>
    </AdminFormDialog>
  );
}

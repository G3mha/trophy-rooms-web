"use client";

import { useState } from "react";
import { useApolloClient, useMutation, useQuery } from "@apollo/client";
import { toast } from "sonner";
import { GET_ADMIN_GAME } from "@/graphql/admin_queries";
import { CREATE_GAME, CREATE_RELEASE, UPDATE_GAME } from "@/graphql/admin_mutations";
import { GET_CATALOG_PLATFORMS } from "@/graphql/queries";
import { CatalogSelectField } from "@/components/CatalogFilterPanel";
import { Skeleton } from "@/components/Skeleton";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PlatformPicker } from "@/components/ui/platform-picker";
import { Textarea } from "@/components/ui/textarea";
import { catalogWrite } from "@/lib/mutation-utils";
import { AdminFormDialog } from "./admin-form-dialog";
import { CoverPreview } from "./cover-preview";
import { GAME_TYPES, fromDateInput, toDateInput } from "./labels";

/** A game as GET_ADMIN_GAME reads it, the fields this form edits */
export interface AdminGameDetails {
  id: string;
  title: string;
  type: string;
  description: string | null;
  coverUrl: string | null;
  developer: string | null;
  publisher: string | null;
  genre: string | null;
  firstReleaseDate: string | null;
}

interface GameEditModalProps {
  /** Leave out to add a game, with a release on each platform picked */
  gameId?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Runs with the game's id once it's saved */
  onSuccess?: (id: string) => void;
}

/** Adds a game, or edits one game's details */
export function GameEditModal({ gameId, open, onOpenChange, onSuccess }: GameEditModalProps) {
  const { data, error } = useQuery<{ game: AdminGameDetails | null }>(GET_ADMIN_GAME, {
    variables: { id: gameId },
    skip: !open || !gameId,
  });
  if (!open) return null;
  const close = () => onOpenChange(false);
  if (gameId && !data?.game) {
    return (
      <Dialog open onOpenChange={(next) => !next && close()}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Edit game</DialogTitle>
          </DialogHeader>
          <DialogBody>
            {error || data ? (
              <p className="text-sm text-destructive">{error?.message ?? "This game no longer exists."}</p>
            ) : (
              <Skeleton className="h-64 w-full" />
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
    );
  }
  return <GameForm game={data?.game ?? undefined} onClose={close} onSaved={onSuccess} />;
}

function GameForm({ game, onClose, onSaved }: { game?: AdminGameDetails; onClose: () => void; onSaved?: (id: string) => void }) {
  const client = useApolloClient();
  const [title, setTitle] = useState(game?.title ?? "");
  const [slug, setSlug] = useState("");
  const [type, setType] = useState(game?.type ?? "BASE_GAME");
  const [description, setDescription] = useState(game?.description ?? "");
  const [coverUrl, setCoverUrl] = useState(game?.coverUrl ?? "");
  const [developer, setDeveloper] = useState(game?.developer ?? "");
  const [publisher, setPublisher] = useState(game?.publisher ?? "");
  const [genre, setGenre] = useState(game?.genre ?? "");
  const [released, setReleased] = useState(toDateInput(game?.firstReleaseDate));
  const [platformIds, setPlatformIds] = useState<Set<string>>(new Set());
  const { data: platformsData } = useQuery<{ platforms: { id: string; name: string; hasReleases: boolean }[] }>(
    GET_CATALOG_PLATFORMS,
    { skip: Boolean(game) },
  );
  // Devices that only play other platforms' games can't hold a release
  const platforms = (platformsData?.platforms ?? []).filter((platform) => platform.hasReleases);
  const [createGame] = useMutation(CREATE_GAME);
  const [updateGame] = useMutation(UPDATE_GAME);
  const [createRelease] = useMutation(CREATE_RELEASE);

  const details = {
    title: title.trim(),
    type,
    description: description.trim() || null,
    coverUrl: coverUrl.trim() || null,
    developer: developer.trim() || null,
    publisher: publisher.trim() || null,
    genre: genre.trim() || null,
    firstReleaseDate: fromDateInput(released),
  };

  const save = async () => {
    if (game) {
      const id = await catalogWrite(updateGame({ variables: { id: game.id, input: details } }), "Game saved.");
      if (!id) return false;
      // The page behind shows the game too: the admin editor or its own page
      await client.refetchQueries({ include: "active" }).catch(() => {});
      onSaved?.(id);
      return true;
    }

    const id = await catalogWrite(createGame({ variables: { input: { ...details, slug: slug.trim() || null } } }));
    if (!id) return false;
    // A new game starts with a default edition, which holds the releases
    const editionId = await client
      .query<{ game: { editions: { id: string; isDefault: boolean }[] } | null }>({
        query: GET_ADMIN_GAME,
        variables: { id },
        fetchPolicy: "network-only",
      })
      .then(({ data }) => data.game?.editions.find((edition) => edition.isDefault)?.id)
      .catch(() => undefined);
    let made = 0;
    for (const platformId of editionId ? platformIds : []) {
      if (await catalogWrite(createRelease({ variables: { input: { editionId, platformId } } }))) made += 1;
    }
    if (made < platformIds.size) {
      toast.error(`${details.title} was added, but not every release. Add the rest from its editions.`);
    } else {
      toast.success(`Added ${details.title} with ${made} ${made === 1 ? "release" : "releases"}.`);
    }
    onSaved?.(id);
    return true;
  };

  return (
    <AdminFormDialog
      title={game ? `Edit ${game.title}` : "Add game"}
      submitLabel={game ? "Save" : "Add game"}
      submitDisabled={!game && platformIds.size === 0}
      onClose={onClose}
      onSubmit={save}
    >
      <FormField label="Title" htmlFor="game-title" required>
        <Input id="game-title" value={title} required onChange={(event) => setTitle(event.target.value)} />
      </FormField>
      {!game && (
        <FormField label="Slug" htmlFor="game-slug" hint="Made from the title when left empty. It can’t change later.">
          <Input id="game-slug" value={slug} onChange={(event) => setSlug(event.target.value)} />
        </FormField>
      )}
      <FormField label="Type" htmlFor="game-type">
        <CatalogSelectField id="game-type" value={type} onChange={(event) => setType(event.target.value)}>
          {Object.entries(GAME_TYPES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </CatalogSelectField>
      </FormField>
      {!game && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 flex items-center gap-1.5 text-sm font-medium text-fg">
            Platforms
            <span className="text-fg-2" aria-hidden="true">
              *
            </span>
          </legend>
          <p className="text-[13px] text-fg-3">Each one gets a release in the game’s default edition.</p>
          <PlatformPicker
            platforms={platforms}
            selectedIds={platformIds}
            onToggle={(platformId) =>
              setPlatformIds((current) => {
                const next = new Set(current);
                if (!next.delete(platformId)) next.add(platformId);
                return next;
              })
            }
          />
        </fieldset>
      )}
      <FormField label="Description" htmlFor="game-description">
        <Textarea id="game-description" value={description} onChange={(event) => setDescription(event.target.value)} />
      </FormField>
      <FormField label="Cover URL" htmlFor="game-cover">
        <Input id="game-cover" type="url" value={coverUrl} onChange={(event) => setCoverUrl(event.target.value)} />
      </FormField>
      <CoverPreview url={coverUrl.trim()} alt={`${title || "Game"} cover`} />
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Developer" htmlFor="game-developer">
          <Input id="game-developer" value={developer} onChange={(event) => setDeveloper(event.target.value)} />
        </FormField>
        <FormField label="Publisher" htmlFor="game-publisher">
          <Input id="game-publisher" value={publisher} onChange={(event) => setPublisher(event.target.value)} />
        </FormField>
        <FormField label="Genre" htmlFor="game-genre">
          <Input id="game-genre" value={genre} onChange={(event) => setGenre(event.target.value)} />
        </FormField>
        <FormField label="First released" htmlFor="game-released">
          <Input id="game-released" type="date" value={released} onChange={(event) => setReleased(event.target.value)} />
        </FormField>
      </div>
    </AdminFormDialog>
  );
}

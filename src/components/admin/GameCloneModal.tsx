"use client";

import { useState } from "react";
import { useApolloClient, useMutation, useQuery } from "@apollo/client";
import { toast } from "sonner";
import { GET_ADMIN_GAME } from "@/graphql/admin_queries";
import { CREATE_RELEASE } from "@/graphql/admin_mutations";
import { GET_CATALOG_PLATFORMS } from "@/graphql/queries";
import { CatalogSelectField } from "@/components/CatalogFilterPanel";
import { Skeleton } from "@/components/Skeleton";
import { FormField } from "@/components/ui/form-field";
import { PlatformPicker } from "@/components/ui/platform-picker";
import { catalogWrite } from "@/lib/mutation-utils";
import { AdminFormDialog } from "./admin-form-dialog";

interface Edition {
  id: string;
  name: string;
  isDefault: boolean;
  releases: { platform: { id: string } }[];
}

interface GameCloneModalProps {
  gameId: string;
  gameTitle: string;
  /** The edition the new releases join; the game's default edition when left out */
  editionId?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

/** Adds releases of a game on more platforms. A trophy list covers them once it links them. */
export function GameCloneModal({ gameId, gameTitle, editionId, open, onOpenChange, onSuccess }: GameCloneModalProps) {
  const client = useApolloClient();
  const { data } = useQuery<{ game: { editions: Edition[] } | null }>(GET_ADMIN_GAME, {
    variables: { id: gameId },
    skip: !open,
  });
  const { data: platformsData } = useQuery<{ platforms: { id: string; name: string; hasReleases: boolean }[] }>(
    GET_CATALOG_PLATFORMS,
    { skip: !open },
  );
  const [picked, setPicked] = useState(editionId);
  const [platformIds, setPlatformIds] = useState<Set<string>>(new Set());
  const [createRelease] = useMutation(CREATE_RELEASE);
  if (!open) return null;

  const editions = data?.game?.editions;
  const edition = editions?.find((e) => e.id === picked) ?? editions?.find((e) => e.isDefault);
  // An edition has one release per platform
  const taken = edition?.releases.map((release) => release.platform.id) ?? [];
  const platforms = (platformsData?.platforms ?? []).filter((platform) => platform.hasReleases);
  const close = () => {
    setPlatformIds(new Set());
    onOpenChange(false);
  };

  const save = async () => {
    const made: string[] = [];
    for (const platformId of platformIds) {
      if (await catalogWrite(createRelease({ variables: { input: { editionId: edition!.id, platformId } } }))) {
        made.push(platformId);
      }
    }
    if (made.length === 0) return false;
    toast.success(`Added ${made.length} ${made.length === 1 ? "release" : "releases"} of ${gameTitle}.`);
    // What's left picked is what failed, so trying again doesn't repeat the rest
    setPlatformIds((current) => new Set([...current].filter((platformId) => !made.includes(platformId))));
    await client.refetchQueries({ include: "active" }).catch(() => {});
    onSuccess?.();
    return made.length === platformIds.size;
  };

  return (
    <AdminFormDialog
      title={`Add releases of ${gameTitle}`}
      submitLabel="Add releases"
      submitDisabled={!edition || platformIds.size === 0}
      onClose={close}
      onSubmit={save}
    >
      {!editions ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <>
          {editions.length > 1 && (
            <FormField label="Edition" htmlFor="release-edition">
              <CatalogSelectField
                id="release-edition"
                value={edition?.id}
                onChange={(event) => {
                  setPicked(event.target.value);
                  setPlatformIds(new Set());
                }}
              >
                {editions.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </CatalogSelectField>
            </FormField>
          )}
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium text-fg">Platforms</legend>
            <PlatformPicker
              platforms={platforms}
              excludeIds={taken}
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
        </>
      )}
    </AdminFormDialog>
  );
}

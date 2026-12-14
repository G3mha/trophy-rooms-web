"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@apollo/client";
import { toast } from "sonner";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getMutationMessage } from "@/lib/mutation-utils";
import { userHref } from "@/lib/links";
import {
  BIO_MAX_LENGTH,
  NAME_MAX_LENGTH,
  SHOWCASE_LISTS,
  SOCIAL_NETWORKS,
  type ShowcaseGame,
  type ShowcaseKey,
  type SocialLink,
  type SocialNetwork,
} from "@/lib/profile";
import { Button, CatalogHero, FormAlert, PageShell, PageSkeleton, SectionHeading, UserAvatar } from "@/components";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import {
  GET_MY_COLLECTION_GAMES,
  GET_MY_PROFILE,
  GET_MY_TROPHIES,
  SET_PROFILE_SHOWCASE,
  UPDATE_MY_PROFILE,
} from "@/graphql";
import { ShowcaseEditor } from "@/components/ShowcaseEditor";

const AVATAR_SIZE = 512;
const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

const EMPTY_CANDIDATES: Partial<Record<ShowcaseKey, string>> = {
  platinums: "Earn a Platinum and it can go here.",
  collection: "Add games to your collection and they can go here.",
};

interface PlayedRelease {
  edition: { game: ShowcaseGame };
}

// The games of these releases, once each, by title
const gamesOf = (releases: PlayedRelease[]): ShowcaseGame[] =>
  [...new Map(releases.map(({ edition: { game } }) => [game.id, game])).values()].sort((a, b) =>
    a.title.localeCompare(b.title)
  );

// Center-crops to a square and scales down, so phone photos fit the
// bucket's 2 MB limit and every avatar is the same size.
async function toAvatarBlob(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const size = Math.min(side, AVATAR_SIZE);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  canvas
    .getContext("2d")!
    .drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn’t read that image."))), "image/webp", 0.85)
  );
}

// What the save button would send, to tell whether anything changed
function formSnapshot(
  name: string,
  bio: string,
  handles: Partial<Record<SocialNetwork, string>>,
  showcases: Record<ShowcaseKey, ShowcaseGame[]>,
  linkShinyRadar: boolean
): string {
  return JSON.stringify([
    name.trim(),
    bio.trim(),
    SOCIAL_NETWORKS.map(({ network }) => (handles[network] ?? "").trim()),
    SHOWCASE_LISTS.map(({ key }) => showcases[key].map((game) => game.id)),
    linkShinyRadar,
  ]);
}

export default function EditProfilePage() {
  const { isLoaded, isSignedIn, userId: supabaseId } = useAuth();
  const { data, loading } = useQuery(GET_MY_PROFILE, { skip: !isSignedIn });
  // What the server lets each list hold: games with a Platinum, games with a copy.
  // The trophy room asks for the same 100 trophies, so the two share them.
  // shortcut: only the newest 100 Platinums can be pinned; page with `after` once someone holds more
  const { data: platinumData } = useQuery<{ myTrophies: { edges: { node: { release: PlayedRelease } }[] } }>(
    GET_MY_TROPHIES,
    { variables: { first: 100 }, skip: !isSignedIn }
  );
  const { data: collectionData } = useQuery<{ myCollection: { product: { releases: PlayedRelease[] } }[] }>(
    GET_MY_COLLECTION_GAMES,
    { skip: !isSignedIn }
  );
  const [updateProfile] = useMutation(UPDATE_MY_PROFILE);
  const [setShowcase] = useMutation(SET_PROFILE_SHOWCASE);

  const profile = data?.me;
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [handles, setHandles] = useState<Partial<Record<SocialNetwork, string>>>({});
  const [showcases, setShowcases] = useState<Record<ShowcaseKey, ShowcaseGame[]>>({
    allTime: [],
    platinums: [],
    collection: [],
  });
  const [linkShinyRadar, setLinkShinyRadar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState<string>();
  const fileInput = useRef<HTMLInputElement>(null);
  const loadedFor = useRef<string | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState<string>();
  const snapshot = formSnapshot(name, bio, handles, showcases, linkShinyRadar);
  const dirty = savedSnapshot !== undefined && snapshot !== savedSnapshot;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Fill the form once per profile; later refetches (after a save) must not
  // overwrite what the user is typing
  useEffect(() => {
    if (!profile || loadedFor.current === profile.id) return;
    loadedFor.current = profile.id;
    const loaded = {
      name: profile.name ?? "",
      bio: profile.bio ?? "",
      handles: Object.fromEntries(
        (profile.socialLinks as SocialLink[]).map((link) => [link.network, link.handle])
      ),
      showcases: {
        allTime: profile.allTime,
        platinums: profile.platinums,
        collection: profile.collection,
      },
      linkShinyRadar: profile.linkShinyRadar,
    };
    setName(loaded.name);
    setBio(loaded.bio);
    setHandles(loaded.handles);
    setShowcases(loaded.showcases);
    setLinkShinyRadar(loaded.linkShinyRadar);
    setSavedSnapshot(formSnapshot(loaded.name, loaded.bio, loaded.handles, loaded.showcases, loaded.linkShinyRadar));
  }, [profile]);

  if (!isLoaded || (isSignedIn && (loading || !profile))) {
    return (
      <PageShell width="reading" className="py-10">
        <PageSkeleton variant="rows" label="Loading your profile" />
      </PageShell>
    );
  }
  if (!isSignedIn || !profile || !supabaseId) return <RedirectToSignIn />;

  const candidates: Partial<Record<ShowcaseKey, ShowcaseGame[]>> = {
    platinums: gamesOf(platinumData?.myTrophies.edges.map(({ node }) => node.release) ?? []),
    collection: gamesOf(collectionData?.myCollection.flatMap(({ product }) => product.releases) ?? []),
  };

  const saveAvatar = async (avatarPath: string | null) => {
    const { data: result } = await updateProfile({ variables: { input: { avatarPath } } });
    if (!result?.updateMyProfile.success) {
      throw new Error(getMutationMessage(result?.updateMyProfile.error));
    }
  };

  const handleAvatarFile = async (file: File | undefined) => {
    if (!file) return;
    setAvatarError(undefined);
    if (!AVATAR_TYPES.includes(file.type)) {
      setAvatarError("Use a JPEG, PNG or WebP image.");
      return;
    }
    setAvatarBusy(true);
    try {
      const blob = await toAvatarBlob(file);
      const path = `${supabaseId}/${crypto.randomUUID()}.webp`;
      const { error: uploadError } = await getSupabaseBrowserClient()
        .storage.from("avatars")
        .upload(path, blob, { contentType: "image/webp" });
      if (uploadError) throw new Error(uploadError.message);
      await saveAvatar(path);
      toast.success("Profile picture updated.");
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : "Couldn’t upload that picture.");
    } finally {
      setAvatarBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarError(undefined);
    setAvatarBusy(true);
    try {
      await saveAvatar(null);
      toast.success("Profile picture removed.");
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : "Couldn’t remove your picture.");
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(undefined);
    try {
      const { data: result } = await updateProfile({
        variables: {
          input: {
            name,
            bio,
            linkShinyRadar,
            socialLinks: SOCIAL_NETWORKS.map(({ network }) => ({
              network,
              handle: handles[network] ?? "",
            })),
          },
        },
      });
      if (!result?.updateMyProfile.success) {
        throw new Error(getMutationMessage(result?.updateMyProfile.error));
      }
      await Promise.all(
        SHOWCASE_LISTS.map(async ({ list, key, title }) => {
          const { data: listResult } = await setShowcase({
            variables: { list, gameIds: showcases[key].map((game) => game.id) },
          });
          if (!listResult?.setProfileShowcase.success) {
            throw new Error(`${title}: ${getMutationMessage(listResult?.setProfileShowcase.error)}`);
          }
        })
      );
      setSavedSnapshot(snapshot);
      toast.success("Profile saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t save your profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell width="reading" className="py-10">
      <CatalogHero
        title="Edit profile"
        action={
          <Button variant="secondary" size="sm" href={userHref(profile.id)}>
            View profile
          </Button>
        }
      />

      <form onSubmit={handleSave} className="[&_button]:scroll-mb-24 [&_input]:scroll-mb-24 [&_textarea]:scroll-mb-24">
        <section aria-labelledby="profile-heading" className="pt-4">
          <SectionHeading id="profile-heading" title="Profile" />
          <div className="mt-4 flex flex-col gap-6 sm:flex-row">
            <div className="flex shrink-0 flex-col items-start gap-3 sm:items-center">
              <span {...(profile.avatarUrl ? { role: "img", "aria-label": "Your profile picture" } : {})}>
                <UserAvatar
                  name={profile.name}
                  userId={profile.id}
                  avatarUrl={profile.avatarUrl}
                  className="size-24 text-2xl"
                />
              </span>
              <input
                ref={fileInput}
                type="file"
                accept={AVATAR_TYPES.join(",")}
                className="sr-only"
                tabIndex={-1}
                id="avatar-file"
                aria-label="Profile picture file"
                onChange={(e) => handleAvatarFile(e.target.files?.[0])}
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  loading={avatarBusy}
                  onClick={() => fileInput.current?.click()}
                >
                  {profile.avatarUrl ? "Change" : "Upload picture"}
                </Button>
                {profile.avatarUrl && (
                  <Button type="button" variant="secondary" size="sm" disabled={avatarBusy} onClick={handleRemoveAvatar}>
                    Remove
                  </Button>
                )}
              </div>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-5">
              <FormField label="Display name" htmlFor="profile-name">
                <Input
                  id="profile-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={NAME_MAX_LENGTH}
                  autoComplete="nickname"
                  disabled={saving}
                />
              </FormField>
              <FormField label="Bio" htmlFor="profile-bio" hint={`${bio.length}/${BIO_MAX_LENGTH}`}>
                <Textarea
                  id="profile-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={BIO_MAX_LENGTH}
                  rows={4}
                  disabled={saving}
                />
              </FormField>
            </div>
          </div>
          {avatarError && (
            <div className="mt-4">
              <FormAlert message={avatarError} />
            </div>
          )}
        </section>

        <section aria-labelledby="social-heading" className="mt-10">
          <SectionHeading id="social-heading" title="Social links" />
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {SOCIAL_NETWORKS.map(({ network, label, placeholder }) => (
              <FormField key={network} label={label} htmlFor={`social-${network}`}>
                <Input
                  id={`social-${network}`}
                  value={handles[network] ?? ""}
                  onChange={(e) => setHandles({ ...handles, [network]: e.target.value })}
                  placeholder={placeholder}
                  maxLength={64}
                  disabled={saving}
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                />
              </FormField>
            ))}
          </div>
        </section>

        <section aria-labelledby="shiny-radar-heading" className="mt-10">
          <SectionHeading id="shiny-radar-heading" title="Shiny Radar" />
          <label className="mt-4 flex items-start gap-3 text-sm text-fg">
            <Checkbox
              className="mt-0.5"
              checked={linkShinyRadar}
              onCheckedChange={(checked) => setLinkShinyRadar(checked)}
              disabled={saving}
            />
            <span>
              Link my Shiny Radar profile
              <span className="mt-1 block text-fg-3">
                If you’ve published a profile on Shiny Radar, your Trophy Rooms profile will link to it. Anyone who
                sees the link can tell it’s the same person.
              </span>
            </span>
          </label>
        </section>

        {SHOWCASE_LISTS.map(({ key, title }) => (
          <ShowcaseEditor
            key={key}
            id={`showcase-${key}`}
            title={title}
            games={showcases[key]}
            onChange={(games) => setShowcases({ ...showcases, [key]: games })}
            candidates={candidates[key]}
            emptyCandidatesText={EMPTY_CANDIDATES[key]}
            disabled={saving}
          />
        ))}

        <div className="sticky bottom-0 mt-10 border-t border-line bg-bg py-3">
          <div className="flex items-center justify-between gap-4">
            {error ? (
              <FormAlert message={error} />
            ) : (
              <span className="text-sm text-fg-3" aria-live="polite">
                {dirty ? "Unsaved changes" : "All changes saved"}
              </span>
            )}
            <Button type="submit" loading={saving} disabled={!dirty}>
              Save profile
            </Button>
          </div>
        </div>
      </form>
    </PageShell>
  );
}

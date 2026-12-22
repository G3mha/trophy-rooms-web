"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@apollo/client";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getMutationMessage } from "@/lib/mutation-utils";
import {
  SHOWCASE_LISTS,
  SOCIAL_NETWORKS,
  type ShowcaseGame,
  type ShowcaseKey,
  type SocialLink,
  type SocialNetwork,
} from "@/lib/profile";
import { GET_MY_COLLECTION_GAMES, GET_MY_TROPHIES, SET_PROFILE_SHOWCASE, UPDATE_MY_PROFILE } from "@/graphql";

export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
const AVATAR_SIZE = 512;

/** The viewer's profile as GET_MY_PROFILE gives it */
export type EditableProfile = {
  id: string;
  name?: string | null;
  bio?: string | null;
  linkShinyRadar: boolean;
  socialLinks: SocialLink[];
} & Record<ShowcaseKey, ShowcaseGame[]>;

interface PlayedRelease {
  edition: { game: ShowcaseGame };
}

// The games of these releases, once each, by title
const gamesOf = (releases: PlayedRelease[]): ShowcaseGame[] =>
  [...new Map(releases.map(({ edition: { game } }) => [game.id, game])).values()].sort((a, b) =>
    a.title.localeCompare(b.title)
  );

/** The picture Google, Discord, Steam or Xbox gave at sign-in. Nobody else sees it until it's copied into the profile. */
export function signInPicture(user: User | null): string | null {
  const url: unknown = user?.user_metadata.avatar_url ?? user?.user_metadata.picture;
  // Google hands over a 96px copy, and the size is part of its address
  return typeof url === "string" ? url.replace(/=s\d+-c$/, `=s${AVATAR_SIZE}-c`) : null;
}

// Center-crops to a square and scales down, so phone photos fit the
// bucket's 2 MB limit and every avatar is the same size.
async function toAvatarBlob(file: Blob): Promise<Blob> {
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

// What Save would send, to tell whether anything changed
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

/**
 * The profile editor's fields and saves. The form fills from `profile` each
 * time `editing` turns on, so a cancelled edit starts fresh next time, and a
 * refetch while someone types never overwrites them. A new picture saves at
 * once; everything else waits for `save`.
 */
export function useProfileForm(profile: EditableProfile | undefined, supabaseId: string | null | undefined, editing: boolean) {
  // What the server lets each list hold: games with a Platinum, games with a copy.
  // The trophy room asks for the same 100 trophies, so the two share them.
  // shortcut: only the newest 100 Platinums can be pinned; page with `after` once someone holds more
  const { data: platinumData } = useQuery<{ myTrophies: { edges: { node: { release: PlayedRelease } }[] } }>(
    GET_MY_TROPHIES,
    { variables: { first: 100 }, skip: !editing }
  );
  const { data: collectionData } = useQuery<{ myCollection: { product: { releases: PlayedRelease[] } }[] }>(
    GET_MY_COLLECTION_GAMES,
    { skip: !editing }
  );
  const [updateProfile] = useMutation(UPDATE_MY_PROFILE);
  const [setShowcase] = useMutation(SET_PROFILE_SHOWCASE);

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
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState<string>();
  const filled = useRef(false);

  const snapshot = formSnapshot(name, bio, handles, showcases, linkShinyRadar);
  const dirty = editing && savedSnapshot !== undefined && snapshot !== savedSnapshot;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    if (!editing) {
      filled.current = false;
      return;
    }
    if (!profile || filled.current) return;
    filled.current = true;
    const loaded = {
      name: profile.name ?? "",
      bio: profile.bio ?? "",
      handles: Object.fromEntries(profile.socialLinks.map((link) => [link.network, link.handle])),
      showcases: { allTime: profile.allTime, platinums: profile.platinums, collection: profile.collection },
      linkShinyRadar: profile.linkShinyRadar,
    };
    setName(loaded.name);
    setBio(loaded.bio);
    setHandles(loaded.handles);
    setShowcases(loaded.showcases);
    setLinkShinyRadar(loaded.linkShinyRadar);
    setSavedSnapshot(formSnapshot(loaded.name, loaded.bio, loaded.handles, loaded.showcases, loaded.linkShinyRadar));
  }, [editing, profile]);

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

  const uploadAvatar = async (file: Blob | undefined) => {
    if (!file || !supabaseId) return;
    if (!AVATAR_TYPES.includes(file.type)) {
      toast.error("Use a JPEG, PNG or WebP image.");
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
      toast.error(err instanceof Error ? err.message : "Couldn’t upload that picture.");
    } finally {
      setAvatarBusy(false);
    }
  };

  const copySignInPicture = async (url: string) => {
    setAvatarBusy(true);
    const picture = await fetch(url).then(
      (response) => (response.ok ? response.blob() : undefined),
      () => undefined
    );
    setAvatarBusy(false);
    if (picture) await uploadAvatar(picture);
    else toast.error("Couldn’t load your sign-in picture.");
  };

  const removeAvatar = async () => {
    setAvatarBusy(true);
    try {
      await saveAvatar(null);
      toast.success("Profile picture removed.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn’t remove your picture.");
    } finally {
      setAvatarBusy(false);
    }
  };

  /** Saves every field. Resolves true on success; a failure shows a toast saying why. */
  const save = async () => {
    setSaving(true);
    try {
      const { data: result } = await updateProfile({
        variables: {
          input: {
            name,
            bio,
            linkShinyRadar,
            socialLinks: SOCIAL_NETWORKS.map(({ network }) => ({ network, handle: handles[network] ?? "" })),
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
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn’t save your profile.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    name,
    setName,
    bio,
    setBio,
    // A network is on the profile while it has a key here, even an empty one
    handles,
    setHandle: (network: SocialNetwork, handle: string) => setHandles((all) => ({ ...all, [network]: handle })),
    removeHandle: (network: SocialNetwork) =>
      setHandles((all) => {
        const next = { ...all };
        delete next[network];
        return next;
      }),
    showcases,
    setShowcase: (key: ShowcaseKey, games: ShowcaseGame[]) => setShowcases((all) => ({ ...all, [key]: games })),
    candidates,
    linkShinyRadar,
    setLinkShinyRadar,
    dirty,
    saving,
    save,
    avatar: { busy: avatarBusy, upload: uploadAvatar, copySignInPicture, remove: removeAvatar },
  };
}

export type ProfileForm = ReturnType<typeof useProfileForm>;

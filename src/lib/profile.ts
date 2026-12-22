import { SOCIAL_NETWORKS, type SocialNetwork } from "shared-account";

export const SHOWCASE_LISTS = [
  { list: "ALL_TIME", key: "allTime", title: "Favorite games of all time" },
  { list: "PLATINUMS", key: "platinums", title: "Top Platinums" },
  { list: "COLLECTION", key: "collection", title: "Collection favorites" },
] as const;

export type ShowcaseKey = (typeof SHOWCASE_LISTS)[number]["key"];

export const SHOWCASE_MAX_GAMES = 10;

export interface ShowcaseGame {
  id: string;
  title: string;
  slug: string;
  coverUrl?: string | null;
}

export interface SocialLink {
  id: string;
  network: SocialNetwork;
  handle: string;
  url?: string | null;
}

export type Profile = {
  bio?: string | null;
  avatarUrl?: string | null;
  socialLinks?: SocialLink[];
} & Partial<Record<ShowcaseKey, ShowcaseGame[]>>;

export function socialLabel(network: SocialNetwork): string {
  return SOCIAL_NETWORKS.find((n) => n.network === network)?.label ?? network;
}

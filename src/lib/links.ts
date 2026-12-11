// Every in-app link to a game, product, DLC or player is built here.
// A game links by its slug, plus ?release= to open one release of it.
export const gameHref = (slug: string, releaseId?: string) =>
  `/games/${encodeURIComponent(slug)}${releaseId ? `?release=${encodeURIComponent(releaseId)}` : ""}`;

export const productHref = (id: string) => `/products/${id}`;

export const dlcHref = (id: string) => `/dlcs/${id}`;

export const userHref = (id: string) => `/users/${id}`;

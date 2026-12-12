// Every in-app link to a game, product, DLC or player is built here.
// A game links by its slug, plus ?release= to open one release of it and
// ?run= to open one of the viewer's runs of that release. A DLC takes ?release= too.
export const gameHref = (slug: string, releaseId?: string, runId?: string) => {
  const query = [releaseId && `release=${encodeURIComponent(releaseId)}`, runId && `run=${encodeURIComponent(runId)}`]
    .filter(Boolean)
    .join("&");
  return `/games/${encodeURIComponent(slug)}${query ? `?${query}` : ""}`;
};

export const productHref = (id: string) => `/products/${id}`;

export const dlcHref = (id: string, releaseId?: string) =>
  `/dlcs/${id}${releaseId ? `?release=${encodeURIComponent(releaseId)}` : ""}`;

export const userHref = (id: string) => `/users/${id}`;

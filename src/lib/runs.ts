interface Dated {
  id: string;
  // Earliest first
  releaseDates: { date: string }[];
}

export const releasedOn = (release: Dated) => release.releaseDates[0]?.date;

// Ascending by code unit, missing values last. Not localeCompare: it sorts "~" before digits.
const ascending = (a?: string | null, b?: string | null) => {
  const [x, y] = [a ?? "~", b ?? "~"];
  return x < y ? -1 : x > y ? 1 : 0;
};

/**
 * The release that came out first; undated ones go last. Among releases out
 * the same day, one of the game's default Edition, when editions are given.
 */
export const firstReleased = <R extends Dated>(
  releases: R[],
  editions: { isDefault?: boolean | null; releases: { id: string }[] }[] = []
): R | undefined => {
  const preferred = new Set(editions.filter((e) => e.isDefault).flatMap((e) => e.releases.map((r) => r.id)));
  return [...releases].sort(
    (a, b) => ascending(releasedOn(a), releasedOn(b)) || Number(preferred.has(b.id)) - Number(preferred.has(a.id))
  )[0];
};

/**
 * One release's runs, oldest first, so a run keeps its "Run N": by start date,
 * then by id, which cuid() orders by creation. Most runs have no start date.
 */
export const runsOf = <R extends { id: string; startedAt?: string | null; release: { id: string } }>(
  runs: R[],
  releaseId?: string
) =>
  runs
    .filter((run) => run.release.id === releaseId)
    .sort((a, b) => ascending(a.startedAt, b.startedAt) || ascending(a.id, b.id));

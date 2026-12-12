"use client";

import { Checkbox } from "@/components/ui/checkbox";

interface Edition {
  name: string;
  releases: { id: string; platform: { name: string } }[];
}

/** Ticks some of a game's releases, each named by platform and edition */
export function ReleaseChecklist({
  legend,
  editions,
  value,
  onChange,
}: {
  legend: string;
  editions: Edition[];
  value: string[];
  onChange: (releaseIds: string[]) => void;
}) {
  const releases = editions.flatMap((edition) => edition.releases.map((release) => ({ ...release, edition: edition.name })));
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-2 text-sm font-medium text-fg">{legend}</legend>
      {releases.length === 0 && <p className="text-sm text-fg-3">The game has no releases yet.</p>}
      {releases.map((release) => (
        <label key={release.id} className="flex items-center gap-3 text-sm text-fg">
          <Checkbox
            checked={value.includes(release.id)}
            onCheckedChange={(checked) =>
              onChange(checked ? [...value, release.id] : value.filter((releaseId) => releaseId !== release.id))
            }
          />
          {release.platform.name}
          <span className="text-fg-3">{release.edition}</span>
        </label>
      ))}
    </fieldset>
  );
}

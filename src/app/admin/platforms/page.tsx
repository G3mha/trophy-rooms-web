"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client";
import { ChevronDown, ChevronRight, Gamepad, Pencil, Plus, Trash2 } from "lucide-react";
import { GET_PLATFORMS } from "@/graphql/admin_queries";
import {
  CREATE_PLATFORM,
  CREATE_PLATFORM_RELEASE,
  DELETE_PLATFORM,
  DELETE_PLATFORM_RELEASE,
  SET_COMPATIBILITY,
  UPDATE_PLATFORM,
  UPDATE_PLATFORM_RELEASE,
} from "@/graphql/admin_mutations";
import { Button, CatalogHero, CatalogSelectField, EmptyState, Facts, PageSkeleton, QueryState } from "@/components";
import { AdminConfirmDialog } from "@/components/admin";
import { AdminFormDialog, useFocusAfterRemove } from "@/components/admin/admin-form-dialog";
import { LAUNCH_REGIONS, PLATFORM_KINDS, fromDateInput, toDateInput } from "@/components/admin/labels";
import { PLAY_METHODS } from "@/components/RunDialog";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { catalogWrite } from "@/lib/mutation-utils";
import { formatReleaseDate } from "@/lib/utils";

interface LaunchDate {
  id: string;
  region: string;
  date: string;
}

interface Platform {
  id: string;
  name: string;
  slug: string;
  kind: string;
  hasReleases: boolean;
  description: string | null;
  consolePictureUrl: string | null;
  launchDates: LaunchDate[];
  compatibleWith: { method: keyof typeof PLAY_METHODS; note: string | null; platform: { id: string; name: string } }[];
}

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export default function AdminPlatformsPage() {
  const { data, loading, error, refetch } = useQuery<{ platforms: Platform[] }>(GET_PLATFORMS);
  const platforms = data?.platforms ?? [];
  const [editing, setEditing] = useState<Platform | "new">();
  const [deleting, setDeleting] = useState<Platform>();
  const [expanded, setExpanded] = useState<string>();
  const [deletePlatform, { loading: removing }] = useMutation(DELETE_PLATFORM);
  const focus = useFocusAfterRemove();

  const remove = async (platform: Platform) => {
    if (await catalogWrite(deletePlatform({ variables: { id: platform.id } }), `Deleted ${platform.name}.`)) {
      focus.removed();
      setDeleting(undefined);
      refetch();
    }
  };

  return (
    <div>
      <CatalogHero
        title="Platforms"
        titleMeta={data && `${platforms.length} ${platforms.length === 1 ? "platform" : "platforms"}`}
        action={
          <Button size="sm" onClick={() => setEditing("new")}>
            <Plus size={16} />
            Add platform
          </Button>
        }
      />

      <div ref={focus.target} tabIndex={-1} className="outline-none">
        <QueryState
          isLoading={loading && !data}
          skeleton={<PageSkeleton variant="rows" label="Loading platforms" header={false} />}
          error={error}
          errorTitle="Couldn’t load the platforms"
          errorAction={
            <Button variant="secondary" onClick={() => refetch()}>
              Try again
            </Button>
          }
          isEmpty={platforms.length === 0}
          emptyState={<EmptyState icon={<Gamepad />} title="No platforms yet" />}
        >
          <ul className="divide-y divide-line">
            {platforms.map((platform) => {
              const open = expanded === platform.id;
              return (
                <li key={platform.id} className="py-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={`platform-${platform.id}`}
                      onClick={() => setExpanded(open ? undefined : platform.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 rounded-sm text-left focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                    >
                      {open ? (
                        <ChevronDown size={16} className="shrink-0 text-fg-3" />
                      ) : (
                        <ChevronRight size={16} className="shrink-0 text-fg-3" />
                      )}
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-fg">{platform.name}</span>
                        <span className="block text-[13px] text-fg-3">
                          <Facts facts={[PLATFORM_KINDS[platform.kind], !platform.hasReleases && "Plays other platforms’ releases"]} />
                        </span>
                      </span>
                    </button>
                    <Button variant="ghost" size="icon-sm" aria-label={`Edit ${platform.name}`} onClick={() => setEditing(platform)}>
                      <Pencil size={16} />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label={`Delete ${platform.name}`} onClick={() => setDeleting(platform)}>
                      <Trash2 size={16} />
                    </Button>
                  </div>
                  {open && (
                    <div id={`platform-${platform.id}`} className="mt-4 grid gap-8 pb-2 pl-6 md:grid-cols-2">
                      <LaunchDates platform={platform} onChanged={refetch} />
                      <Compatibility platform={platform} platforms={platforms} onChanged={refetch} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </QueryState>
      </div>

      {editing && (
        <PlatformDialog
          platform={editing === "new" ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSaved={refetch}
        />
      )}
      {deleting && (
        <AdminConfirmDialog
          open
          onOpenChange={(open) => !open && setDeleting(undefined)}
          title={`Delete ${deleting.name}?`}
          description="Its launch dates and compatibility go with it. A platform that still has releases, products or runs can’t be deleted."
          confirmLabel="Delete platform"
          loading={removing}
          onConfirm={() => remove(deleting)}
          finalFocus={focus.finalFocus}
        />
      )}
    </div>
  );
}

function PlatformDialog({ platform, onClose, onSaved }: { platform?: Platform; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(platform?.name ?? "");
  const [slug, setSlug] = useState("");
  const [kind, setKind] = useState(platform?.kind ?? "CONSOLE");
  const [hasReleases, setHasReleases] = useState(platform?.hasReleases ?? true);
  const [description, setDescription] = useState(platform?.description ?? "");
  const [pictureUrl, setPictureUrl] = useState(platform?.consolePictureUrl ?? "");
  const [createPlatform] = useMutation(CREATE_PLATFORM);
  const [updatePlatform] = useMutation(UPDATE_PLATFORM);

  const save = async () => {
    const input = {
      name: name.trim(),
      kind,
      hasReleases,
      description: description.trim() || null,
      consolePictureUrl: pictureUrl.trim() || null,
    };
    const id = platform
      ? await catalogWrite(updatePlatform({ variables: { id: platform.id, input } }), "Platform saved.")
      : await catalogWrite(
          createPlatform({ variables: { input: { ...input, slug: slug.trim() || null } } }),
          `Added ${input.name}.`,
        );
    if (id) onSaved();
    return Boolean(id);
  };

  return (
    <AdminFormDialog
      title={platform ? `Edit ${platform.name}` : "Add platform"}
      submitLabel={platform ? "Save" : "Add platform"}
      onClose={onClose}
      onSubmit={save}
    >
      <FormField label="Name" htmlFor="platform-name" required>
        <Input id="platform-name" value={name} required onChange={(event) => setName(event.target.value)} />
      </FormField>
      {!platform && (
        <FormField label="Slug" htmlFor="platform-slug" hint="Made from the name when left empty. It can’t change later.">
          <Input id="platform-slug" value={slug} onChange={(event) => setSlug(event.target.value)} />
        </FormField>
      )}
      <FormField label="Kind" htmlFor="platform-kind">
        <CatalogSelectField id="platform-kind" value={kind} onChange={(event) => setKind(event.target.value)}>
          {Object.entries(PLATFORM_KINDS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </CatalogSelectField>
      </FormField>
      <label className="flex items-center gap-3 text-sm text-fg">
        <Checkbox checked={hasReleases} onCheckedChange={(checked) => setHasReleases(checked)} />
        Games are released for it
      </label>
      <FormField label="Description" htmlFor="platform-description">
        <Textarea id="platform-description" value={description} onChange={(event) => setDescription(event.target.value)} />
      </FormField>
      <FormField label="Picture URL" htmlFor="platform-picture">
        <Input id="platform-picture" type="url" value={pictureUrl} onChange={(event) => setPictureUrl(event.target.value)} />
      </FormField>
    </AdminFormDialog>
  );
}

const blockLabel = "mb-2 text-xs font-semibold uppercase tracking-[0.1em] text-fg-3";

function LaunchDates({ platform, onChanged }: { platform: Platform; onChanged: () => void }) {
  const free = Object.keys(LAUNCH_REGIONS).filter((region) => !platform.launchDates.some((d) => d.region === region));
  const [region, setRegion] = useState("");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [createLaunch] = useMutation(CREATE_PLATFORM_RELEASE);
  const picked = free.includes(region) ? region : free[0];
  const [deleting, setDeleting] = useState<LaunchDate>();
  const [deleteLaunch, { loading: removing }] = useMutation(DELETE_PLATFORM_RELEASE);
  const focus = useFocusAfterRemove<HTMLElement>();

  const remove = async (launch: LaunchDate) => {
    if (await catalogWrite(deleteLaunch({ variables: { id: launch.id } }))) {
      focus.removed();
      setDeleting(undefined);
      onChanged();
    }
  };

  const add = async () => {
    setBusy(true);
    const id = await catalogWrite(
      createLaunch({ variables: { input: { platformId: platform.id, region: picked, date: fromDateInput(date) } } }),
    );
    setBusy(false);
    if (id) {
      setDate("");
      onChanged();
    }
  };

  return (
    <section ref={focus.target} tabIndex={-1} className="outline-none">
      <h3 className={blockLabel}>Launch dates</h3>
      {platform.launchDates.length > 0 && (
        <ul className="divide-y divide-line">
          {platform.launchDates.map((launch) => (
            <LaunchDateRow
              key={launch.id}
              launch={launch}
              platformName={platform.name}
              onChanged={onChanged}
              onDelete={() => setDeleting(launch)}
            />
          ))}
        </ul>
      )}
      {free.length > 0 && (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <FormField label="Region" htmlFor={`launch-region-${platform.id}`} className="min-w-36 flex-1">
            <CatalogSelectField
              id={`launch-region-${platform.id}`}
              value={picked}
              onChange={(event) => setRegion(event.target.value)}
            >
              {free.map((value) => (
                <option key={value} value={value}>
                  {LAUNCH_REGIONS[value]}
                </option>
              ))}
            </CatalogSelectField>
          </FormField>
          <FormField label="Date" htmlFor={`launch-date-${platform.id}`} className="min-w-36 flex-1">
            <Input id={`launch-date-${platform.id}`} type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </FormField>
          <Button variant="secondary" disabled={!date} loading={busy} onClick={add}>
            Add date
          </Button>
        </div>
      )}
      {deleting && (
        <AdminConfirmDialog
          open
          onOpenChange={(open) => !open && setDeleting(undefined)}
          title={`Delete the ${LAUNCH_REGIONS[deleting.region] ?? deleting.region} launch date?`}
          description={`${platform.name} launched there on ${formatReleaseDate(deleting.date)}. Its other launch dates stay.`}
          confirmLabel="Delete date"
          loading={removing}
          onConfirm={() => remove(deleting)}
          finalFocus={focus.finalFocus}
        />
      )}
    </section>
  );
}

function LaunchDateRow({
  launch,
  platformName,
  onChanged,
  onDelete,
}: {
  launch: LaunchDate;
  platformName: string;
  onChanged: () => void;
  onDelete: () => void;
}) {
  const [date, setDate] = useState(toDateInput(launch.date));
  const [busy, setBusy] = useState(false);
  const [updateLaunch] = useMutation(UPDATE_PLATFORM_RELEASE);
  const region = LAUNCH_REGIONS[launch.region] ?? launch.region;

  const save = async () => {
    setBusy(true);
    const id = await catalogWrite(updateLaunch({ variables: { id: launch.id, input: { date: fromDateInput(date) } } }));
    setBusy(false);
    if (id) onChanged();
  };

  return (
    <li className="flex flex-wrap items-center gap-2 py-2">
      <label htmlFor={`launch-${launch.id}`} className="min-w-28 flex-1 text-sm text-fg">
        {region}
      </label>
      <Input
        id={`launch-${launch.id}`}
        type="date"
        className="w-40"
        value={date}
        onChange={(event) => setDate(event.target.value)}
      />
      <Button
        variant="secondary"
        size="sm"
        disabled={!date || date === toDateInput(launch.date) || busy}
        onClick={save}
      >
        Save
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={busy}
        aria-label={`Delete ${platformName}’s ${region} launch date, ${formatReleaseDate(launch.date)}`}
        onClick={onDelete}
      >
        <Trash2 size={16} />
      </Button>
    </li>
  );
}

function Compatibility({ platform, platforms, onChanged }: { platform: Platform; platforms: Platform[]; onChanged: () => void }) {
  const others = platforms.filter((other) => other.id !== platform.id);
  const [playsId, setPlaysId] = useState("");
  const [method, setMethod] = useState<keyof typeof PLAY_METHODS>("BACKWARD_COMPATIBLE");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [setCompatibility] = useMutation(SET_COMPATIBILITY);

  // Asking again for a platform and method it already has changes the note
  const save = async () => {
    setBusy(true);
    const id = await catalogWrite(
      setCompatibility({ variables: { deviceId: platform.id, playsId, method, note: note.trim() || null } }),
    );
    setBusy(false);
    if (id) {
      setNote("");
      onChanged();
    }
  };

  return (
    <section>
      <h3 className={blockLabel}>Plays</h3>
      {platform.compatibleWith.length > 0 && (
        <ul className="divide-y divide-line text-sm">
          {platform.compatibleWith.map((row) => (
            <li key={`${row.platform.id}-${row.method}`} className="py-2">
              <Facts
                facts={[
                  <span key="platform" className="text-fg">{row.platform.name}</span>,
                  <span key="method" className="text-fg-3">{capitalized(PLAY_METHODS[row.method])}</span>,
                ]}
              />
              {row.note && <span className="block text-[13px] text-fg-3">{row.note}</span>}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <FormField label="Platform" htmlFor={`plays-${platform.id}`}>
          <CatalogSelectField id={`plays-${platform.id}`} value={playsId} onChange={(event) => setPlaysId(event.target.value)}>
            <option value="">Pick a platform</option>
            {others.map((other) => (
              <option key={other.id} value={other.id}>
                {other.name}
              </option>
            ))}
          </CatalogSelectField>
        </FormField>
        <FormField label="How" htmlFor={`method-${platform.id}`}>
          <CatalogSelectField
            id={`method-${platform.id}`}
            value={method}
            onChange={(event) => setMethod(event.target.value as keyof typeof PLAY_METHODS)}
          >
            {Object.entries(PLAY_METHODS).map(([value, label]) => (
              <option key={value} value={value}>
                {capitalized(label)}
              </option>
            ))}
          </CatalogSelectField>
        </FormField>
        <FormField label="Note" htmlFor={`note-${platform.id}`} className="sm:col-span-2">
          <Input id={`note-${platform.id}`} value={note} onChange={(event) => setNote(event.target.value)} />
        </FormField>
      </div>
      <Button variant="secondary" className="mt-3" disabled={!playsId} loading={busy} onClick={save}>
        Save compatibility
      </Button>
    </section>
  );
}

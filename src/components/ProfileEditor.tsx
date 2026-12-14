"use client";

// The profile's parts as editors, each shown where the part sits on the
// trophy room in edit mode. They read and write one useProfileForm.
import { useRef } from "react";
import { Camera } from "lucide-react";
import { BIO_MAX_LENGTH, NAME_MAX_LENGTH, SHOWCASE_LISTS, SOCIAL_NETWORKS, type ShowcaseKey } from "@/lib/profile";
import { AVATAR_TYPES, type ProfileForm } from "@/lib/use-profile-form";
import { Button } from "./Button";
import { FormAlert } from "./FormAlert";
import { ShowcaseEditor } from "./ShowcaseEditor";
import { UserAvatar } from "./UserAvatar";
import { Checkbox } from "./ui/checkbox";
import { FormField } from "./ui/form-field";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

const focusRing = "focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

/** The picture as a button that picks a new one, which saves at once */
export function AvatarEditor({
  form,
  name,
  userId,
  avatarUrl,
}: {
  form: ProfileForm;
  name?: string | null;
  userId: string;
  avatarUrl?: string | null;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  return (
    <div className="flex shrink-0 flex-col items-center gap-1">
      <button
        type="button"
        onClick={() => fileInput.current?.click()}
        disabled={form.avatar.busy}
        aria-busy={form.avatar.busy}
        className={`relative rounded-full disabled:opacity-50 ${focusRing}`}
      >
        <UserAvatar name={name} userId={userId} avatarUrl={avatarUrl} className="size-16 text-2xl sm:size-[88px]" />
        <span className="absolute -right-0.5 -bottom-0.5 flex size-7 items-center justify-center rounded-full bg-bg text-fg ring-1 ring-line-strong">
          <Camera size={14} aria-hidden />
        </span>
        <span className="sr-only">{avatarUrl ? "Change profile picture" : "Add a profile picture"}</span>
      </button>
      <input
        ref={fileInput}
        type="file"
        accept={AVATAR_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={async (e) => {
          const input = e.currentTarget;
          await form.avatar.upload(input.files?.[0]);
          input.value = "";
        }}
      />
      {avatarUrl && (
        <button
          type="button"
          onClick={form.avatar.remove}
          disabled={form.avatar.busy}
          className={`rounded-sm text-[13px] text-fg-3 transition-colors duration-150 hover:text-fg disabled:opacity-50 ${focusRing}`}
        >
          Remove
        </button>
      )}
    </div>
  );
}

/** The display name, typed in the heading's own type */
export function NameEditor({ form }: { form: ProfileForm }) {
  return (
    <>
      <h1 className="sr-only">Edit profile</h1>
      <FormField label="Display name" htmlFor="profile-name">
        <Input
          id="profile-name"
          value={form.name}
          onChange={(e) => form.setName(e.target.value)}
          maxLength={NAME_MAX_LENGTH}
          autoComplete="nickname"
          disabled={form.saving}
          // Smaller than the heading's 32px on phones: an input can't wrap a long name onto two lines
          className="heading-display h-auto px-3 py-1.5 text-2xl sm:text-[40px]"
        />
      </FormField>
    </>
  );
}

export function BioEditor({ form }: { form: ProfileForm }) {
  return (
    <FormField label="Bio" htmlFor="profile-bio" hint={`${form.bio.length}/${BIO_MAX_LENGTH}`}>
      <Textarea
        id="profile-bio"
        value={form.bio}
        onChange={(e) => form.setBio(e.target.value)}
        maxLength={BIO_MAX_LENGTH}
        rows={3}
        disabled={form.saving}
      />
    </FormField>
  );
}

/** A handle per network, then the Shiny Radar link */
export function LinksEditor({ form }: { form: ProfileForm }) {
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {SOCIAL_NETWORKS.map(({ network, label, placeholder }) => (
          <FormField key={network} label={label} htmlFor={`social-${network}`}>
            <Input
              id={`social-${network}`}
              value={form.handles[network] ?? ""}
              onChange={(e) => form.setHandle(network, e.target.value)}
              placeholder={placeholder}
              maxLength={64}
              disabled={form.saving}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </FormField>
        ))}
      </div>
      <label className="mt-6 flex items-start gap-3 text-sm text-fg">
        <Checkbox
          className="mt-0.5"
          checked={form.linkShinyRadar}
          onCheckedChange={(checked) => form.setLinkShinyRadar(checked)}
          disabled={form.saving}
        />
        <span>
          Link my Shiny Radar profile
          <span className="mt-1 block text-fg-3">
            If you’ve published a profile on Shiny Radar, your Trophy Rooms profile will link to it. Anyone who sees
            the link can tell it’s the same person.
          </span>
        </span>
      </label>
    </>
  );
}

const EMPTY_CANDIDATES: Partial<Record<ShowcaseKey, string>> = {
  platinums: "Earn a Platinum and it can go here.",
  collection: "Add games to your collection and they can go here.",
};

/** All three pinned lists, empty ones too, so they can be filled */
export function ShowcaseEditors({ form }: { form: ProfileForm }) {
  return SHOWCASE_LISTS.map(({ key, title }) => (
    <ShowcaseEditor
      key={key}
      id={`showcase-${key}`}
      title={title}
      games={form.showcases[key]}
      onChange={(games) => form.setShowcase(key, games)}
      candidates={form.candidates[key]}
      emptyCandidatesText={EMPTY_CANDIDATES[key]}
      disabled={form.saving}
    />
  ));
}

/** Pinned to the bottom of the screen, so Save stays in reach from the lists */
export function ProfileSaveBar({ form, onSaved }: { form: ProfileForm; onSaved: () => void }) {
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (await form.save()) onSaved();
      }}
      // z-20 clears the cards' stretched links, which sit at z-1
      className="sticky bottom-0 z-20 mt-10 border-t border-line bg-bg py-3"
    >
      <div className="flex items-center justify-between gap-4">
        {form.error ? (
          <FormAlert message={form.error} />
        ) : (
          <span className="text-sm text-fg-3" aria-live="polite">
            {form.dirty ? "Unsaved changes" : "No changes yet"}
          </span>
        )}
        <Button type="submit" loading={form.saving} disabled={!form.dirty}>
          Save profile
        </Button>
      </div>
    </form>
  );
}

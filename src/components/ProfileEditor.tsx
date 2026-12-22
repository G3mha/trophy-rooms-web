"use client";

// The profile's parts as editors, each inside the box that part takes on the
// trophy room, so entering edit mode moves nothing. They read and write one
// useProfileForm.
import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { Camera, Plus, X } from "lucide-react";
import { BIO_MAX_LENGTH, NAME_MAX_LENGTH, PICTURE_TYPES, SOCIAL_NETWORKS, type SocialNetwork } from "shared-account";
import { getDisplayName } from "@/lib/avatar-utils";
import { SHOWCASE_LISTS, type ShowcaseKey } from "@/lib/profile";
import type { ProfileForm } from "@/lib/use-profile-form";
import { cn } from "@/lib/utils";
import { avatarBadgeClass, avatarClass, linkItemClass } from "./ProfileHeader";
import { appearClass, ShowcaseEditor } from "./ShowcaseEditor";
import { UserAvatar } from "./UserAvatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./ui/dropdown-menu";

const focusRing = "focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

// A field with no border, padding or font of its own, so its text sits exactly
// where the text it replaces sat. An outline drawn outside the box marks it,
// and grows out of the text as edit mode starts.
const fieldClass =
  "rounded-sm bg-transparent p-0 outline-1 outline-offset-4 outline-line-strong placeholder:text-fg-3 " +
  "transition-[outline-color,outline-offset] duration-300 starting:outline-offset-0 starting:outline-transparent " +
  "focus:outline-2 focus:outline-fg motion-reduce:transition-none disabled:opacity-50";

const smallButtonClass = `rounded-sm text-fg-3 transition-colors duration-150 hover:text-fg ${focusRing}`;

/** A textarea as tall as its text, so a field takes the lines its text took */
function GrowingTextarea({ value, className, ...props }: ComponentProps<"textarea"> & { value: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const textarea = ref.current!;
    const fit = () => {
      textarea.style.height = "auto";
      // scrollHeight can run a pixel past the last line, so snap to whole lines:
      // the field is then exactly as tall as the text it replaces
      const line = parseFloat(getComputedStyle(textarea).lineHeight);
      const height = line ? Math.max(1, Math.round(textarea.scrollHeight / line)) * line : textarea.scrollHeight;
      textarea.style.height = `${height}px`;
    };
    fit();
    // The text rewraps when the page width changes
    const observer = new ResizeObserver(fit);
    observer.observe(textarea.parentElement!);
    return () => observer.disconnect();
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      className={cn(fieldClass, "block w-full resize-none overflow-hidden", className)}
      {...props}
    />
  );
}

/** The picture, which opens a file picker (or a menu, when there's one to remove or a sign-in picture to use) */
export function AvatarEditor({
  form,
  name,
  userId,
  avatarUrl,
  signInPicture,
}: {
  form: ProfileForm;
  name?: string | null;
  userId: string;
  avatarUrl?: string | null;
  signInPicture: string | null;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const pick = () => fileInput.current?.click();
  const face = (
    <>
      <UserAvatar name={name} userId={userId} avatarUrl={avatarUrl} className={avatarClass} />
      {/* Where the Platinum Master badge sits, so the picture keeps its size and place */}
      <span className={cn(avatarBadgeClass, "text-fg ring-line-strong", appearClass)}>
        <Camera size={12} aria-hidden />
      </span>
    </>
  );
  const buttonClass = `relative block rounded-full disabled:opacity-50 ${focusRing}`;

  return (
    <>
      {avatarUrl || signInPicture ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button type="button" disabled={form.avatar.busy} aria-busy={form.avatar.busy} className={buttonClass}>
                {face}
                <span className="sr-only">{avatarUrl ? "Profile picture" : "Add a profile picture"}</span>
              </button>
            }
          />
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={pick}>{avatarUrl ? "Upload a new picture" : "Upload a picture"}</DropdownMenuItem>
            {signInPicture && (
              <DropdownMenuItem onClick={() => form.avatar.copySignInPicture(signInPicture)}>
                Use my sign-in picture
              </DropdownMenuItem>
            )}
            {avatarUrl && <DropdownMenuItem onClick={form.avatar.remove}>Remove picture</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <button type="button" onClick={pick} disabled={form.avatar.busy} aria-busy={form.avatar.busy} className={buttonClass}>
          {face}
          <span className="sr-only">Add a profile picture</span>
        </button>
      )}
      <input
        ref={fileInput}
        type="file"
        accept={PICTURE_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={async (e) => {
          const input = e.currentTarget;
          await form.avatar.upload(input.files?.[0]);
          input.value = "";
        }}
      />
    </>
  );
}

/** The display name, typed in the heading's own type and wrapping as it wraps */
export function NameEditor({ form, userId }: { form: ProfileForm; userId: string }) {
  return (
    <>
      <h1 className="sr-only">Edit profile</h1>
      <GrowingTextarea
        aria-label="Display name"
        value={form.name}
        // One line of text: Enter does nothing, and a pasted line break becomes a space
        onChange={(e) => form.setName(e.target.value.replace(/\s*\n\s*/g, " "))}
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
        placeholder={getDisplayName(null, userId)}
        maxLength={NAME_MAX_LENGTH}
        autoComplete="nickname"
        disabled={form.saving}
      />
    </>
  );
}

export function BioEditor({ form }: { form: ProfileForm }) {
  return (
    <GrowingTextarea
      aria-label="Bio"
      value={form.bio}
      onChange={(e) => form.setBio(e.target.value)}
      placeholder="Add a bio"
      maxLength={BIO_MAX_LENGTH}
      disabled={form.saving}
    />
  );
}

// Centered, not baseline-aligned like the profile's text: an input's baseline sits
// lower and would make the row 2px taller. Label and field are both 20px tall in
// one font, so centering puts the text in the same place.
const linkFieldItemClass = cn(linkItemClass, "items-center");

/** The links row's items: each handle as a field, then Add link for the rest */
export function LinksEditor({ form, shinyRadarUrl }: { form: ProfileForm; shinyRadarUrl?: string | null }) {
  const adding = useRef<SocialNetwork | null>(null);
  const shown = SOCIAL_NETWORKS.filter(({ network }) => network in form.handles);
  const addable = SOCIAL_NETWORKS.filter(({ network }) => !(network in form.handles));

  return (
    <>
      {shown.map(({ network, label, placeholder }) => (
        <li key={network} className={linkFieldItemClass}>
          <label htmlFor={`social-${network}`} className="text-fg-3">
            {label}
          </label>
          <input
            id={`social-${network}`}
            value={form.handles[network] ?? ""}
            onChange={(e) => form.setHandle(network, e.target.value)}
            placeholder={placeholder}
            // Width follows the handle: field-sizing where supported, size elsewhere
            size={Math.max((form.handles[network] ?? "").length, placeholder.length, 4)}
            maxLength={64}
            disabled={form.saving}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className={cn(fieldClass, "field-sizing-content min-w-0 text-fg")}
          />
          <button
            type="button"
            aria-label={`Remove ${label}`}
            onClick={() => form.removeHandle(network)}
            disabled={form.saving}
            className={cn(smallButtonClass, appearClass)}
          >
            <X size={14} aria-hidden />
          </button>
        </li>
      ))}
      {form.linkShinyRadar && (
        <li className={linkFieldItemClass}>
          <span className="text-fg-3">Shiny Radar</span>
          <span className="text-fg [overflow-wrap:anywhere]">
            {shinyRadarUrl?.replace("https://", "") ?? "Your published Shiny Radar profile"}
          </span>
          <button
            type="button"
            aria-label="Remove Shiny Radar"
            onClick={() => form.setLinkShinyRadar(false)}
            disabled={form.saving}
            className={cn(smallButtonClass, appearClass)}
          >
            <X size={14} aria-hidden />
          </button>
        </li>
      )}
      {(addable.length > 0 || !form.linkShinyRadar) && (
        <li className={cn(linkFieldItemClass, appearClass)}>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  disabled={form.saving}
                  className={cn(smallButtonClass, "inline-flex items-center gap-1")}
                >
                  <Plus size={14} aria-hidden /> Add link
                </button>
              }
            />
            <DropdownMenuContent
              align="start"
              // Focus goes to the field just added, not back to Add link
              finalFocus={() => {
                const network = adding.current;
                adding.current = null;
                return network ? document.getElementById(`social-${network}`) ?? true : true;
              }}
            >
              {addable.map(({ network, label }) => (
                <DropdownMenuItem
                  key={network}
                  onClick={() => {
                    adding.current = network;
                    form.setHandle(network, "");
                  }}
                >
                  {label}
                </DropdownMenuItem>
              ))}
              {!form.linkShinyRadar && (
                <DropdownMenuItem onClick={() => form.setLinkShinyRadar(true)}>Shiny Radar</DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </li>
      )}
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

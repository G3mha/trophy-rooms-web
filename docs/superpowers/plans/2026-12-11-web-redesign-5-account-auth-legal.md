# Web Redesign, Plan 5: Account, Auth and Legal Pages

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the account page, the profile editor, sign-in and sign-up and the four legal pages on the new look, and delete their CSS modules. Before that, add one shared section heading in place of the copies Plan 4 left behind.

**Architecture:**
- Task 1 rebuilds the uncommitted preview harness from Plan 4.
  - It gains a stub for the shared Supabase client, so pages that call Supabase directly can be previewed without reaching the real project.
  - The same task adds `SectionHeading` and swaps it into the six places that copy the heading row today.
- Tasks 2 to 5 each rebuild one page group with Tailwind and the existing components, and delete that group's CSS modules.
- The behavior of every page stays as it is: the same Supabase calls, mutations, redirects and messages. Only the markup and the styling change.

**Tech Stack:** Next 15 (App Router), React 19, Apollo Client 3.12, Supabase JS, Tailwind 4, shadcn `base-nova` (Base UI), Lucide icons.

**Spec:** `docs/superpowers/specs/2026-12-09-web-redesign-design.md`, sections "Visual system", "Anti-goals" and "Build approach" (spec pages 17 to 19). What earlier plans left is in `docs/superpowers/plans/2026-12-09-web-redesign-carry-forward.md`.

**Scope (agreed with the owner on 2026-12-11):**
- **Out of scope here.** The backend is moving to a new catalog model (`G3mha/trophy-rooms-backend#2`, "don't merge before launch"), whose API isn't backward compatible. Its session (named "Steam account login integration") ports the web app to that API on its own `catalog-model` branch. These pages are its job, rebuilt on the new API with this redesign:
  - bundles and bundles/[id]
  - games/title/[slug]
  - games/new
  - dlcs/[id]

  The carry-forward items tied to those pages go with them:
  - title links that break on hyphens and punctuation
  - `useTrophyTick`'s browser-clock `earnedAt`
  - the DLC page's `earnedAt`
  - `BundleCard` truncation
- **This plan owns the pages that don't depend on that model:**
  - account
  - the profile editor
  - sign-in and sign-up
  - terms, privacy, age suitability and accessibility
- **Plan 6** owns admin, `Pagination`, `PlatformPicker`'s clear button, the smaller Plan 4 leftovers, and the cleanup.

## Global Constraints

- **Plans 1, 3 and 4 still bind.** Their Global Constraints cover:
  - colors, fonts, radius, hairlines and the banned list
  - 150ms color and opacity transitions, focus rings, Lucide only, no new dependencies
  - the logo, the shared-checkout commit protocol, every push deploying, and never writing to production
  - page frame, copy rules, and the checks per task

  The plans are `docs/superpowers/plans/2026-12-09-web-redesign-1-foundation.md`, `2026-12-10-web-redesign-3-home-and-game-page.md` and `2026-12-10-web-redesign-4-player-pages.md`.
- **Don't touch the out-of-scope pages** listed above.
  - Change no shared component beyond the ones this plan names: `SectionHeading` (new), `FormField` (a new optional prop), `LegalPage` (new), `GameCombobox` (clear button only) and the auth components (restyled, same props).
  - Another session builds on these. Any other rename, deletion or prop change has to be agreed with it first.
- **Section headings use `SectionHeading`** (Task 1) wherever a section has a heading row.
- **Every form control has a visible label tied to it** by `htmlFor` and `id`.
  - Existing `autoComplete`, `required`, `minLength` and `type` attributes stay as they are, so password managers keep working.
- **Behavior doesn't change.**
  - Every Supabase call, Apollo mutation, redirect, toast and error message stays the same, in the same order.
  - Labels move to sentence case: "Sign in", "Create account", "Edit profile".
- **The legal text doesn't change.** Each legal page's rendered text must be the same before and after, except for its "Last updated" line.
- **Previews never reach real auth or storage.**
  - Preview cases stub every Supabase method the page can call (Task 1's `stubSupabase`).
  - Never submit the real `/sign-in` or `/sign-up` forms, and never click Google or Apple.
  - Never pick an avatar file or press Remove photo outside a stubbed preview.
  - Before finishing a task, `read_network_requests` on the preview tab must show no request to a `supabase.co` host.
- **Brand buttons keep their mandated look.** The hex grep from Plan 4 excludes these two files.
  - Google (dark theme, developers.google.com/identity/branding-guidelines):
    - fill `#131314`, a 1px `#8E918F` border, `#E3E3E3` text in Roboto Medium 14px
    - 40px tall, 20px logo, 12px side padding, 10px between logo and text, 4px radius
  - Apple: fill `#000`, white text, the same size and radius as Google.
- **Destructive red stays inside confirm dialogs.** The "Delete account" trigger is a neutral `secondary` button. Its confirm dialog keeps the destructive button.
- **Forms use the reading width.** Account and the profile editor render inside `<PageShell width="reading" className="py-10">`.

## Review Focus

- **A preview that reaches the real project.**
  - Each task's preview cases stub Supabase before rendering.
  - Each task ends by checking the preview tab's network log shows no `supabase.co` request.
- **Auth states.** These are covered in Task 3:
  - a wrong password shows its error
  - each OAuth button shows its loading state
  - sign-up moves to the code step
  - the code input handles typing, paste, Backspace and the arrow keys
  - Resend and "Back to sign up" work
  - an existing email shows its message
- **Labels and keyboard.**
  - Every input in Tasks 3 to 5 is named by its visible label.
  - Tab order follows the visual order.
  - The password show/hide toggle is reachable by keyboard.
  - Tasks 3 to 5 check these by pressing Tab.
- **Account flows.** These are covered in Task 4:
  - the pending email notice
  - the password code step
  - Connect and Disconnect, including the disabled Disconnect with its visible reason
  - the delete confirm dialog
  - a 60-character email wrapping at 375px
- **Legal text drift.** Task 2 compares each page's `innerText` before and after.

---

### Task 1: Preview harness and the shared section heading

**Files:**
- Create (never commit): `src/app/games/zz-preview/harness.tsx`, `src/app/games/zz-preview/page.tsx`
- Create: `src/components/SectionHeading.tsx`
- Modify:
  - `src/components/index.ts`, `src/app/dashboard/page.tsx`, `src/components/ProfileGames.tsx`
  - `src/components/RecentActivity.tsx`, `src/components/ProfileShowcases.tsx`
  - `src/components/home/RecentPlatinums.tsx`, `src/components/home/PopularShelf.tsx`

**Interfaces:**
- **The harness**, as in Plan 4's Task 1: `Preview({ data, signedIn = true, pending = false, children })`.
  - It renders `children` with an `ApolloClient` whose link answers each operation with `data[operationName]`, and an `AuthContext.Provider` (exported from `src/lib/auth.tsx`) holding `{ isLoaded: true, isSignedIn: signedIn, user: null, userId: signedIn ? "preview-user" : null }`.
  - A `data` value `{ __error: "message" }` makes the link fail that operation with that message.
  - `page.tsx` picks a case with `?case=<name>`.
- **The Supabase stub** (in the harness): `stubSupabase(overrides: Partial<Record<StubbedMethod, (...args: unknown[]) => Promise<unknown>>>): void`.
  - It replaces methods on the shared client returned by `getSupabaseBrowserClient()`, which is a singleton.
  - Default stubs cover `auth.getUser`, `auth.updateUser`, `auth.reauthenticate`, `auth.linkIdentity`, `auth.unlinkIdentity`, `auth.signOut`, `auth.signInWithPassword`, `auth.signInWithOAuth`, `auth.signUp`, `auth.verifyOtp`, `auth.resend` and `storage.from`.
  - Each default resolves `{ data: {}, error: null }` after 300ms.
  - Call it at the top of a case, before the page renders.
- **`SectionHeading`:** `export function SectionHeading({ title, id, count, link }: { title: React.ReactNode; id?: string; count?: string; link?: { href: string; label: string } })`.
  - It renders the existing row: `flex items-baseline justify-between gap-4 border-b border-line pb-4`, with an `h2` in `heading-display text-[24px]` carrying `id`.
  - On the right it shows either `count` in `text-sm tabular-nums text-fg-3`, or `link` as a `Link` in `text-[13px] text-fg-2` with hover and the site focus ring.

- [ ] **Step 1: Rebuild the harness and record the current headings.** Add the cases `home`, `dashboard` and `profile`, with the sample data Plan 4 used. At 1440px, run this in each case and save the output to the scratchpad:

  ```js
  [...document.querySelectorAll("h2")].map(h => { const r = h.parentElement.getBoundingClientRect(); return [h.textContent, Math.round(r.height), Math.round(r.width)]; })
  ```

- [ ] **Step 2: Build `SectionHeading` and swap it in.**
  - Swap it in for every heading row in the six files:
    - dashboard: 4 rows
    - ProfileGames: 2 rows, keeping their `id`s
    - RecentActivity, ProfileShowcases, RecentPlatinums and PopularShelf: 1 row each
  - Delete the now-unused `headingRowClass` constants, and the dashboard's `linkClass` if nothing else uses it.
  - Export `SectionHeading` from `index.ts`.

- [ ] **Step 3: Check nothing moved.**
  - Re-run the Step 1 snippet. Expected: the same heights and widths. PopularShelf and RecentPlatinums may differ only by the `gap-4` they lacked.
  - Then run `grep -rn "items-baseline justify-between gap-4 border-b" src --include=*.tsx`. Expected: only `SectionHeading.tsx`.

- [ ] **Step 4: Lint, build and commit** `refactor: share one section heading row`. Push.

### Task 2: Legal pages

**Files:**
- Create: `src/components/LegalPage.tsx`
- Modify: `src/app/terms/page.tsx`, `src/app/privacy/page.tsx`, `src/app/age-rating/page.tsx`, `src/app/accessibility/page.tsx`
- Delete: the four `page.module.css` files in those folders.

**Interfaces:**
- Produces: `export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode })`.
  - It's a server component (no `"use client"`), so each page keeps its `metadata` export.
  - It renders `<PageShell width="reading" className="py-10">`, then `<CatalogHero title={title} titleMeta={`Last updated ${updated}`} />`, then a wrapper `div` that styles its children through descendant selectors:
    - `section`: bottom margin 40px
    - `h2`: `heading-display text-[22px]`, 16px below
    - `p`: `text-fg-2 leading-7`, 16px below
    - `ul`: disc bullets, 24px padding, `text-fg-2`, 16px below
    - `li`: 8px below
    - `a`: `text-fg`, underlined with offset 4px, with the site focus ring
  - Use Tailwind arbitrary variants such as `[&_h2]:mb-4`.

- [ ] **Step 1: Record each page's text.** On `/terms`, `/privacy`, `/age-rating` and `/accessibility` (all public, so open them directly), save `document.querySelector("main").innerText` to the scratchpad, one file per page.

- [ ] **Step 2: Build `LegalPage` and move the pages onto it.**
  - Each page becomes `<LegalPage title="…" updated="March 15, 2026">`, using its current date, wrapping its sections.
  - Every `className={styles.…}` is deleted from the inner elements, and the semantic tags stay.
  - The old header markup goes; `LegalPage` renders the title and date.
  - Delete the four modules.

- [ ] **Step 3: Check it.**
  - **Text:** compare each page's new `main` `innerText` with Step 1's. Expected: the same apart from "Last Updated: X" becoming "Last updated X".
  - **Layout:** check at 1440px and 375px.
  - **Footer:** it still links all four pages.
  - **Keyboard:** Tab reaches each in-text link, with its ring.
  - **Leftovers:** run `grep -rn "styles\." src/app/{terms,privacy,age-rating,accessibility}`. Expected: nothing.

- [ ] **Step 4: Lint, build and commit** `style: rebuild the legal pages on one layout`. Push.

### Task 3: Sign-in, sign-up and the auth components

**Files:**
- Modify:
  - `src/components/auth/AuthCard.tsx`, `EmailForm.tsx`, `GoogleButton.tsx`, `AppleButton.tsx` and `VerificationCodeInput.tsx`
  - `src/app/sign-in/[[...sign-in]]/page.tsx`, `src/app/sign-up/[[...sign-up]]/page.tsx`
- Delete: the five `src/components/auth/*.module.css` files, and `src/app/sign-up/[[...sign-up]]/page.module.css`

**Interfaces:**
- Every auth component keeps its props and exports, because `src/app/account/page.tsx` also uses `VerificationCodeInput` and the brand logos.

- [ ] **Step 1: Add preview cases.** Signed out, with `stubSupabase`:
  - `sign-in`: `signInWithPassword` resolves `{ error: { message: "Invalid login credentials" } }`.
  - `sign-up`: `signUp` resolves `{ data: { user: { identities: [{}] }, session: null }, error: null }`, so the page moves to the code step.
  - `sign-up-taken`: `signUp` resolves a user with `identities: []`.
  - `code-error`: `verifyOtp` resolves `{ error: { message: "Token has expired or is invalid" } }`.

  Each case renders the real page component.

- [ ] **Step 2: Rebuild the components**
  - **`AuthCard`:**
    - A column `mx-auto w-full max-w-[400px] px-4 py-16` with no box and no shelf.
    - The `h1` is `heading-display text-[32px]`. The subtitle is `mt-2 text-fg-2`.
    - Children sit in `mt-8 flex flex-col gap-3`.
    - The footer is `mt-8 flex flex-col gap-2 text-sm text-fg-2`, and its links and buttons are `text-fg` with an underline on hover and focus and the site ring.
  - **`AuthDivider`:** a hairline row with "or" centered in `text-[13px] text-fg-3`.
  - **`EmailForm`:**
    - Labels are `text-sm font-medium` and tied by `htmlFor`, and inputs are `ui/input`.
    - The password toggle is an `icon-sm` ghost button inside the field. It's reachable by keyboard (the `tabIndex={-1}` goes) and keeps its `aria-label`.
    - The hint is `text-[13px] text-fg-3`.
    - Submit is a full-width primary `Button` with `loading`.
    - The submit labels become "Sign in" and "Create account".
  - **`GoogleButton` and `AppleButton`:** Tailwind with the exact brand values from the Global Constraints. Keep the files' spec comments and Google's Roboto font. Loading keeps the spinner in place of the logo.
  - **`VerificationCodeInput`:**
    - The inputs sit in a `role="group"` labelled "Verification code".
    - Each box is `h-12 w-11 rounded-md border border-line-strong bg-transparent text-center text-xl tabular-nums`, with `focus:border-fg` and the site ring.
    - An error sets `border-destructive` on every box and `aria-invalid`.
    - All input handling stays as it is.
  - **Sign-up legal line:** it keeps its Terms and Privacy links, in `text-[13px] text-fg-3`.

- [ ] **Step 3: Check it.** Check all four cases at 1440px and 375px.
  - **`sign-in`:** submitting shows the error and the button's loading state. Clicking Google in the preview shows its spinner, because `signInWithOAuth` is stubbed.
  - **`sign-up`:** submitting moves to "Verify your email", and the code step works:
    - typing six digits calls `verifyOtp`
    - pasting "123456" fills every box
    - Backspace and the arrow keys move between boxes
    - Resend calls `resend`
    - "Back to sign up" returns to the form
  - **`sign-up-taken`:** shows the existing-account message.
  - **Keyboard:** Tab goes Google, Apple, email, password, show-password, submit, then the footer links.
  - **Network:** no request to `supabase.co`.
  - **Greps:** `grep -n "module.css" src/components/auth src/app/sign-in src/app/sign-up -r` prints nothing. The hex grep on every changed file except the two brand buttons prints nothing.

- [ ] **Step 4: Lint, build and commit in two parts, then push**
  - the auth components: `style: rebuild the auth components`
  - the two pages and the sign-up module: `style: rebuild sign-in and sign-up`

### Task 4: Account

**Files:**
- Modify: `src/app/account/page.tsx`, `src/components/ui/form-field.tsx`
- Delete: `src/app/account/page.module.css`

**Interfaces:**
- Produces: `FormField` gains an optional `htmlFor?: string`, set on its `label`. Callers that pass it give their input the same `id`. Callers without it render as today.

- [ ] **Step 1: Add preview cases.** Signed in, with `stubSupabase`. The `getUser` user has a 60-character email and a Google identity with its own email.
  - `account`: the base case.
  - `account-pending`: the same user with `new_email` set.
  - `account-one-identity`: only a Google identity, so Disconnect is disabled.
  - `account-code`: `updateUser` resolves `{ error: { code: "reauthentication_needed" } }` first, so saving a password moves to the code step.

  `DeleteMyAccount` gets `{ deleteMyAccount: { success: false, error: { code: "X", message: "Preview refused the delete" } } }`, using the `__typename`s the schema gives those objects. The flow then ends in its error and nothing signs out.

- [ ] **Step 2: Rebuild the page**
  - **Hero:** `CatalogHero` titled `Account`.
  - **Rows:** email and password are a `ul` with `divide-y divide-line border-y border-line`. Each row is `flex flex-wrap items-center gap-x-4 gap-y-3 py-4` and holds:
    - the label in `text-sm font-medium`
    - the value in `text-sm text-fg-2 break-all`
    - the pending-email notice in `text-[13px] text-fg-3`
    - the action button at the right

    An open editor takes the full row width below (`basis-full`). Its fields use `FormField` with `htmlFor`.
  - **Connected accounts:** under a `SectionHeading`, a list of rows with the same structure.
    - The brand logo sits in a `size-8` tile (`rounded-md bg-surface ring-1 ring-line-strong`).
    - When Disconnect is disabled because it's the only sign-in, show "Add another way to sign in first" under the row in `text-[13px] text-fg-3`, in place of the `title` attribute.
  - **Delete account:** a last row in its own `mt-10` block, with "Delete account", the hint text, and a `secondary` "Delete" button. The `AdminConfirmDialog` stays as it is.
  - **Unchanged:** every handler, its order and its copy.
  - Delete the module.

- [ ] **Step 3: Check it.** Check all four cases at 1440px and 375px.
  - **Email:** the 60-character email wraps, and Change opens the email editor.
  - **Password:** saving moves to the code step, with Resend and Cancel.
  - **Providers:** Connect and Disconnect call their stubs. The disabled Disconnect shows its reason.
  - **Delete:** the dialog opens and Escape closes it. Confirming ends in the preview's error message, with no sign-out.
  - **Labels:** every input is named by its label (inspect the accessibility tree).
  - **Network:** no request to `supabase.co`.

- [ ] **Step 4: Lint, build and commit in two parts, then push**
  - `form-field.tsx`: `feat: let form field labels point at their input`
  - the page and its module: `style: rebuild the account page`

### Task 5: Profile editor

**Files:**
- Modify: `src/app/profile/page.tsx`, `src/app/profile/ShowcaseEditor.tsx`, `src/components/ui/game-combobox.tsx`
- Delete: `src/app/profile/page.module.css`

**Interfaces:**
- Consumes: `UserAvatar` (Plan 4), `FormField` with `htmlFor` (Task 4), `SectionHeading` (Task 1).

- [ ] **Step 1: Add preview cases.** Signed in, with data for `GET_MY_PROFILE`, `GET_MY_SHOWCASE_CANDIDATES`, `UPDATE_MY_PROFILE`, `SET_PROFILE_SHOWCASE` and `GLOBAL_SEARCH`, plus `stubSupabase` covering `storage.from`.
  - `profile-edit`: a bio, three social handles, and pinned lists with 0, 1 and 3 games (3 is the maximum).
  - `profile-edit-noavatar`
  - `profile-edit-error`: `UpdateMyProfile` gets `{ __error: "Preview refused the save" }`.

  The page queries `GetMyShowcaseCandidates` twice, once for Platinums and once for the collection. The harness ignores variables, so both lists get the same sample. That's expected.

- [ ] **Step 2: Rebuild the page**
  - **Hero:** `CatalogHero` titled `Edit profile`, with the action `<Button variant="secondary" size="sm" href="/users/{id}">View profile</Button>`.
  - **"Profile" section** (under a `SectionHeading`):
    - The avatar is `UserAvatar` at `size-24 text-2xl`, with today's upload and remove buttons under it.
    - Display name and bio use `FormField` with `htmlFor`, `ui/input` and `ui/textarea`. The bio keeps its `{n}/{max}` hint.
  - **"Social links":** a `sm:grid-cols-2` grid of `FormField` and `Input`, one per network, labelled with the network's name.
  - **Each pinned list** (`ShowcaseEditor`):
    - A `SectionHeading` with `count` `{n}/{max}`.
    - An `ol` with `divide-y divide-line`. Each row holds the rank in `text-fg-3 tabular-nums`, a `w-10 aspect-[3/4] rounded-sm ring-1 ring-white/[0.06]` cover, the title (truncated), and the three `icon-sm` ghost buttons as today.
    - Then the combobox or the empty-candidates hint in `text-[13px] text-fg-3`.
  - **Save bar:** `sticky bottom-0 border-t border-line bg-bg py-3`, with no blur. The status text (`aria-live` as today) or `FormAlert` sits at the left and Save at the right.
  - **`GameCombobox` clear button:** gains `aria-label="Clear selection"`, `rounded-sm`, and the site focus ring.
  - Delete the module.

- [ ] **Step 3: Check it.** Check all three cases at 1440px and 375px.
  - **Pinned lists:** move up and down and remove work by keyboard, and the counts update. A full list (3/3) hides its picker.
  - **Save bar:** an edit shows "Unsaved changes", and the save bar stays visible while scrolling. `profile-edit-error` shows its message.
  - **Labels:** every input is named by its label.
  - **Combobox:** the clear button shows its ring when tabbed to.
  - **Network:** no request to `supabase.co`.
  - **Greps:** `grep -rn "styles\." src/app/profile` prints nothing.

- [ ] **Step 4: Lint, build and commit in two parts, then push**
  - `game-combobox.tsx`: `fix: name and ring the combobox clear button`
  - the two profile files and the module: `style: rebuild the profile editor`

### Wrap-up

- [ ] Delete `src/app/games/zz-preview/`, and check `git status --short` is clean.
- [ ] Run `find src/app src/components -name "*.module.css"`. Expected: only the out-of-scope pages, admin and `AdminFloatingToolbar`.
- [ ] Add a "Left by Plan 5" section to the carry-forward note.
- [ ] Tell the catalog session which shared components changed, with their commits.

# Web Redesign, Plan 6: Admin Shell, Shared Polish and Cleanup

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the admin shell, the admin dashboard, the users page and the admin toolbar on the new look. Make the game picker usable by keyboard. Close the shared-component leftovers from Plans 4 and 5. Delete the legacy CSS variables nothing uses anymore. Write the new web design skill.

**Architecture:**
- Tasks 1 to 3 rebuild the admin pieces this plan owns, with Tailwind and the existing components, and delete their CSS modules.
- Task 4 reworks `GameCombobox` into a real keyboard combobox, following the same pattern as `GlobalSearch` (Plan 4).
- Task 5 is a batch of small, independent fixes to shared components and to the pages Plan 5 rebuilt. Each gets its own commit.
- Task 6 deletes legacy CSS variables only where no file still uses them. It then writes the design skill and points the web `CLAUDE.md` at it.

**Tech Stack:** Next 15 (App Router), React 19, Apollo Client 3.12, Tailwind 4.1, shadcn `base-nova` (Base UI), Lucide icons.

**Spec:** `docs/superpowers/specs/2026-12-09-web-redesign-design.md`, sections "Visual system", "Anti-goals", "Build approach" (page 20, admin, and phase 3, cleanup). What earlier plans left is in `docs/superpowers/plans/2026-12-09-web-redesign-carry-forward.md`, under "Left by Plan 4" and "Left by Plan 5".

**Scope (agreed with the catalog session on 2026-12-11):**
- **Out of scope here.** The catalog session ports the web app to the new backend model on its own `catalog-model` branch. It owns:
  - the model-bound admin pages: games, game-versions, DLCs, bundles, trophy-lists, trophies and platforms
  - their shared `src/app/admin/page.module.css`
  - `GameEditModal`, `GameCloneModal`, `game-search-picker` and `game-family-search-picker`
  - the page-level Plan 4 leftovers on pages it rewires:
    - focus after removal
    - error-state counts and retry
    - the journal steppers and headings
    - the dashboard skeleton heading
    - the profile count shown twice, and the Share button height
    - `ActivityFeedEntry`'s dead props
    - the leaderboard tab values
    - the `GET_MY_GAMES_BY_STATUS` over-fetch

  Don't touch any of these.
- **This plan owns:**
  - `src/app/admin/layout.tsx`, `/admin` and `/admin/users`
  - `AdminFloatingToolbar`, `admin-feedback` and `cover-preview`
  - `Pagination`
  - `GameCombobox` and `PlatformPicker`'s clear button
  - the shared fixes in Task 5
  - the legacy-variable cleanup
  - the design skill
- **Later:** when the port deletes the last old CSS modules, the catalog session will say which variables are free, and a follow-up deletes them.

## Global Constraints

- **Plans 1, 3, 4 and 5 still bind.** Their Global Constraints cover:
  - colors, fonts, radius, hairlines and the banned list
  - focus rings, Lucide only, no new dependencies
  - the shared-checkout commit protocol, every push deploying, and never writing to production
  - copy rules, form labels tied to inputs, and previews that never reach real auth or storage

  Constraints file: `docs/superpowers/plans/2026-12-11-web-redesign-5-account-auth-legal.md` and the plans it lists.
- **Shared components keep every existing prop, unchanged.** The only interface change in this plan is `GameCombobox`'s new optional `label?: string`. The catalog session builds on all of them.
- **Admin page frame:** admin pages render inside the admin layout's `main` area, which supplies the padding. Each page starts with `CatalogHero`.
- **Admin behavior doesn't change.** That covers the access gate (signed out redirects; a non-admin sees "Admin access required"), role changes applying at once, mutations, toasts and messages.
- **Nav labels and page titles are sentence case:** "Game versions", "Trophy lists", "DLCs and expansions", "Users and roles".
- **Previews use the saved harness.**
  - Copy `.superpowers/preview-harness/harness.tsx` and `page.tsx` into `src/app/games/zz-preview/`, and never commit that folder.
  - `Preview({ data, signedIn = true, pending = false, children })` fakes Apollo by operation name. A `{ __error: "message" }` value fails an operation.
  - `stubSupabase(overrides)` replaces methods on the shared Supabase client.
  - Admin cases need `GetMe` returning a user whose `role` is `ADMIN`.
- **Checks per task:**
  - `npm run lint` and `npm run build` exit 0, building each commit's state.
  - The task's greps print nothing.
  - Browser checks at 1440px and 375px.
  - Tab presses for focus.
  - `git show --stat` confirms every commit is non-empty before pushing.

## Review Focus

- **The admin access gate.** These states are covered in Task 1:
  - signed out redirects to sign-in
  - signed in as a non-admin shows "Admin access required" and no admin data
  - an admin sees the shell
- **Admin on phones.** These are covered in Task 1:
  - The sidebar becomes a menu button opening a drawer.
  - Escape and the overlay close it.
  - Body scroll locks while it's open.
  - Focus moves into the drawer and back to the button.
- **The game picker by keyboard.** Task 4 covers it, on the profile editor's pinned lists:
  - open, type, arrow through, pick, clear and close
  - screen-reader names
  - the server-search mode with loading and empty states
- **Pagination on phones and for screen readers.** These are covered in Task 2:
  - The current page isn't shown by color only.
  - The range line shows.
  - The page-size control has a name.
  - Nothing overflows at 375px.
- **Deleting variables.** No page may lose a style. Task 6 deletes only variables with zero users (checked by script), never anything inside `@theme`. It then spot-checks the catalog-owned pages and admin subpages that still use the old modules.

---

### Task 1: Admin shell and dashboard

**Files:**
- Create (never commit): `src/app/games/zz-preview/` (copied from `.superpowers/preview-harness/`)
- Modify: `src/app/admin/layout.tsx`, `src/app/admin/page.tsx`
- Delete: `src/app/admin/layout.module.css`. Keep `src/app/admin/page.module.css`, which the catalog-owned subpages still import. Only `/admin` stops importing it.

**Interfaces:** No exports change. The layout keeps `adminLinks` as a plain array, so the catalog session can edit its entries.

- [ ] **Step 1: Add preview cases.** Each renders `<AdminLayout><AdminDashboardPage /></AdminLayout>` with data for `GetMe` and the dashboard's count queries.
  - `admin`: role `ADMIN`.
  - `admin-user`: role `USER`.
  - `admin-out`: signed out.
  - `admin-loading`: `pending`.

- [ ] **Step 2: Rebuild the layout**
  - **Desktop (from 1024px):** a two-column grid, `lg:grid-cols-[220px_1fr]`.
    - The sidebar is `sticky top-0 h-dvh overflow-y-auto border-r border-line py-8 pr-6`.
    - It starts with a heading link "Admin" (`heading-display text-[20px]`) to `/admin`.
    - Then come the nav groups. Each group label is `text-xs uppercase tracking-[0.1em] font-semibold text-fg-3`: "Content" and "People".
    - Each link is a row `flex items-center gap-3 rounded-md px-3 py-2 text-sm`: a 16px icon in `text-fg-3`, then the label.
      - Normal: `text-fg-2`, with `hover:bg-white/5 hover:text-fg`.
      - Active: `text-fg bg-white/[0.06]`, with `aria-current="page"`.
    - There's no chevron and no colored stripe.
  - **Main column:** `min-w-0 py-8 lg:pl-10`. The old 64px offset for the old header goes.
  - **Below 1024px:**
    - A top row with "Admin" and a ghost `icon-sm` menu button. It has `aria-expanded`, `aria-controls` and `aria-label` "Open menu" or "Close menu".
    - The button opens a drawer: `fixed inset-y-0 left-0 z-50 w-72 border-r border-line bg-surface p-6`, over a `fixed inset-0 z-40 bg-black/60` overlay. No blur.
    - Escape and the overlay close the drawer, and so does navigating, as today.
    - Opening moves focus to the drawer's first link, and closing returns it to the menu button.
    - Body scroll locks while it's open, as today.
  - **The access gate:** its logic stays. The denied state renders `EmptyState` inside `PageShell className="py-10"`, with the title "Admin access required" and the action "Back home".
  - **Nav labels:** Platforms, Games, Game versions, Trophy lists, Trophies, DLCs and expansions, Bundles, and Users and roles, with today's icons.

- [ ] **Step 3: Rebuild `/admin`**
  - **Hero:** `CatalogHero` titled `Admin`.
  - **Areas list:** one `ul` with `divide-y divide-line border-y border-line`, holding one row per area in nav order.
    - Each row is a `Link`, `flex items-center gap-3 py-3`, with the area's icon, its label, and its count at the right in `tabular-nums text-fg-3`. Rows with no count query (Game versions, Trophies, DLCs) show no count.
    - While a count loads, its spot shows a `Skeleton` (`h-3.5 w-8`).
  - **Dropped:** the subtitle, the "Admin Control Center" block and its pills, the mini stats, the stat cards and the quick-action descriptions. They repeat the nav, the counts or each other.
  - The page no longer imports `page.module.css`.

- [ ] **Step 4: Check it**
  - All four cases at 1440px and 375px.
  - At 375px: the menu opens and closes by click, Escape and the overlay. Tab stays reachable inside the drawer, focus returns to the button on close, and the page behind doesn't scroll.
  - At 1440px: the active link has `aria-current`, and Tab shows rings on every link.
  - Render the real catalog-owned games admin page (`src/app/admin/games/page.tsx`) inside `<AdminLayout>`, with an `{ __error }` answer for its list query. Confirm the new shell wraps it and its old styles still apply.
  - Run `grep -rn "layout.module.css" src/app/admin`. Expected: nothing.

- [ ] **Step 5: Lint, build and commit in two parts, then push**
  - the layout and its module: `style: rebuild the admin shell`
  - `page.tsx`: `style: rebuild the admin dashboard`

### Task 2: Users page and pagination

**Files:**
- Modify: `src/app/admin/users/page.tsx`, `src/components/Pagination.tsx`

**Interfaces:** `Pagination` keeps every prop. It's still used by catalog-owned admin pages.

- [ ] **Step 1: Add preview cases.** They render `<AdminLayout><AdminUsersPage /></AdminLayout>` with data for `GetMe` (`ADMIN`), `GetUsersAdmin` and `SetUserRole`.
  - `admin-users`: 20 users, one unnamed, one with a 60-character email, and `totalCount` 312.
  - `admin-users-empty`: no users.

- [ ] **Step 2: Rebuild the users page**
  - **Hero:** `CatalogHero` titled `Users and roles`, with `titleMeta` `1 user` or `N users`.
  - **Search:** `CatalogSearchField` with today's placeholder.
  - **List:** a `ul` with `divide-y divide-line border-y border-line`. Each row is `flex flex-wrap items-center gap-x-4 gap-y-2 py-3` and holds:
    - the name (`text-sm font-medium`; "Unnamed user" when empty)
    - the email (`text-[13px] text-fg-3 break-all`)
    - the joined date (`text-[13px] text-fg-3 tabular-nums`)
    - the role `Select` at the right, with `aria-label={`Role for ${name}`}` on its trigger
  - **Empty state:** `EmptyState` with the `Users` icon, titled `No users found`. When searching, the description is `No users match "{search}".`
  - **Dropped:** the subtitle and the "Role Management" panel.
  - **Unchanged:** role changes still apply at once.
  - The page no longer imports `page.module.css`.

- [ ] **Step 3: Rework `Pagination`**
  - **Range:** the left side reads `{from}–{to} of {totalCount}` (an en dash, not an em dash), followed by the page-size select.
    - The select's trigger has `aria-label="Rows per page"` and a visible `per page` after it.
    - The page counter stays as the sr-only text `Page {n} of {total}`.
  - **Current page:** gains `bg-white/[0.08] font-semibold`, so it isn't shown by color alone. Each page button is at least `h-9 min-w-9`.
  - **Under 640px:** the numbered buttons hide (`max-sm:hidden`), leaving the first, previous, next and last buttons and the range.
  - **Wrapper:** a `nav` with `aria-label="Pagination"`.

- [ ] **Step 4: Check it**
  - Both cases at 1440px and 375px.
  - The 60-character email wraps.
  - Changing a role calls `SetUserRole` and shows the toast.
  - Page 2 of 16 reads `21–40 of 312`.
  - At 375px there's no horizontal overflow, and only the arrow buttons show.
  - The current page has `aria-current` and a background.
  - Tab reaches every control with its ring.

- [ ] **Step 5: Lint, build and commit in two parts, then push**
  - `Pagination.tsx`: `fix: make pagination readable on phones and screen readers`
  - the page: `style: rebuild the admin users page`

### Task 3: Admin toolbar, feedback and cover preview

**Files:**
- Modify: `src/components/AdminFloatingToolbar.tsx`, `src/components/admin/admin-feedback.tsx`, `src/components/admin/cover-preview.tsx`
- Delete: `src/components/AdminFloatingToolbar.module.css`

**Interfaces:** All three keep their props. `GameEditModal`, `GameCloneModal` and `AdminConfirmDialog` stay as they are; the toolbar keeps rendering them as today.

- [ ] **Step 1: Add a preview case.** `toolbar` renders `<AdminFloatingToolbar />` with `GetMe` (`ADMIN`). A small child calls `useAdminMode().setCurrentEntity({ type: "game", id: "g1", title: "A Very Long Game Title That Goes On" })`. Add one `AdminFeedback` of each tone and a `CoverPreview` with a broken URL.

- [ ] **Step 2: Rebuild the toolbar**
  - **Expanded:** a panel `fixed bottom-6 right-6 z-50 w-72 rounded-lg border border-line bg-surface shadow-[0_12px_32px_rgba(0,0,0,0.5)]`.
    - The header holds the entity type label (`text-xs uppercase tracking-[0.1em] text-fg-3`), the title (`text-sm font-medium`, clamped to 2 lines), and a ghost `icon-sm` collapse button with `aria-label="Collapse admin toolbar"`.
    - Below it, a `divide-y` list of actions. Each is a full-width ghost row with its icon and label.
    - The delete action is neutral like the others; its confirm dialog keeps the destructive button.
  - **Collapsed:** a `size-11` round button, `bg-surface border border-line-strong`, with the `Settings` icon and `aria-label="Open admin toolbar"`.
  - Every `title` attribute used as a name becomes an `aria-label`.

- [ ] **Step 3: Restyle the two admin components on tokens.**
  - `admin-feedback`: `rounded-md`, with `border-line`. The error tone uses `border-destructive/40 text-destructive`; the others use `text-fg-2`.
  - `cover-preview`: `rounded-sm bg-surface`, with the empty text in `text-fg-3`.
  - Neither keeps any `var(--…)` legacy variable.

- [ ] **Step 4: Check it**
  - The toolbar expands, collapses and opens each modal.
  - The long title clamps.
  - At 375px the panel stays inside the screen.
  - Tab reaches the toolbar's buttons with rings.
  - Run `grep -n "var(--" src/components/AdminFloatingToolbar.tsx src/components/admin/admin-feedback.tsx src/components/admin/cover-preview.tsx`. Expected: nothing.

- [ ] **Step 5: Lint, build and commit** `style: rebuild the admin toolbar and admin notices`. Push.

### Task 4: Game picker by keyboard

**Files:**
- Modify: `src/components/ui/game-combobox.tsx`, `src/components/ui/platform-picker.tsx`, `src/app/profile/ShowcaseEditor.tsx`

**Interfaces:**
- Produces: `GameCombobox` gains `label?: string`. Every existing prop and its behavior stays.
  - When `label` is set, it renders as a visible `label` (`text-sm font-medium`) tied to the search input, and it names the trigger too.
  - Without it, the input's name is `placeholder`.
- Consumes: `ShowcaseEditor` passes `label="Add a game"` to both of its pickers. `admin/trophy-lists` is catalog-owned and stays unchanged.

- [ ] **Step 1: Add preview cases**
  - `combo`: a local list of 12 games, including one 90-character title.
  - `combo-server`: `onSearchChange` with a stubbed result list, loading for 500ms, then 5 results.
  - `combo-selected`: a value already set.
  - The `profile-edit` case from Plan 5, now with candidates.

- [ ] **Step 2: Rework `GameCombobox`.** Use the `GlobalSearch` combobox pattern.
  - **Trigger:** a real `button type="button"` with `aria-haspopup="listbox"` and `aria-expanded`, showing the selected title or the placeholder.
    - Enter, Space or ArrowDown opens it and focuses the search input.
    - The clear button sits beside the trigger as a sibling, not inside it, and keeps its label and ring.
  - **When open:**
    - **Search input:** `role="combobox"`, `aria-autocomplete="list"`, `aria-controls` (a `useId` listbox id), `aria-expanded="true"`, and `aria-activedescendant` set to the active option's id.
    - **Keys:**
      - ArrowDown and ArrowUp move the active option, and the active option scrolls into view (`block: "nearest"`).
      - Enter picks the active option.
      - Escape closes the list and returns focus to the trigger.
      - Tab closes it and moves on.
    - **Options:** a `role="listbox"` holding `role="option"` items, each with an `id` and `aria-selected`. Clicking still picks; use `onMouseDown` `preventDefault` so the input keeps focus.
    - **Status:** loading and "no games" lines sit in a persistent `role="status"` element whose text changes.
  - **Unchanged:** outside clicks close the list, and local filtering and server search work as today.

- [ ] **Step 3: `PlatformPicker`'s clear button** gains `aria-label="Clear search"`, `rounded-sm` and the site focus ring. Nothing else changes.

- [ ] **Step 4: Check it**
  - On `combo`: Tab to the trigger, then:
    - Enter opens it.
    - Typing filters.
    - ArrowDown to the 10th option scrolls it into view.
    - Enter picks it, the list closes, and the trigger shows the title.
    - Clear empties it.
    - Escape from an open list returns focus to the trigger.
  - Check the DOM roles and the `aria-activedescendant` updates.
  - On `combo-server`: the status announces loading, then the results.
  - On `profile-edit`: a pinned game can be added by keyboard alone, and the visible "Add a game" label is tied to the input.
  - Run `grep -rn "GameCombobox" src`. Its callers compile without changes, apart from `ShowcaseEditor`'s added `label`.

- [ ] **Step 5: Lint, build and commit in two parts, then push**
  - `game-combobox.tsx` and `platform-picker.tsx`: `fix: make the game picker work by keyboard`
  - `ShowcaseEditor.tsx`: `fix: label the pinned-game pickers`

  After pushing, the controller tells the catalog session that `label` landed, with the commit.

### Task 5: Shared polish

**Files:**
- Modify:
  - `src/components/CatalogHero.tsx`, `src/components/ui/form-field.tsx`, `src/components/auth/EmailForm.tsx`
  - `src/components/GlobalSearch.tsx`, `src/components/FilterTabs.tsx`, `src/components/PageSkeleton.tsx`
  - `src/components/SectionHeading.tsx`, `src/components/auth/AuthCard.tsx`
  - `src/app/account/page.tsx`, `src/app/profile/page.tsx`

**Interfaces:** No prop changes anywhere.

Each item is a separate commit. In each step, check the change in the preview before committing.

- [ ] **Step 1: `CatalogHero` titles on phones.**
  - The title row wraps (`flex-wrap`).
  - `titleMeta` drops `shrink-0` and keeps `whitespace-nowrap`, so on a narrow screen it moves under the title instead of squeezing it.
  - Check: `games` and `collection` at 375px, with a 40-character title in a temporary case. No word breaks mid-word.
  - Commit: `fix: let page titles keep whole words on phones`

- [ ] **Step 2: `FormField` hints and one label weight.**
  - `FormField` gives its hint an id (`useId`). When `htmlFor` is set and `children` is a single element, it clones that element to add `aria-describedby` with the hint's id. Otherwise it renders as today.
  - `FormField` labels and `EmailForm` labels both become `text-sm font-medium`.
  - Check: the profile bio's input reports its counter through `aria-describedby`.
  - Commit: `fix: tie form hints to their input and match label weights`

- [ ] **Step 3: Search status.**
  - `GlobalSearch` renders one persistent `role="status"` element inside the popup container.
  - Its text changes between "Searching...", "No results found for …" and empty, so screen readers announce it.
  - Check by typing on the `search` case.
  - Commit: `fix: announce search progress to screen readers`

- [ ] **Step 4: Scrolling tab rows.**
  - `FilterTabs`' inner scroller hides its scrollbar (`[scrollbar-width:none] [&::-webkit-scrollbar]:hidden`) and keeps scrolling by touch, wheel and keyboard focus.
  - Check: `collection` at 375px.
  - Commit: `style: hide the scrollbar under scrolling tab rows`

- [ ] **Step 5: The profile skeleton.**
  - Rebuild `PageSkeleton`'s `profile` variant to match `ProfileHeader`:
    - a round avatar block (`size-16 sm:size-[88px]`) beside a 40px name bar and a 13px date bar
    - a stats row of four blocks
    - a 6px bar
  - Then two `coverGridClass` rows of cover skeletons.
  - Check: switch between a loading and a loaded `profile` case at 1440px and 375px. The header shifts by no more than about 8px.
  - Commit: `style: shape the profile skeleton like the profile header`

- [ ] **Step 6: Long section titles.**
  - `SectionHeading`'s `h2` gains `min-w-0 break-words`.
  - Check: a 90-character title in a temporary case wraps, and its count stays on the row.
  - Commit: `fix: let long section titles wrap`

- [ ] **Step 7: The auth divider.**
  - `AuthDivider` drops `role="separator"`. The two hairlines become `aria-hidden` spans, and "or" stays plain text.
  - Commit: `fix: let screen readers read the auth divider`

- [ ] **Step 8: Account and profile editor details.**
  - **Account:** the disabled Disconnect gets `aria-describedby` pointing at its visible reason's `id`.
  - **Profile editor:**
    - The form's inputs, textareas and buttons get `scroll-mb-24` (`[&_input]:scroll-mb-24` and so on on the form), so a field reached by Tab isn't hidden behind the sticky save bar.
    - The avatar is wrapped in a `span` with `role="img"` and `aria-label="Your profile picture"` when there is a picture.
  - Check: on `profile-edit` at 375px, Tab to the last social field, which stays fully above the save bar. On `account-one-identity`, the Disconnect button's description is the reason.
  - Commit: `fix: keep tabbed fields clear of the save bar and name the account controls`

### Task 6: Cleanup and the design skill

**Files:**
- Modify: `src/app/globals.css`, `CLAUDE.md` (web), `docs/superpowers/plans/2026-12-09-web-redesign-carry-forward.md`
- Create: `.claude/skills/trophy-rooms-design/SKILL.md`

- [ ] **Step 1: List the variables that are free to delete**
  - For every custom property defined in `src/app/globals.css`, count its uses:
    - in every `.css`, `.tsx` and `.ts` file under `src`, excluding `globals.css`
    - in `var(...)` references inside `globals.css`, other than its own definition
  - Save the list of names with zero uses to the scratchpad.
  - Remove from that list anything defined inside a `@theme` or `@theme inline` block. Tailwind generates utilities from those.

- [ ] **Step 2: Delete them.**
  - Delete the free variables' definitions from the `:root` block, along with any comment that only explains a deleted group (the Switch palette, the cabinet palette, the old tints).
  - Expected among them:
    - the `--cabinet-*` palette, apart from `--cabinet-bone` and `--cabinet-shadow-red`, which catalog-owned pages still use
    - `--switch-*`, apart from `--switch-neon-red`
    - the unused `--tint-*`
    - `--nintendo-red-dark` and `--nintendo-red-light`
    - the `*-reading` page-shell variables
  - Re-run Step 1. Expected: no zero-use legacy variables left.

- [ ] **Step 3: Check nothing lost a style.** Build. Then take screenshots at 1440px of these, both before and after the deletion commit:
  - `/`
  - `/games`
  - one catalog-owned page each: `/bundles`, a `/games/title/…`, a `/dlcs/…` and `/games/new`, through the preview with sample data
  - `/admin/games` inside the shell

  The before and after screenshots should match.

- [ ] **Step 4: Write `.claude/skills/trophy-rooms-design/SKILL.md`.**
  - **Frontmatter:** name `trophy-rooms-design`, and a description saying it covers the web visual system and when to use it.
  - **Body sections, each checked against the code:**
    - the direction in one paragraph ("let the art do it")
    - the tokens table (colors with values and uses, Tailwind names)
    - type (Archivo Expanded through `heading-display`, Hanken Grotesk, sizes per heading kind, the only uppercase uses)
    - shape and depth
    - layout (`PageShell` widths, hairlines, rows versus cover grids, `coverGridClass`)
    - the components to reach for, with their real props:
      - `CatalogHero`, `SectionHeading` and `PageShell`
      - `CardCover`, with `cardLinkClass`, `cardTitleClass`, `cardSubClass` and `cardActionClass`
      - `FilterTabs`, `UserAvatar`, `TierProgress`, `AchievementCard`, `EmptyState`, `ErrorState`, `QueryState` and `PageSkeleton`
      - `FormField`, `LegalPage` and `GameCombobox`
    - state patterns (empty, filtered-empty, loading and error; "(you)" on your own rows)
    - trophy rules (tier rings, Platinum out of counts, descriptions hidden)
    - copy rules (sentence case, no em dashes, no filler, each number once, singular and plural)
    - the banned list
    - accessibility rules (focus rings, the `outline-none` gotcha in Tailwind 4, labels tied to inputs, keyboard comboboxes)
    - the preview harness (where it's saved, and never committing `zz-preview`)
    - the shared-checkout commit protocol
  - **Size and style:** under about 250 lines, in the owner's writing style (short sentences, no filler).
  - **iOS:** keep it out, apart from one line saying iOS still uses `trophy-cabinet-design` until its own redesign.

- [ ] **Step 5: Point the web `CLAUDE.md` at it.**
  - The "Visual Identity" section says web visual work follows `.claude/skills/trophy-rooms-design/SKILL.md`.
  - The "trophy cabinet" skill and `docs/branding/generate_cards.py` still apply to the iOS app, the App Store cards and the auth emails until their redesign.
  - Change nothing else in `CLAUDE.md`.

- [ ] **Step 6: Lint, build and commit in three parts, then push**
  - `globals.css`: `chore: delete the legacy CSS variables nothing uses`
  - the skill: `docs: add the web design skill`
  - `CLAUDE.md`: `docs: point web visual work at the new design skill`

### Wrap-up

- [ ] Delete `src/app/games/zz-preview/`. First copy any reusable new cases back into `.superpowers/preview-harness/page.tsx`. Then check `git status --short` is clean.
- [ ] Add a "Left by Plan 6" section to the carry-forward note, naming the variables still used by the catalog-owned pages and admin subpages.
- [ ] Tell the catalog session what changed (the `GameCombobox` `label` prop, `Pagination`'s look, the `CatalogHero` wrap, `FormField`'s `aria-describedby`), with commits.

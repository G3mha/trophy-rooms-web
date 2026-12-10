# Web Redesign, Plan 4: Player Pages

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the ten pages players use most after home and the game page. They are the games catalog, library, public profile, trophy room, dashboard, activity, leaderboards, collection, the two buylist pages and the play journal. Delete their CSS modules (about 3,200 lines).

**Architecture:**
- Each task rebuilds one page, or a pair of pages that share components, with Tailwind and the Plan 1 components. It also deletes that page's CSS module.
- Shared pieces are built in the first task that needs them:
  - `coverGridClass` in Task 2
  - `cardActionClass` and labelled `FilterTabs` in Task 3
  - `UserAvatar`, `formatTimeAgo`, `TIER_STYLES` and `ProfileGames` in Task 4
  - `BuylistItemCard` in Task 9
- Production has no data, so every page is checked on a temporary preview page. It renders the real page component with a fake Apollo link and a fake session (Task 1). Nothing about the preview is committed.

**Tech Stack:** Next 15 (App Router), React 19, Apollo Client 3.12, Tailwind 4, shadcn `base-nova` (Base UI), Lucide icons.

**Spec:** `docs/superpowers/specs/2026-12-09-web-redesign-design.md`, sections "Visual system", "Anti-goals" and "Build approach" (pages 3 to 12). What earlier plans left is in `docs/superpowers/plans/2026-12-09-web-redesign-carry-forward.md`.

**Scope split:** The carry-forward note calls the rest of the redesign "Plan 4". It's split into three plans, because one plan for 25 pages, admin and cleanup would run long past what one context holds.
- **Plan 4 (this one):** spec pages 3 to 12.
- **Plan 5:** bundles, DLC, the title picker, games/new, account, profile, sign-in and sign-up, and the legal pages. Its carry-forward items:
  - the sign-in card's brass edge
  - `BundleCard` truncation
  - the combobox and platform-picker clear buttons
  - the DLC page's `earnedAt`
  - `useTrophyTick` writing the browser clock
- **Plan 6:** admin, `Pagination`, the admin layout offset, then cleanup. Cleanup means:
  - old variables
  - leftover cabinet CSS
  - the new design skill
  - the `CLAUDE.md` pointer

## Global Constraints

- **Plans 1 and 3 still bind.** Their Global Constraints cover:
  - colors, fonts, radius, hairlines and the banned list
  - 150ms color and opacity transitions, focus rings, Lucide only, no new dependencies
  - the logo, the shared-checkout commit protocol, every push deploying, and never writing to production
  - heading sizes, and trophy descriptions staying hidden

  The plans are `docs/superpowers/plans/2026-12-09-web-redesign-1-foundation.md` and `docs/superpowers/plans/2026-12-10-web-redesign-3-home-and-game-page.md`.
- **Page frame:** every page here renders inside `<PageShell className="py-10">`, including its loading, error and not-found states.
- **Page heading:** `CatalogHero` with no `classes` prop. The profile pages are the exception: their h1 is the name in `ProfileHeader`.
- **Section heading row:**
  - The row is `flex items-baseline justify-between gap-4 border-b border-line pb-4`, as in `RecentPlatinums`.
  - The heading is an `h2` with `heading-display text-[24px]`.
  - On the right goes either a count (`text-sm tabular-nums text-fg-3`) or a link (`text-[13px] text-fg-2`).
  - The list under it is `divide-y divide-line`, with `py-3` rows.
- **Cover grids** use `coverGridClass` (Task 2), and their skeleton uses the same class.
- **No color for categories.**
  - Status, priority, item type, region and condition are `text-fg-2` text, with their Lucide icon where it helps.
  - Tier colors appear only on trophy tiers, plus the top-three medals on leaderboards.
  - `grep -nE "tint-|cabinet-|nintendo-red|#[0-9a-fA-F]{6}" <changed .tsx files>` prints nothing.
- **Copy:**
  - No em dashes.
  - Singular and plural are right: "1 item", "1 trophy", "1 day".
  - No subtitle sentences under headings.
  - No number shown twice on a page; keep the fullest version.
  - Labels are sentence case ("Open trophy room", not "Open Trophy Room"). Page titles keep their current words.
- **Your own rows** on activity and leaderboards show ` (you)` after the name in `text-fg-3`, with no background highlight.
- **Removal behaves as it does today:**
  - The library asks in a dialog.
  - The collection uses `confirm()`.
  - The buylist and journal remove at once.
  - The carry-forward note says to ask the owner before changing any of this.
- **Signed-in pages stay behind sign-in.** Library, dashboard, trophy room, collection, buylist and journal still render `RedirectToSignIn` when signed out.
- **Checks per task:**
  - `npm run lint` and `npm run build` exit 0.
  - The task's grep checks print nothing.
  - Each preview case is looked at in the browser pane at 1440px and 375px.
  - Keyboard focus is checked by pressing Tab. `grep -n "outline-none" <changed files>` must show no `outline-none` next to a `focus-visible:outline-*`.
  - Each deleted CSS module's import is gone: `grep -rn "page.module.css\|<Name>.module.css" <page dir>` prints nothing.

## Review Focus

- **Empty, filtered-empty and loading states are three different screens.**
  - Library, collection and buylist each show "empty" with a browse action, and "no matches" with a clear-filters action.
  - The loading skeleton has the page's real grid.
  - Tasks 3, 8 and 9 each have a preview case for all three.
- **Long text at 375px.**
  - A 90-character game title clamps to two lines on cards.
  - A 40-character user name truncates in leaderboard and feed rows, and the value or time column stays on screen.
  - Tasks 2, 6 and 7 include those cases.
- **Missing art and missing people.**
  - A cover-less game shows the letter fallback.
  - An unnamed user shows "Player XYZ" and initials.
  - A deleted user's profile and public buylist show "User not found".
  - Tasks 4, 6, 9 and 10 cover these.
- **Signed-out visitors on public pages.**
  - Profiles, the public buylist, activity and leaderboards render with no "(you)" markers.
  - The games page has no admin button.
  - Leaderboards show the sign-in line.
  - Tasks 2, 4, 6, 7 and 9 check signed out.
- **Library filtering moves to the client.**
  - Task 3 queries the library once and filters it in the browser.
  - The tab counts and the shown games must come from the same array, so they can't disagree, even after a removal refetch.
  - Task 3 checks that the counts match the cards on every tab, and that a removal still closes the dialog and shows its toast.

---

### Task 1: Search combobox roles, and the preview harness

**Files:**
- Modify: `src/components/GlobalSearch.tsx`, `src/lib/auth.tsx`
- Create (never commit): `src/app/games/zz-preview/harness.tsx`, `src/app/games/zz-preview/page.tsx`

**Interfaces:**
- Produces:
  - `export const AuthContext` from `src/lib/auth.tsx`. Today it's a module-private `const`.
  - For every later task, `Preview` in `harness.tsx`:

    ```tsx
    export function Preview(props: {
      data: Record<string, unknown>;
      signedIn?: boolean;
      pending?: boolean;
      children: React.ReactNode;
    }): JSX.Element
    ```

    `data` is keyed by GraphQL operation name.
  - `zz-preview/page.tsx` picks a case with `?case=<name>` from a `Record<string, ReactNode>`. Each later task adds its own cases.

- [ ] **Step 1: Export the auth context.** Add `export` to `const AuthContext` in `src/lib/auth.tsx`, with a one-line comment saying preview pages use it to stand in a session. Then lint and build. Commit it alone: `chore: export the auth context for preview pages`.

- [ ] **Step 2: Write the harness**

  `Preview` builds an `ApolloClient` in `useMemo` with:
  - `new InMemoryCache()`
  - an `ApolloLink` that returns `new Observable(o => { if (pending) return; o.next({ data: data[op.operationName] ?? null }); o.complete(); })`

  It wraps `children` in:
  - `ApolloProvider`
  - `AuthContext.Provider` with `{ isLoaded: true, isSignedIn: signedIn, user: null, userId: signedIn ? "preview-user" : null }`

  **Sample data rules:**
  - `data` is keyed by the operation name, which is the word after `query` or `mutation` in its file under `src/graphql/`. For example, the key for `GET_MY_GAMES_BY_STATUS` is `GetMyGamesByStatus`. Later tasks name the constants.
  - Every object carries `__typename`.
  - Every field the query selects is present, with `null` where empty.
  - A missing field shows as `Missing field` in the console and leaves the page loading.
  - Pages are imported straight from their route files, for example `import LibraryPage from "@/app/library/page"`.
  - Pages with `params` get a module-level `Promise.resolve({ id: "u1" })`.

- [ ] **Step 3: Watch the search fail the ARIA check.**
  - Add case `search`: `<GlobalSearch />` with data for the `GLOBAL_SEARCH` operation, holding 6 items (games, a bundle, a DLC, one without a cover).
  - Open `/games/zz-preview?case=search` and type `ze`.
  - Run `document.querySelector('[role=combobox]') === null && document.querySelector('[role=listbox]') === null` in the page.

  Expected: `true`.

- [ ] **Step 4: Add the combobox roles in `GlobalSearch.tsx`**
  - **Input:**
    - `role="combobox"` and `aria-autocomplete="list"`
    - `aria-expanded={open}`, where `open` is the condition that renders the popup today
    - `aria-controls={listboxId}`, using `useId()`
    - `aria-activedescendant={selectedIndex >= 0 ? optionId(selectedIndex) : undefined}`
    - `aria-label="Search games, DLCs and bundles"`
  - **Popup list:** the `ul` gets `role="listbox"` and `id={listboxId}`. Each `li` becomes the option itself, with:
    - `role="option"`, `id`, and `aria-selected={index === selectedIndex}`
    - `onMouseDown={e => e.preventDefault()}`, so the input keeps focus
    - `onClick` selecting the item
    - `onMouseEnter` as today

    The inner `button` goes away, so focus stays on the input and the arrow keys move the active option.
  - **Status lines:** "Searching..." and "No results" get `role="status"`.
  - **`/` guard:** becomes `if (!inputRef.current || inputRef.current.offsetParent === null) return;`.

- [ ] **Step 5: Check it passes**

  Re-run the Step 3 check. Expected: `false`.

  Then check by hand, typing `ze` again:
  - `aria-expanded` is `"true"`.
  - ArrowDown sets `aria-activedescendant` to the first option's id, and that option has `aria-selected="true"`.
  - Escape sets `aria-expanded` to `"false"`.
  - Enter on an option navigates.
  - Clicking an option navigates.
  - Tab from the input goes to the clear button, not into the list.
  - Press `/` on `/` (home): it focuses the hero search, as before.

- [ ] **Step 6: Lint and build, then commit** `GlobalSearch.tsx`: `fix: give the global search combobox and listbox roles`. Push.

### Task 2: Games catalog

**Files:**
- Modify: `src/app/games/page.tsx`, `src/components/CardCover.tsx`, `src/components/PageSkeleton.tsx`, `src/components/GameCard.tsx`, `src/components/GroupedGameCard.tsx`
- Delete: `src/app/games/page.module.css`

**Interfaces:**
- Produces:
  - `export const coverGridClass = "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-6"` in `CardCover.tsx`.
  - `PageSkeleton`'s `covers` and `cards` variants use it when no `gridClassName` is given. It replaces `COVERS_GRID` and `CARDS_GRID`.

- [ ] **Step 1: Add preview cases.** Use the data for `GET_GAMES`, `GET_PLATFORMS` and `GET_ME`.
  - `games`: 30 games, including:
    - 3 titles on two or more platforms
    - one 90-character title
    - one game with no cover
    - one game with 1 trophy
  - `games-empty`: no edges.
  - `games-loading`: `pending`.

  Open `games`. Expected today:
  - the card for the one-trophy game reads `1 trophies`
  - the hero shows three stat lines

- [ ] **Step 2: Rebuild the page**
  - **Frame:** `PageShell className="py-10"`.
  - **Hero:** `CatalogHero` titled `Games`, with `titleMeta` `{totalCount} games`. It has no `stats`. When the viewer is an admin or trusted user, the action is `<Button href="/games/new" size="sm">Add game</Button>`.
  - **Filters:** keep today's filter fields.
  - **Clear filters:**
    - Add `const DEFAULT_ORDER = "ACHIEVEMENT_COUNT_DESC"`.
    - Clear resets `orderBy` to `DEFAULT_ORDER`. Today it resets to `TITLE_ASC`, which isn't the default.
    - `showClear` is also true when `orderBy !== DEFAULT_ORDER`.
  - **Grid:** `coverGridClass`. The skeleton drops its `gridClassName`.
  - **Load more:** a `secondary` button reading `Load more`, centered, `mt-10`.
  - **Error action:** `Try again`.
  - Delete the module and its import.

- [ ] **Step 3: Fix the card sub-lines**
  - `GameCard` and `GroupedGameCard` show `1 trophy` or `N trophies`.
  - `tabular-nums` goes only on the count line, not on the platform-name line.
  - `GroupedGameCard`'s platform list is `line-clamp-2 text-[13px] text-fg-3`, not `cardSubClass`. That class has `truncate`, which fights a clamp.

- [ ] **Step 4: Check it**
  - All three cases at 1440px (6 columns) and 375px (2 columns).
  - The 90-character title wraps to two lines.
  - The cover-less game shows its letter.
  - The skeleton grid matches the real grid.
  - The `games` case with `GET_ME` set to an `ADMIN` shows `Add game`. Signed out, it doesn't.
  - Changing the sort shows "Clear filters", and clicking it restores "Most Trophies".

- [ ] **Step 5: Lint, build and commit in two parts, then push**
  - `GameCard.tsx` and `GroupedGameCard.tsx`: `fix: say 1 trophy, not 1 trophies, on game cards`
  - the rest: `style: rebuild the games catalog page`

### Task 3: Library

**Files:**
- Modify: `src/app/library/page.tsx`, `src/components/CardCover.tsx`, `src/components/CollectionItemCard.tsx`, `src/components/FilterTabs.tsx`
- Delete: `src/app/library/page.module.css`

**Interfaces:**
- Consumes: `coverGridClass` (Task 2).
- Produces:
  - `export const cardActionClass` in `CardCover.tsx`. It moves from `actionClass` in `CollectionItemCard.tsx`, which imports it now.
  - `FilterTabs` gains `label?: string`. When it's set, the tab row gets `role="group"` and `aria-label={label}`.

- [ ] **Step 1: Add preview cases.** Signed in, with data for `GET_MY_GAMES_BY_STATUS` and `CLEAR_GAME_STATUS`.
  - `library`: 9 games across all five statuses, including:
    - one with no cover
    - one with no platform
    - one 90-character title
    - none `DROPPED`
  - `library-empty`
  - `library-loading`

- [ ] **Step 2: Query once and filter in the browser**
  - Call `GET_MY_GAMES_BY_STATUS` with no variables.
  - `shown` is `games` filtered by `activeFilter`.
  - Each status tab gets `count` = the games with that status. The "All" tab has no count, because the title meta shows it.
  - Pass `label="Status"`.

- [ ] **Step 3: Rebuild the page**
  - **Frame and hero:** `PageShell py-10`. `CatalogHero` is titled `My Library`, with `titleMeta` `1 game` or `N games`. Remove `SummaryStats` and the hero stat.
  - **Grid:** `coverGridClass`. Each card is a `div.min-w-0` holding three things.
    - A `Link` with `cardLinkClass`, wrapping a `CardCover` and an `h3` with `cardTitleClass`.
    - A `cardSubClass` line: `{platformName} · {status label}`, or just the status when there's no platform.
    - A `Trash2` 14px button with `cardActionClass` and `aria-label={`Remove ${title} from library`}`. It opens today's dialog.
  - **Dropped from the card:** the description, the trophy count and the added date.
  - **Remove dialog:** loses its icon block. The copy and the destructive button stay.
  - **Empty states:** both stay, with their current copy.
  - Delete the module.

- [ ] **Step 4: Check it**
  - **Filtering:** click each tab. The shown cards match the tab, and its count equals the cards shown. "Dropped" shows the filtered-empty state with `View all games`.
  - **Removal:** remove a game in the preview. The dialog closes and the toast `Game removed from library.` shows. The harness returns the same list again, so the card comes back. That's expected.
  - **Keyboard:** Tab goes card link, remove button, next card. Escape closes the dialog.
  - **Widths:** 1440px and 375px.

- [ ] **Step 5: Lint, build and commit in two parts, then push**
  - `CardCover.tsx`, `CollectionItemCard.tsx` and `FilterTabs.tsx`: `refactor: share the card action style and label filter tab groups`
  - the page: `style: rebuild the library page`

### Task 4: Profile header, public profile and trophy room

**Files:**
- Create: `src/components/UserAvatar.tsx`, `src/components/ProfileGames.tsx`, `src/lib/format.ts`
- Modify:
  - `src/components/ProfileHeader.tsx`, `src/components/ProfileShowcases.tsx`, `src/components/RecentActivity.tsx`
  - `src/components/GameProgressCard.tsx`, `src/components/AchievementCard.tsx`, `src/components/index.ts`
  - `src/app/users/[id]/page.tsx`, `src/app/trophy-room/page.tsx`, `src/app/profile/page.tsx`
- Delete: `src/app/users/[id]/page.module.css`, `src/app/trophy-room/page.module.css`, `src/components/ProfileHeader.module.css`, `src/components/ProfileShowcases.module.css`, `src/components/RecentActivity.module.css`

**Interfaces:**
- Consumes: `coverGridClass` (Task 2).
- Produces:
  - **`UserAvatar`:** `export function UserAvatar({ name, userId, avatarUrl, className }: { name?: string | null; userId: string; avatarUrl?: string | null; className?: string })`.
    - It's a round box with `bg-surface ring-1 ring-line-strong font-semibold text-fg-2`, and `size-8 text-xs` unless `className` overrides it.
    - It shows `AppImage` with `alt=""` when there's a `avatarUrl`. Otherwise it shows `getInitials(name, userId)`.
  - **`formatTimeAgo`:** `export function formatTimeAgo(iso: string, now: Date = new Date()): string` in `src/lib/format.ts`.
    - It returns today's rules from `RecentActivity`: `just now`, `Nm ago`, `Nh ago`, `Nd ago`, `Nw ago`.
    - From 30 days on, it shows `Mon D` when the date is in the same year as `now`, and `Mon D, YYYY` otherwise. It uses `en-US`.
  - **`TIER_STYLES`:** `export const TIER_STYLES` in `AchievementCard.tsx`, renamed from its private `TIERS` (`label`, `ring`, `text` per tier).
  - **`ProfileGames`:**
    - `export type GameProgress`, the shape both profile pages declare today.
    - `export function ProfileGames({ progress, isOwnProfile }: { progress: GameProgress[]; isOwnProfile: boolean })`.
    - Pages import it from `@/components/ProfileGames`, not through `index.ts`, so each commit below builds on its own.
  - **Removed:**
    - `ProfileHeader`'s exported `getAvatarColor`.
    - Its one other caller, the `style={{ backgroundColor }}` on `src/app/profile/page.tsx`'s avatar. That page keeps its module styles until Plan 5.

- [ ] **Step 1: Write `format.ts` and check it** with this command:

  ```bash
  node -e 'import("./src/lib/format.ts").then(({formatTimeAgo:f})=>{const n=new Date("2026-12-10T12:00:00Z");console.log(["2026-12-10T11:59:40Z","2026-12-10T11:00:00Z","2026-12-08T12:00:00Z","2026-11-20T12:00:00Z","2026-03-04T12:00:00Z","2025-03-04T12:00:00Z"].map(d=>f(d,n)).join("|"))})'
  ```

  Expected: `just now|1h ago|2d ago|2w ago|Mar 4|Mar 4, 2025`.

  `RecentActivity` uses it in place of its own copy. `ActivityFeedEntry` switches in Task 6.

- [ ] **Step 2: Add preview cases.** Use data for `GET_USER`, `GET_USER_TROPHIES` and `GET_USER_GAME_PROGRESS`, or for the trophy room, `GET_ME`, `GET_MY_TROPHIES`, `GET_MY_GAME_PROGRESS` and `GET_MY_PROFILE`.
  - `profile`, the full case:
    - a bio, 3 social links and tier stats
    - 2 pinned lists
    - 5 recent trophies
    - 3 Platinums and 4 games in progress
  - `profile-bare`: no bio, links, pins, stats or progress.
  - `profile-done`: progress where every game has its Platinum.
  - `profile-missing`: `GET_USER` returns `user: null`.
  - `trophy-room`: signed in, the full case, own profile.

- [ ] **Step 3: Rebuild `ProfileHeader`.** There's no plate, box or brass.
  - **Top row:**
    - `UserAvatar` at `size-[88px] text-2xl`, `size-16` under 640px.
    - The name as an `h1` in `heading-display text-[40px]` (`text-[32px]` under 640px), with `break-words`.
    - Under the name, `Member since {Month YYYY}` in `text-[13px] text-fg-3`.
    - For your own profile, `Edit profile` (secondary, sm) and the share icon button sit at the right. They wrap under the name on phones.
  - **Platinum Master mark** (10 or more Platinums): a 22px round `bg-bg ring-1 ring-platinum` badge on the avatar's bottom-right, holding a `Trophy` 12px in `text-platinum`, with `aria-label="Platinum Master"`.
  - **Bio and links:**
    - The bio is `max-w-[64ch] text-fg-2`.
    - Social links are an inline list: the network name in `text-fg-3`, then the handle as a link, with the underline on hover and focus.
  - **Stats:** a `dl` with `flex flex-wrap gap-x-10 gap-y-4`. Each value is `heading-display text-[28px] tabular-nums` and each label `text-sm text-fg-2`, for Platinums, Trophies, Games and Completion.
  - **Tier bar:**
    - A `flex h-1.5 gap-0.5` bar of `rounded-sm` segments with `flexGrow: count`, colored `bg-gold`, `bg-silver` and `bg-bronze`.
    - Under it, a legend: each tier name in `TIER_STYLES[tier].text` (11px uppercase, tracking 0.1em, semibold), followed by its count in `text-fg tabular-nums`.
  - **Bottom:** the header ends with `border-b border-line pb-8`.

- [ ] **Step 4: Rebuild `ProfileShowcases`.**
  - Each pinned list is a `section` with the standard section heading row.
  - It holds an `ol` with `flex gap-4 overflow-x-auto pb-2`, where each `li` is `w-[132px] flex-none`.
  - Each item is a `Link` with `cardLinkClass`, holding a `CardCover`, then the rank number in `text-fg-3 tabular-nums` and the title with `cardTitleClass`.

- [ ] **Step 5: Rebuild `RecentActivity` as a list.** Each row has:
  - a `Trophy` 16px in `TIER_STYLES[tier].text`
  - the trophy title in `text-fg`
  - the game link in `text-fg-3`
  - `formatTimeAgo` at the right, in `text-[13px] tabular-nums text-fg-3`

- [ ] **Step 6: Build `ProfileGames` and use it on both pages**
  - **Platinums section:** shown only when there are some. Its heading has no count, because the header's Platinums stat already shows it.
  - **In progress section:** headed `In progress`, with the count of in-progress games. Both sections use `coverGridClass` grids of `GameProgressCard`.
  - **Under "In progress":**
    - With no progress at all: today's `EmptyState`. Your own profile keeps `Browse games`.
    - With every game platinumed: one line, `Every tracked game has its Platinum.`, in `text-fg-2`. Your own profile adds `Browse games`.
  - **Dropped:** subtitle lines, `PartyPopper` and the gradient blocks.
  - **`users/[id]`:** `ProfileHeader`, `ProfileShowcases`, `Recent activity` (no count; the list shows them), then `ProfileGames`.
  - **`trophy-room`:** the same with `isOwnProfile` and no recent activity.
  - **`GameProgressCard`:** the Platinum `Trophy` icon gets `text-platinum`.
  - Delete the five modules and swap the profile page's avatar style.

- [ ] **Step 7: Check it**
  - All five cases at 1440px and 375px, plus `profile` signed out.
  - A 40-character name wraps.
  - `profile-missing` shows "User not found".
  - On the trophy room, the share button copies the profile link and shows the toast.
  - Tab order goes Edit profile, Share, social links, pinned covers, game cards.
  - `/profile` still renders, with no avatar color.
  - Run `grep -rn "getAvatarColor" src/components/ProfileHeader.tsx src/app/profile`. Expected: nothing.

- [ ] **Step 8: Lint, build and commit in four parts, then push**
  - `UserAvatar.tsx` and `index.ts`: `feat: add a neutral user avatar`
  - `format.ts` and `AchievementCard.tsx`: `refactor: share time-ago formatting and tier styles`
  - `ProfileHeader`, `ProfileShowcases`, `GameProgressCard`, the profile page swap and their deleted modules: `style: rebuild the profile header and pinned lists`
  - `ProfileGames.tsx`, `RecentActivity.tsx`, the two pages and their deleted modules: `style: rebuild the public profile and trophy room`

  Each commit must build at its own state. Before pushing, check that by building `git archive <commit>` for each one, as Plan 1 describes for clean builds.

### Task 5: Dashboard

**Files:**
- Modify: `src/app/dashboard/page.tsx`
- Delete: `src/app/dashboard/page.module.css`

**Interfaces:** No new exports. Consumes `SummaryStats` and `AchievementCard`.

- [ ] **Step 1: Add preview cases.** Signed in, with data for `GET_ME`, `GET_MY_ACHIEVEMENTS` and `GET_MY_TROPHIES`.
  - `dashboard`: 5 trophies and 5 Platinums, one of them without a cover.
  - `dashboard-new`: zero counts and empty lists.
  - `dashboard-loading`

- [ ] **Step 2: Rebuild the page**
  - **Heading row:**
    - `h1` `Welcome back, {firstName}.` in `heading-display text-[40px]` (`text-[32px]` under 640px).
    - On the right, `Open trophy room` (primary, sm) and `Community activity` (secondary, sm). They wrap under the heading on phones.
  - **Dropped:** the "Latest milestone" panel and its tags. It repeats the first row of the lists below.
  - **Stats:** `SummaryStats` with Platinums, Trophies and Games tracked, followed by `border-b border-line pb-8`. It replaces the three `StatCard`s.
  - **Two sections:** in `mt-10 grid gap-12 lg:grid-cols-2`, each with the standard heading row.
    - `Trophies`, with a `View feed` link to `/activity`. It holds `AchievementCard` rows in a `divide-y` list.
    - `Your Platinums`, with an `Open room` link to `/trophy-room`. Each row is a `Link` to `/games/{id}` holding:
      - the cover at `w-10 aspect-[3/4] rounded-sm ring-1 ring-white/[0.06]`
      - the title
      - the date at the right, as `toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })` in `text-fg-3 tabular-nums`
  - **Empty states:** both stay.
  - **`DashboardSkeleton`:** rebuild it from `Skeleton` blocks in the same layout: a heading bar, three stat blocks, then two columns of `PageSkeleton variant="rows" header={false} count={5}`.

- [ ] **Step 3: Check it**
  - All three cases at 1440px and 375px.
  - The skeleton and the page line up when switching between `dashboard-loading` and `dashboard`.
  - Tab order goes the two buttons, then each section link, then the rows.

- [ ] **Step 4: Lint, build and commit** `style: rebuild the dashboard`. Push.

### Task 6: Activity feed

**Files:**
- Modify: `src/app/activity/page.tsx`, `src/components/ActivityFeedEntry.tsx`, `src/components/home/RecentPlatinums.tsx`
- Delete: `src/app/activity/page.module.css`, `src/components/ActivityFeedEntry.module.css`

**Interfaces:**
- Consumes: `UserAvatar`, `formatTimeAgo` and `TIER_STYLES` (Task 4), and labelled `FilterTabs` (Task 3).
- `ActivityFeedEntry` keeps its props. `highlight` now means "this is you".

- [ ] **Step 1: Add preview cases.** Use data for `GET_ACTIVITY_FEED`, `GET_RECENT_TROPHY_ACTIVITY` and `GET_ME`.
  - `activity`: 12 entries of both types and every tier, including:
    - 3 of your own, signed in
    - one unnamed user
    - one 40-character name
    - one 90-character game title
    - one entry 400 days old
  - `activity-empty`
  - `activity-out`: signed out.

- [ ] **Step 2: Rebuild the page**
  - **Hero:** `CatalogHero` titled `Activity Feed`, with no stats. The three counts were sampled from the loaded rows, so they're dropped.
  - **Filter:** `FilterTabs` with `label="Show"`. The tabs are `All activity` (`Gamepad2`) and `Platinums only` (`Trophy`).
  - **Feed:** a `divide-y divide-line` list.
  - **Empty:** `EmptyState` with `Inbox`, `No activity yet` and `Be the first to earn a trophy.`
  - **Dropped:** the info banner.

- [ ] **Step 3: Rebuild `ActivityFeedEntry`.** The row is `flex items-start gap-3 py-3`.
  - **Avatar:** `UserAvatar` (size-8) inside a `Link` to the profile, with `tabIndex={-1}` and `aria-hidden`, because the name link goes to the same place.
  - **First line:** the name link (`font-medium`), plus ` (you)` when `highlight`, then:
    - for a trophy, `unlocked`, then the trophy title
    - for a Platinum, `earned the Platinum for`, then the game link
  - **Second line** (trophies only): a `Trophy` 14px in `TIER_STYLES[tier].text`, then the game link in `text-fg-3`. A Platinum uses `text-platinum` on its icon in the first line.
  - **Time:** `formatTimeAgo`, right-aligned, `whitespace-nowrap text-[13px] tabular-nums text-fg-3`.
  - **Dropped:** the `100% Complete` tag and the hex colors.

- [ ] **Step 4: Recent platinums on home.** `RecentPlatinums` uses `formatTimeAgo` in place of `shortDate`. That closes the carry-forward "no year" item.

- [ ] **Step 5: Check it**
  - All cases at 1440px and 375px.
  - The 40-character name truncates and the time stays visible.
  - The 400-day entry shows its year.
  - Own rows read "(you)" when signed in, and don't when signed out.
  - Switching to "Platinums only" shows only Platinum rows.

- [ ] **Step 6: Lint, build and commit in two parts, then push**
  - the page, the entry and the two modules: `style: rebuild the activity feed`
  - `RecentPlatinums.tsx`: `fix: show relative dates in recent platinums`

### Task 7: Leaderboards

**Files:**
- Modify: `src/app/leaderboards/page.tsx`, `src/components/LeaderboardEntry.tsx`, `src/lib/avatar-utils.ts`
- Delete: `src/app/leaderboards/page.module.css`, `src/components/LeaderboardEntry.module.css`

**Interfaces:**
- Consumes: `UserAvatar` and `TIER_STYLES` (Task 4), and labelled `FilterTabs` (Task 3).
- Removes `getAvatarColor` and `AVATAR_COLORS` from `avatar-utils.ts`, because their last callers go in this task and Task 6.

- [ ] **Step 1: Add preview cases.** Use data for the four leaderboard queries and `GET_ME`.
  - `lb`: 25 rows, including:
    - your own at rank 4, signed in
    - one unnamed user
    - one 40-character name
  - `lb-fastest`: 10 rows, one with a 90-character game title.
  - `lb-empty`
  - `lb-out`: signed out.

- [ ] **Step 2: Rebuild the page**
  - **Hero:** `CatalogHero` titled `Leaderboards`.
  - **Tabs:** `FilterTabs` with `label="Board"`. The tabs are `Platinums` (`Trophy`), `Trophies` (`Medal`), `Games` (`Gamepad2`) and `Fastest Platinum` (`Zap`).
  - **Dropped:**
    - the description line under the tabs, since the labels now say what each board counts
    - the "Current podium" section, which repeats the top three rows
  - **List and empty state:** a `divide-y` list. Empty shows `EmptyState` with the tab's icon, `No entries yet`.
  - **Signed out:** under the list, `<p>`: `Sign in` (a link to `/sign-in`) ` to see your rank.`, in `text-sm text-fg-2`.

- [ ] **Step 3: Rebuild both entry rows.** Each row is `grid grid-cols-[32px_1fr_auto] items-center gap-3 py-3`.
  - **Rank:** ranks 1 to 3 show a `Medal` 18px in `TIER_STYLES.GOLD.text`, `TIER_STYLES.SILVER.text` and `TIER_STYLES.BRONZE.text`, with `<span className="sr-only">Rank N</span>`. Other ranks show the number in `text-fg-3 tabular-nums`.
  - **Player:** a `Link` holding `UserAvatar` and the name, with `min-w-0 truncate`, plus ` (you)` when `highlight`. In `FastestCompletionEntry`, the game link and the date sit on a second line in `text-[13px] text-fg-3 truncate`.
  - **Values:**
    - The primary value is `text-[15px] font-semibold tabular-nums` followed by its label in `text-fg-3`.
    - The secondary value is `max-sm:hidden text-fg-2`.
    - Fastest shows the time in `font-semibold`, over `completion time` in `text-[12px] text-fg-3`.

- [ ] **Step 4: Check it**
  - All cases at 1440px and 375px. At 375px the value column stays on screen and the long name truncates.
  - A screen reader text dump of rank 1 reads "Rank 1".
  - Run `grep -rn "getAvatarColor\|AVATAR_COLORS" src`. Expected: nothing.

- [ ] **Step 5: Lint, build and commit in two parts, then push**
  - the page, the entry and the modules: `style: rebuild the leaderboards`
  - `avatar-utils.ts`: `refactor: drop the colored avatar palette`

### Task 8: Collection

**Files:**
- Modify: `src/app/collection/page.tsx`, `src/components/CollectionItemCard.tsx`
- Delete: `src/app/collection/page.module.css`

**Interfaces:** Consumes `coverGridClass` (Task 2), and `cardActionClass` and labelled `FilterTabs` (Task 3).

- [ ] **Step 1: Add preview cases.** Signed in, with data for `GET_MY_COLLECTION` and `GET_COLLECTION_STATS`.
  - `collection`: 10 items. Include games and a bundle, a cover-less one, every combination of parts, sealed and complete, and notes. Leave `NTSC_J` with 0 items.
  - `collection-empty`
  - `collection-loading`

- [ ] **Step 2: Rebuild the page**
  - **Hero:** `CatalogHero` titled `My Collection`, with `titleMeta` `1 item` or `N items` from `stats.totalItems`. Drop `SummaryStats` and the hero stat. "Regional mix" was the same number as the total.
  - **Filters:** one row, `flex flex-wrap gap-x-8 border-b border-line`, holding two `FilterTabs` with `className="border-b-0"`:
    - `label="Region"`: `All` with no count, then each region with its count. No icons.
    - `label="Condition"`: `All items`, `Sealed` (with `sealedCount`) and `Complete` (with `completeCount`).
  - **Grid:** `coverGridClass`.
  - **Empty states:** both stay.
  - **Removal:** keeps `confirm()`.

- [ ] **Step 3: Fix `CollectionItemCard`**
  - Render the parts row only when it has something to show.
  - Drop the `title={label}` attributes, which repeat the visible label.
  - The edit and remove buttons get `aria-label={`Edit ${title}`}` and `aria-label={`Remove ${title}`}`.

- [ ] **Step 4: Check it**
  - All cases at 1440px and 375px. On phones the two tab groups wrap onto two lines.
  - Picking `NTSC-J` shows the filtered-empty state, and `Clear filters` resets both groups.
  - A card with no parts has no empty row (check in the inspector).

- [ ] **Step 5: Lint, build and commit in two parts, then push**
  - the card: `fix: drop the empty facts row on collection cards`
  - the page: `style: rebuild the collection page`

### Task 9: Buylist and public buylist

**Files:**
- Create: `src/components/BuylistItemCard.tsx`
- Modify: `src/app/buylist/page.tsx`, `src/app/users/[id]/buylist/page.tsx`, `src/components/index.ts`
- Delete: `src/app/buylist/page.module.css`, `src/app/users/[id]/buylist/page.module.css`

**Interfaces:**
- Consumes: `coverGridClass` (Task 2), and `cardActionClass` and labelled `FilterTabs` (Task 3).
- Produces:
  - `export type BuylistCardItem = { gameId: string | null; dlcId: string | null; bundleId: string | null; priority: "HIGH" | "MEDIUM" | "LOW"; notes: string | null; estimatedPrice: number | null; itemType: "GAME" | "DLC" | "BUNDLE"; displayTitle: string; displayCoverUrl: string | null }`
  - `export function BuylistItemCard({ item, onPurchased, onRemove, removing }: { item: BuylistCardItem; onPurchased?: () => void; onRemove?: () => void; removing?: boolean })`

- [ ] **Step 1: Add preview cases.** Use data for `GET_MY_BUYLIST`, `GET_BUYLIST_STATS`, `GET_ME`, `GET_USER` and `GET_USER_BUYLIST`.
  - `buylist`: 10 items of all types and priorities, including:
    - one with no price
    - long notes
    - one with no cover
  - `buylist-empty`
  - `buylist-public`: signed out.
  - `buylist-public-missing`: `user: null`.

- [ ] **Step 2: Build `BuylistItemCard`**
  - **Link:** a `Link` to the game, DLC or bundle, with `cardLinkClass`, wrapping a `CardCover` and the title with `cardTitleClass`.
  - **Sub-line:** a `cardSubClass` line with the type for DLCs and bundles only (`DLC · ` or `Bundle · `), then the priority icon (`ArrowUp`, `ArrowRight` or `ArrowDown`, 13px) and `High priority`, `Medium priority` or `Low priority`, in `text-fg-2`.
  - **Price:** `$12.99` in `text-[13px] tabular-nums text-fg-2`, only when it isn't null. The em-dash fallback goes.
  - **Notes:** `line-clamp-2 text-[13px] text-fg-3`, not `cardSubClass`, whose `truncate` fights the clamp.
  - **Actions:** when given, two `cardActionClass` buttons:
    - `Check` with `aria-label={`Mark ${title} as purchased`}`
    - `Trash2` with `aria-label={`Remove ${title}`}`, disabled while `removing`
  - **Dropped:** the added date and the colored badges.

- [ ] **Step 3: Rebuild `/buylist`**
  - **Hero:** `CatalogHero` titled `My Buylist`, with `titleMeta` from `stats.totalItems`.
  - **Share action:** `<Button variant="secondary" size="sm">`, showing `Share2` and `Share list`, or `Check` and `Copied` for 2 seconds after copying.
  - **Hero stat:** one stat, `$X estimated total`, shown when it's over 0.
  - **Filters:** a row like Task 8's, holding two groups:
    - `label="Priority"`: `All`, `High`, `Medium` and `Low`, with the stats counts.
    - `label="Type"`: `All`, `Games`, `DLCs` and `Bundles`, with the counts.
  - **Dropped:** `SummaryStats`.
  - **Grid:** `coverGridClass` of `BuylistItemCard` with both actions.

- [ ] **Step 4: Rebuild `/users/[id]/buylist`**
  - **Hero:** `CatalogHero` titled `{name}'s Buylist`, with `titleMeta` for the item count.
  - **Action:** `<Button variant="ghost" size="sm" href="/users/{id}">View profile</Button>`.
  - **Hero stats:** `$X estimated total` and `N high priority`, each only when over 0.
  - **Grid:** `BuylistItemCard` with no actions.
  - **Dropped:** the "Wanted items" panel heading, whose count pill repeated the meta.
  - **Empty and missing-user states:** both stay.

- [ ] **Step 5: Check it**
  - All cases at 1440px and 375px.
  - Filtering by `Low` with no low items shows the filtered-empty state and `Clear filters`.
  - The purchased button opens `MarkAsPurchasedModal`, and Escape closes it.
  - Share shows `Copied`.
  - Tab order goes card, purchased, remove.

- [ ] **Step 6: Lint, build and commit in two parts, then push**
  - the card and `index.ts`: `feat: add a shared buylist card`
  - both pages and their modules: `style: rebuild the buylist pages`

### Task 10: Play journal

**Files:**
- Modify: `src/app/journal/page.tsx`
- Delete: `src/app/journal/page.module.css`

**Interfaces:** Consumes `cardActionClass` (Task 3), `SummaryStats`, `CatalogSelectField`, `ui/input` and `Button`.

- [ ] **Step 1: Add preview cases.** Signed in, with data for `GET_MY_PLAY_JOURNAL`, `GET_MY_GAMES_BY_STATUS` and the two mutations.
  - `journal`: stats and 8 sessions over 3 days, including:
    - one with no cover
    - a 200-character note
    - two library games marked `PLAYING`
  - `journal-empty`: no sessions, with library games.
  - `journal-nolib`: no sessions and no library.

- [ ] **Step 2: Rebuild the page**
  - **Hero:** `CatalogHero` titled `Play Journal`, with no icon in the heading. The inline `style` goes.
  - **Stats:** `SummaryStats` with `Streak` (`1 day` or `N days`), `This week` and `All time`.
  - **Layout:** below the stats, `lg:grid lg:grid-cols-[340px_1fr] lg:gap-12`.
  - **Left: the form.** A `form` labelled by an `h2` "Log a session" in `heading-display text-[24px]`. Each field has a visible `label` (`text-sm text-fg-2`) tied to its control.
    - **Game:** a `CatalogSelectField`. Its first option is `Select a game`. Then come `<optgroup label="Playing">` and `<optgroup label="Library">`, each only when it has games, keeping today's order inside each. The `▶` prefix goes.
    - **How long:** two `Button variant="secondary" size="icon"` steppers (`Minus` and `Plus`) with `aria-label="15 minutes less"` and `aria-label="15 minutes more"`. Between them, the value in `tabular-nums`. Then the presets as `Button size="sm"`, `primary` when selected and `secondary` otherwise, with `aria-pressed`.
    - **When:** `Today`, `Yesterday` and `Other` as the same toggle buttons, plus a `ui/input` `type="date"` when `Other`.
    - **Notes:** `ui/input`, with today's placeholder.
    - **Submit:** a full-width primary `Log {duration}`.
  - **Right: the history.** One `section` per day, with a heading row `flex justify-between border-b border-line pb-2 text-sm`: the day label in `text-fg`, then the total in `text-fg-3 tabular-nums`. Under it, a `divide-y` list of sessions. Each row has:
    - the cover at `w-10 aspect-[3/4] rounded-sm ring-1 ring-white/[0.06]`, with a `bg-surface` block when there's no cover
    - the title
    - the meta (`platform · notes`) in `text-[13px] text-fg-3 line-clamp-2`
    - the minutes at the right in `tabular-nums`
    - a `cardActionClass` `Trash2` button with `aria-label={`Delete ${title} session from ${day label}`}`
  - **Empty state:** the description becomes `Log what you played and for how long.` (no em dash).

- [ ] **Step 3: Check it**
  - All three cases at 1440px and 375px. On phones the form stacks above the history.
  - The game select shows both groups.
  - Presets and stepper change the submit label.
  - `Other` shows the date field.
  - Tab order runs through the form, then the delete buttons.
  - Run `grep -n "—" src/app/journal/page.tsx`. Expected: nothing.

- [ ] **Step 4: Lint, build and commit** `style: rebuild the play journal`. Push.

### Wrap-up

- [ ] Delete `src/app/games/zz-preview/`. Confirm `git status --short src/app/games` shows nothing.
- [ ] Run `find src/app -name page.module.css` and confirm none of this plan's ten page folders appear.
- [ ] Add a "Left by Plan 4" section to the carry-forward note, listing anything deferred.

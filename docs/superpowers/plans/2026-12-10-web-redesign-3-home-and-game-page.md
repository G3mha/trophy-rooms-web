# Web Redesign, Plan 3: Home and Game Page

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the game page and the home page with the content and look the spec decided: trophy rows, a tier progress bar, a sidebar, tabs for editions and DLC, a cover wall, and the popular and recent-platinum sections.

**Architecture:**
- Task 1 rebuilds the shared trophy pieces: the trophy row, the list toolbar and a new tier progress bar. The DLC page and the dashboard pick them up unchanged.
- Tasks 2 and 3 rebuild the game page and the home page. Each page is split into a data component (`page.tsx`, which runs the queries and handlers) and view components that only take props. Production has no data, so a temporary preview page can render the views with sample data.
- Task 4 wires in the fields Plan 2 adds to the backend, and it only goes live after Plan 2 is deployed.

**Tech Stack:** Next 15 (App Router), React 19, Apollo Client 3, Tailwind 4, shadcn `base-nova` (Base UI), Lucide icons.

**Spec:** `docs/superpowers/specs/2026-12-09-web-redesign-design.md`, sections "Visual system", "Content (decided)" and "Game page header". The target look is `docs/superpowers/specs/2026-12-09-web-redesign-mockup.html`, with heading font B. What Plan 1 left for this plan is in `docs/superpowers/plans/2026-12-09-web-redesign-carry-forward.md` ("Plan 3" list).

**Backend contract (Plan 2, `trophy-rooms-backend/docs/superpowers/plans/2026-12-09-web-redesign-2-backend.md`):**
- **Already live:**
  - `Game.versions { id name slug coverUrl isDefault digitalOnly releaseDateFor(gameId: ID!) }`
  - `Game.gameFamily { platforms { id name slug } }`
- **Added by Plan 2, not live yet:**
  - `Achievement.earnedAt: DateTime`. It's null when signed out, not earned, or bulk-imported.
  - `Game.myCopy: GameCopy { platform { id name slug } isDigital firstPlayedOn lastTrophyAt }`. It's null when signed out or the game isn't in the library. `firstPlayedOn` is a date at 00:00 UTC, so format it in UTC.
  - `Query.popularGames(limit: Int = 6): [Game!]!`. It can return an empty list.

## Global Constraints

- **Everything in Plan 1's Global Constraints still binds.** That plan is `docs/superpowers/plans/2026-12-09-web-redesign-1-foundation.md`. It covers colors, fonts, radius, hairlines instead of boxes, the banned list, transitions, focus rings, Lucide only, no new dependencies, the logo, the shared-checkout commit protocol, every push deploying, and never writing to production.
- **Tokens available:**
  - Tailwind colors: `bg surface line line-strong fg fg-2 fg-3 bronze silver gold platinum destructive`.
  - Radii: `rounded-sm` (4px), `rounded-md` (6px), `rounded-lg` (8px).
  - Fonts: `font-sans` and the `heading-display` utility.
- **Heading sizes:**
  - Home headline: `heading-display text-[60px]`, `text-[36px]` under 640px.
  - Game title: `text-[50px]`, `text-[32px]` under 640px.
  - Section headings: `text-[24px]`.
  - Sidebar block labels: `text-xs uppercase tracking-[0.1em] font-semibold text-fg-3`. These are the only uppercase text besides tier names.
- **Copy:**
  - Home headline: exactly `Every game you own, in one place.`
  - Platforms line: exactly `PlayStation · Xbox · Steam · Nintendo · RetroAchievements`.
  - No subtitle sentences, tags or labels above headings. Show each number once.
- **The Platinum stays out of trophy counts and the progress bar,** as today. `notPlatinum` from `TrophyLists.tsx` is the rule.
- **Trophy descriptions stay hidden by default,** with a per-row eye toggle and a show/hide-all toggle.
- **No Plan 2 field ships before Plan 2 is live.**
  - Tasks 1 to 3 must not select `earnedAt`, `myCopy` or `popularGames`.
  - Task 4's first step is a gate. This request must return a result without a `GRAPHQL_VALIDATION_FAILED` error:

    ```bash
    curl -s -X POST https://api.trophyrooms.org/graphql -H 'content-type: application/json' --data '{"query":"{ popularGames(limit: 1) { id myCopy { isDigital } achievementSets { achievements { earnedAt } } } }"}'
    ```
- **Check keyboard focus by pressing Tab in a real browser.** Before committing, `grep -rn "outline-none" <changed files>` must show no `outline-none` next to `focus-visible:outline-*`.
- **Production has no game data.** Check the views on a temporary preview page at `src/app/games/zz-preview/page.tsx` that renders them with sample props. Delete it before committing.

## Review Focus

- **Signed-out visitors.**
  - The game page shows totals ("41 trophies", tier totals) with no earned fill, no tick buttons, no earned filter and no "Your copy".
  - Home shows "Sign up" instead of "Your library".
  - Tasks 2 and 3 check both states.
- **Games with odd lists.**
  - No trophy list: the page shows "No trophies yet", and no bar or "0 / 0".
  - Only extra (non-gating) lists: no bar and no Platinum block.
  - A list with only a Platinum: no bar.
  - Task 2's preview cases cover all three.
- **Ticking a trophy.**
  - The row, the counts and the bar change at once.
  - The earned date appears, and rolls back if the server refuses.
  - Finishing the list refetches so the Platinum shows as earned.
  - Task 4 checks this by reading the cache code and the optimistic path, since production can't be written to.
- **Long titles and missing art.**
  - A 90-character title must wrap in the game header, clamp in rows, and truncate cleanly in edition and DLC rows.
  - A missing cover or icon falls back without breaking layout.
  - Tasks 2 and 3 check both.
- **Plan 2 fields missing in production.** If Task 4 were pushed early, every game page query would fail. The gate step in Task 4 and the constraint above prevent it.

---

### Task 1: Trophy row, list toolbar and tier progress

**Files:**
- Modify: `src/components/AchievementCard.tsx`
- Delete: `src/components/AchievementCard.module.css`
- Modify: `src/components/TrophyLists.tsx`
- Delete: `src/components/TrophyLists.module.css`
- Create: `src/components/TierProgress.tsx`
- Modify: `src/components/index.ts`, `src/components/FilterTabs.tsx`, `src/components/ui/progress.tsx`

**Interfaces:**
- Produces:
  - `AchievementCard` keeps every prop and adds `earnedAt?: string | null`.
  - `export type TrophySort = "list" | "tier"`.
  - `export function sortTrophies<T extends { tier?: AchievementTier }>(trophies: T[], sort: TrophySort): T[]`. For `"list"` it returns the array as given, which is the API's list order. For `"tier"` it is `sortByTier`.
  - `TrophyToolbar` adds the optional props `sort?: TrophySort`, `onSortChange?: (sort: TrophySort) => void` and `sortLabel?: string`. The sort control renders only when `onSortChange` is given.
  - `TrophySet` adds `sort?: TrophySort`, with the default `"tier"` so the DLC page keeps today's order.
  - `TrophyGrid` keeps its name and becomes a list wrapper.
  - `export type TierCount = { tier: "GOLD" | "SILVER" | "BRONZE"; earned: number; total: number }`.
  - `export function TierProgress({ tiers, showEarned }: { tiers: TierCount[]; showEarned: boolean })`.

- [ ] **Step 1: Rebuild `AchievementCard` as a row**
  - **Layout:** a grid of the 52px icon, the text block, the tier label, the earned column, and the tick button when `onToggle` is set. Vertical padding is 12px.
  - **Icon:** 52px, `rounded-sm`, `p-0.5`, with a 1px inset ring in the tier color (`ring-bronze`, `ring-silver`, `ring-gold`, `ring-platinum`). The image is `alt=""`. The fallback is the Lucide `Trophy` at 20px in the tier color.
  - **Unearned rows** (`isCompleted === false`): the icon image gets `grayscale brightness-[0.65]` and the title is `text-fg-2`.
  - **Text block:**
    - Title in `text-[15px] font-medium`, clamped to 2 lines, with an sr-only tier name.
    - The description when revealed, in `text-[13px] text-fg-3`.
    - A meta line in `text-[13px] text-fg-3` with `gameName` and/or `{earnedPercent}% of players`.
    - The per-row eye toggle stays, as an icon-sm ghost button with `aria-expanded`.
  - **Tier label:** `text-[11px] uppercase tracking-[0.1em] font-semibold` in the tier color. Hide it under 640px, where the ring carries the tier.
  - **Earned column:** `text-[13px] text-right tabular-nums`.
    - With `earnedAt`: the date as `toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })` in `text-fg-2`.
    - `isCompleted` with no `earnedAt`: `Earned` in `text-fg-2`.
    - `isCompleted === false`: `Not earned` in `text-fg-3`.
    - `undefined`: render nothing.
  - **Tick button:** a 28px round button at the end, `border border-line-strong`, filled `bg-fg text-bg` with a 16px `Check` when earned. It keeps `aria-pressed` and `aria-label` as today, and uses the site focus ring.

- [ ] **Step 2: Rebuild `TrophyLists.tsx`**
  - `TrophyGrid`: `flex flex-col divide-y divide-line border-t border-line`.
  - `TrophyToolbar`: one row with `py-4 text-[13px]`, holding three controls.
    - **Earned filter:** `FilterTabs`, shown when `showFilter`.
    - **Reveal-all toggle:** a ghost text button with an `Eye`/`EyeOff` icon, `Show descriptions`/`Hide descriptions`, pushed right with `ml-auto`.
    - **Sort select:** the Task 2 `ui/select` at `h-8 text-[13px]`. The options are `sortLabel ?? "List order"` for `"list"` and `By tier` for `"tier"`.
  - `TrophySet`:
    - A `<details>` row with a hairline above.
    - The summary shows the chevron, then the name in `text-[15px] font-medium`, then the count in `text-fg-3 tabular-nums`.
    - The body sorts with `sortTrophies(achievements, sort)` and keeps the filter and empty texts.
    - No box.
  - `FilterEmpty` and the empty text are `text-sm text-fg-3 py-6`.

- [ ] **Step 3: Write `TierProgress.tsx`**
  - Render only tiers with `total > 0`.
  - **Bar:** `flex gap-[3px] h-1`, one segment per tier with `flex-grow: total`. Each segment is a `bg-white/[0.08] rounded-[1px]` track with a fill at `earned / total` width in the tier color. Draw the fill only when `showEarned`.
  - **Count row:** `mt-3.5 flex flex-wrap gap-x-8 gap-y-1 text-[13px] text-fg-2`. Each entry is an 8px dot in the tier color plus `<b class="text-fg font-semibold">{earned}</b> / {total} Gold` when `showEarned`, or `{total} Gold` when not.
  - The bar is `role="img"` with an `aria-label` like `2 of 3 gold, 9 of 14 silver, 20 of 24 bronze earned`.

- [ ] **Step 4: Carry-forward fixes**
  - `FilterTabs`: give each tab button `px-1`, so the inset focus ring clears the first glyph.
  - `ui/progress.tsx`: change `rounded-full` to `rounded-sm` and drop `transition-[width]`.
  - Export `TierProgress`, `TierCount`, `TrophySort` and `sortTrophies` from `src/components/index.ts`.

- [ ] **Step 5: Check**
  - `npm run lint` and `npm run build` exit 0, with no dev server running.
  - On the preview page, render rows for each tier: earned with a date, earned with no date, not earned, signed out (`isCompleted` undefined), a 90-character title, a null icon, a revealed description, and a row with `gameName`.
  - Render one `TierProgress` with `showEarned` both on and off, plus one with a zero-total tier.
  - Render the toolbar with sort, and a `TrophySet`.
  - At 1440px and 375px, Tab through the tick, eye, filter, reveal and sort controls. Each stop shows a ring.
  - Open `/dashboard` and a `/dlcs/<id>` URL if reachable. They may only show empty states, which is expected, but they must not throw.
  - Delete the preview page.
- [ ] **Step 6: Commit** `style: turn trophies into rows with a tier progress bar` (private-index protocol, don't push).

---

### Task 2: Game page

**Files:**
- Create: `src/app/games/[id]/GameDetail.tsx`
- Modify: `src/app/games/[id]/page.tsx`, `src/graphql/queries.ts` (`GET_GAME` only), `src/components/ExpandableText.tsx`
- Delete: `src/app/games/[id]/page.module.css`

**Interfaces:**
- Consumes: Task 1's row, toolbar, `TrophySet`, `TierProgress` and `sortTrophies`. Plan 1's `GameStatusSelector`, `BuylistSelector`, `CollectionSelector`, `FilterTabs`, `ExpandableText`, `PageShell`, `CardCover`'s letter-fallback style and `formatReleaseDate`.
- Produces:
  - `export interface GameDetailData`. It is today's `Game` interface from `page.tsx`, moved here, plus `versions: { id: string; name: string; slug: string; coverUrl?: string | null; isDefault: boolean; digitalOnly: boolean; releaseDateFor?: string | null }[]` and `gameFamily: { platforms: { id: string; name: string; slug: string }[] }`.
  - `export function GameDetail({ game, isSignedIn, myUserId, onToggle }: { game: GameDetailData; isSignedIn: boolean; myUserId?: string; onToggle: (achievementId: string) => void })`.
  - `page.tsx` keeps the queries, the admin-toolbar effect, `useTrophyTick` and the refetch-on-Platinum rule, and renders `<GameDetail>` inside today's `QueryState`.

- [ ] **Step 1: Extend `GET_GAME`**

  Add `versions { id name slug coverUrl isDefault digitalOnly releaseDateFor(gameId: $id) }` and `gameFamily { platforms { id name slug } }`. Do not add any Plan 2 field.

- [ ] **Step 2: Header**

  Use `PageShell` with `pt-10 pb-7`.
  - **Desktop:** `grid grid-cols-[200px_1fr_auto] gap-9 items-end`.
    - **Cover:** 200px at 3:4, `rounded-sm` with a `ring-1 ring-white/[0.06]`. With no cover, use the letter fallback.
    - **Title:** an h1 at `heading-display text-[50px]`, wrapping normally.
    - **Meta line:** `mt-3.5 text-sm text-fg-2`, with `·` separators in `text-fg-3`. It lists the developer, the release year (`new Date(releaseDate).getUTCFullYear()`), and the family's platform names joined by `, `. Skip any part that's missing.
    - **Actions:** the three selectors, in a `flex gap-2.5 flex-wrap` on the right.
  - **Under 768px:** a 120px cover beside the title and meta, with the actions on their own row below.

- [ ] **Step 3: Progress block**

  Render it only when the gating lists have at least one non-Platinum trophy. It's `grid grid-cols-[200px_1fr] gap-9 pb-7 border-b border-line`, and stacks under 768px.
  - **Left column:**
    - Signed in: `<strong class="heading-display text-[34px] tabular-nums">{completed} / {total}</strong>` over `trophies earned`.
    - Signed out: `{total}` over `trophies`.
  - **Right column:** `<TierProgress showEarned={isSignedIn}>`, counted from the gating non-Platinum trophies.

- [ ] **Step 4: Main column**

  The body is `grid grid-cols-[1fr_300px] gap-14 pb-20`, with a single column under 1024px where the sidebar follows the main column.
  - **Description:** `ExpandableText` with `maxLines={3}`, above the tabs.
  - **Tabs:** `FilterTabs` with `Trophies` (no count, since the progress block already shows it), `Editions` (only when `versions.length > 1`, with its count) and `DLC` (only when `dlcs.length > 0`, with its count). When only Trophies would show, render no tabs.
  - **Trophies tab:**
    - The toolbar with `showFilter={isSignedIn}`, the reveal toggle and the sort. The sort defaults to `"list"`. Its `sortLabel` is `Official order` when every gating set is `type === "OFFICIAL"`, otherwise `List order`.
    - Then `TrophyGrid` with the visible gating non-Platinum trophies, sorted.
    - Then `Extra lists` (`text-[15px] font-medium`) with the line `These don't count toward the Platinum.` in `text-sm text-fg-3`, and a `TrophySet` per extra set with `sort` passed through.
    - With no sets at all, show `EmptyState` with the title `No trophies yet`.
  - **Editions tab:** rows divided by hairlines.
    - A 40px cover thumbnail, `rounded-sm`, or the letter fallback.
    - The name in `text-[15px] font-medium`.
    - `Digital only` in `text-fg-3` when `digitalOnly`.
    - `formatReleaseDate(releaseDateFor)` on the right in `text-sm text-fg-2 tabular-nums`.
  - **DLC tab:** the same row shape. Each row links to `/dlcs/{id}` and shows `effectiveCoverUrl` and the name.

- [ ] **Step 5: Sidebar**

  The sidebar is a stack of blocks, each with a block label and a hairline below.
  - **Platinum** (only when there's a gating list with a Platinum or at least one gating trophy):
    - A 96px frame (`rounded-md p-[3px] ring-1 ring-inset ring-platinum`). It shows the Platinum's `iconUrl`, else the cover, else the letter fallback. It is `grayscale brightness-[0.6]` when signed in with no earned gating trophy, and in color otherwise.
    - Beside it: the Platinum title in `heading-display text-[24px]`, with an info popover holding its description. Keep today's Base UI Popover, restyled as `bg-surface border border-line rounded-lg p-3 text-sm max-w-64`.
    - A status line in `text-sm text-fg-2`:
      - signed out: `Earn every trophy` (no number: the progress block already shows the total)
      - earned: `Earned {date}`, using the signed-in user's trophy date
      - otherwise: `{left} trophies to go`, or `1 trophy to go`
    - **Holders:** `{n} holders` in `text-sm text-fg-2`, then up to 5 rows of name (`getDisplayName`) and short date in `text-fg-3`. After 5, add `and {n - 5} more`. Skip this when n is 0.
  - **Details:** a `dl` grid of `text-sm` rows with the term in `text-fg-2` and the value in `text-fg`. The rows are:
    - `Platform` (this release's `platform.name`)
    - `Released` (`formatReleaseDate`)
    - `Publisher`
    - `Genre`
    - `Age rating` (`esrbRating`)

    Skip null rows, and skip the whole block when all are null.

- [ ] **Step 6: Drop and clean up**
  - Delete the stat row, the screenshot gallery and lightbox, the `TrophySilhouette` import and `page.module.css`.
  - In `ExpandableText`, give the toggle `underline underline-offset-4 decoration-line-strong` at rest. This is from the carry-forward list.

- [ ] **Step 7: Check**
  - Lint and build exit 0.
  - On the preview page, render `GameDetail` with sample `GameDetailData` for each case at 1440px and 375px, both signed in and signed out (`isSignedIn` false):
    - (a) A full game: OFFICIAL list with Platinum plus 1 gold, 2 silver and 3 bronze; one extra set; 3 versions; 2 DLC; 7 holders; all details.
    - (b) No sets.
    - (c) Only an extra set.
    - (d) A gating list with only a Platinum.
    - (e) A 90-character title, no cover, no developer or release date.
  - Pass `onToggle={() => {}}` and never fire real mutations.
  - Tab through the header actions, tabs, toolbar, rows and the Platinum info trigger. Every stop shows a ring.
  - Delete the preview page.
- [ ] **Step 8: Commit** `style: rebuild the game page around trophy rows and a sidebar` (private-index protocol, don't push).

---

### Task 3: Home page

**Files:**
- Create: `src/components/home/CoverWall.tsx`, `src/components/home/RecentPlatinums.tsx`
- Modify: `src/app/page.tsx`, `src/components/Header.tsx`, `src/components/GlobalSearch.tsx`, `src/components/index.ts`
- Delete: `src/app/page.module.css`, `src/components/TrophyShelf.tsx`, `src/components/TrophyShelf.module.css`

**Interfaces:**
- Consumes: Plan 1's `GlobalSearch`, `Button`, `PageShell`, `Skeleton` and `CardCover` (for cover styling).
- Produces:
  - `export function CoverWall({ covers }: { covers: { href: string; title: string; coverUrl: string; platinumed: boolean }[] })`
  - `export function RecentPlatinums({ items }: { items: { id: string; userId: string; userName?: string | null; gameTitle: string; earnedAt: string }[] })`

- [ ] **Step 1: Data in `page.tsx`**
  - Keep `GET_GAMES` with `{ first: 60, orderBy: "ACHIEVEMENT_COUNT_DESC" }` and `groupGamesByTitle`. Add `gameIds: string[]` to each group.
  - The wall takes the first 8 groups that have a cover, each with `href: /games/title/{slug}`.
  - When signed in, query `GET_MY_TROPHIES` with `{ first: 100 }` and set `platinumed` when any of a group's `gameIds` has a trophy. Add `// shortcut: only the first 100 platinums mark covers; page through myTrophies if players pass that`.
  - Query `GET_RECENT_TROPHY_ACTIVITY` with `{ limit: 5 }`.
- [ ] **Step 2: Hero**
  - Use `PageShell` with `grid grid-cols-[1fr_520px] gap-16 items-center pt-[72px] pb-16`, stacking under 1024px.
  - **Left:**
    - the h1 headline
    - the platforms line (`mt-5 text-sm text-fg-2`)
    - `<GlobalSearch className="mt-8" />`
    - two buttons, `mt-[18px] flex gap-2.5`: `Browse games` (primary, `/games`), then `Your library` (secondary, `/library`) when signed in or `Sign up` (secondary, `/sign-up`) when signed out
  - **Right:** `<CoverWall>`. While `GET_GAMES` loads, show an 8-cover skeleton in the same grid. Hide the wall when there are no covers.
- [ ] **Step 3: `CoverWall`**
  - A `grid grid-cols-4 gap-3` of 3:4 `rounded-sm` covers with the white/6% ring, each a link with `alt=""` and an `aria-label` holding the title.
  - Columns 2 and 4 get `translate-y-7` from 768px up. This is a layout offset, not an animation.
  - A platinumed cover shows a 10px `bg-platinum` dot at bottom-left (`left-2 bottom-2`) with `shadow-[0_0_0_3px_rgba(11,11,12,0.8)]` and sr-only text `, platinum earned`.
  - Under 768px, show only the first 4 covers in one row.
  - Focus uses the site ring.
- [ ] **Step 4: `RecentPlatinums`, under the heading `Recent platinums`**
  - The section header is the h2 plus a right-aligned `Activity` link (`text-[13px] text-fg-2`, to `/activity`) above a hairline.
  - Each row is divided by hairlines:
    - an 8px `bg-platinum` dot
    - the user's name (`getDisplayName`) in `font-semibold`, linking to `/users/{userId}`
    - `earned the platinum in` in `text-fg-2`
    - the game title in `font-semibold`
    - on the right, the short date in `text-[13px] text-fg-3`, using the formatter `ActivityFeedEntry` already uses if it has one
  - Hide the section when there are no items.
- [ ] **Step 5: Drop and clean up**
  - Delete `TypedWord`, the spotlight, the picks grid with `useGridColumnCount`, the "Clear the list" steps, `TrophyCase`/`TrophyShelf`, `page.module.css`, `TrophyShelf.tsx` and its module.
  - Remove their exports from `index.ts`, then confirm `grep -rn "TrophyShelf\|TrophyCase\|TrophySilhouette" src` prints nothing.
  - In `Header.tsx`, don't render the header `GlobalSearch` on `/`, where the hero has its own.
  - In `GlobalSearch.tsx`, change the hero field to `rounded-md` and add `focus-within:border-fg` to both variants' field wrapper. This is from the carry-forward list.
- [ ] **Step 6: Check**
  - Lint and build exit 0.
  - Real `/` at 1440px and 375px with the `backend` preview (empty data): the hero renders, the wall and the platinums section are hidden, and there's no layout gap.
  - Render `CoverWall` and `RecentPlatinums` on the preview page with 8 sample covers (two platinumed, one long title) and 5 sample platinums. Check 1440px, 900px and 375px.
  - Tab through the hero search, buttons, wall covers and feed links. Each stop shows a ring.
  - Delete the preview page.
- [ ] **Step 7: Commit** `style: rebuild the home page with a cover wall and recent platinums` (private-index protocol, don't push).

---

### Task 4: Plan 2 fields: earned dates, "Your copy", popular games

**Files:**
- Modify: `src/graphql/queries.ts`, `src/graphql/mutations.ts`, `src/lib/use-trophy-tick.ts`, `src/app/games/[id]/GameDetail.tsx`, `src/app/games/[id]/page.tsx`, `src/app/page.tsx`
- Create: `src/components/home/PopularShelf.tsx`

**Interfaces:**
- Consumes: Task 2's `GameDetailData`/`GameDetail`, Task 1's `earnedAt` prop, and Plan 1's `GameCard`.
- Produces:
  - `GameDetailData` adds `myCopy?: { platform?: { id: string; name: string; slug: string } | null; isDigital?: boolean | null; firstPlayedOn?: string | null; lastTrophyAt?: string | null } | null`. Each achievement adds `earnedAt?: string | null`.
  - `export function PopularShelf({ games }: { games: { id: string; title: string; coverUrl?: string | null; achievementCount: number; trophyCount: number; platform?: { id: string; name: string; slug: string } | null }[] })`. It renders nothing when `games` is empty.

- [ ] **Step 1: Gate**

  Run the `curl` from Global Constraints. If the response contains `GRAPHQL_VALIDATION_FAILED`, stop and report BLOCKED: Plan 2 isn't live.

- [ ] **Step 2: Queries**
  - Add `earnedAt` to the `achievements` selection in `GAME_WITH_ACHIEVEMENTS_FRAGMENT`.
  - Add `myCopy { platform { id name slug } isDigital firstPlayedOn lastTrophyAt }` to `GET_GAME`.
  - Add `earnedAt` to `MARK_ACHIEVEMENT_COMPLETE`'s `achievement` selection.
  - Add `GET_POPULAR_GAMES`: `query GetPopularGames($limit: Int) { popularGames(limit: $limit) { id title coverUrl achievementCount trophyCount platform { id name slug } } }`.

- [ ] **Step 3: Tick cache**

  In `useTrophyTick`'s `writeTick`, also write `earnedAt: () => (earned ? new Date().toISOString() : null)`, next to `isCompleted`.

- [ ] **Step 4: Game page**
  - Pass `earnedAt` to each row.
  - When `isSignedIn && game.myCopy`, add a sidebar block labeled `Your copy`, placed after Platinum and before Details, with the same `dl` styling. The rows are:
    - `Platform` (`myCopy.platform.name`)
    - `Format` (`Digital` or `Physical` when `isDigital` isn't null)
    - `First played` (`firstPlayedOn` formatted with `timeZone: "UTC"`)
    - `Last trophy` (`lastTrophyAt` as a short local date)

    Skip null rows.
- [ ] **Step 5: Home**
  - Query `GET_POPULAR_GAMES` with `{ limit: 6 }`.
  - Render `PopularShelf` between the hero and Recent platinums. It has a section header `Popular this week` with an `All games` link to `/games`, and a `grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-5 pt-5` of `GameCard`s, 2 columns under 768px.
- [ ] **Step 6: Check**
  - Lint and build exit 0.
  - On the preview page:
    - `GameDetail` with `earnedAt` on some earned rows and null on others; the earned-with-no-date rows read `Earned`.
    - "Your copy" in three states: full; with `isDigital: null` and `firstPlayedOn: null`; and `myCopy: null`, where there's no block.
    - `PopularShelf` with 6 games and with 0.
  - Real `/` with the backend preview: the popular shelf is hidden on empty data, and no console errors appear.
  - Read `useTrophyTick` and confirm the optimistic tick sets both fields and a refused tick rolls both back. Don't tick in the browser, since that would write to production.
  - Delete the preview page.
- [ ] **Step 7: Commit**
  - Make two commits with the private-index protocol, and don't push:
    - `feat: show earned dates and your copy on the game page` (queries, mutations, tick hook, `GameDetail`)
    - `feat: show popular games on the home page` (`PopularShelf`, home query)
  - Note for the controller: push only after re-running the gate `curl`.

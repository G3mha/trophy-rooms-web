# Catalog Model Plan 3b: Port the web app to the new API

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every page of the web app runs on the new catalog API. That means the Game page with releases, library as runs, collection as copies, an add-a-copy flow that can create products, product pages in place of bundles, and the admin pages. It keeps the redesign's look, and it ships at launch.

**Architecture:** The work lives on branch `catalog-model` in the worktree `~/Developer/trophy-rooms/trophy-rooms-web-catalog`, never on `main`. Every task starts by merging `origin/main`, so the ShadCN redesign keeps flowing in. Apollo documents in `src/graphql/` are rewritten area by area. Codegen checks them against the backend's committed `schema.graphql`. Pages keep the redesign's markup and components, and change layout only where the model forces it.

**Tech Stack:** Next 15, React 19, Apollo Client, GraphQL codegen (as a validator), Tailwind 4, shadcn in the `base-nova` style, and Lucide icons.

**Spec:**
- The model: `~/Developer/trophy-rooms/trophy-rooms-backend-catalog/docs/superpowers/specs/2026-12-08-catalog-model-design.md`
- The look: `docs/superpowers/specs/2026-12-09-web-redesign-design.md`
- Per-operation mapping, page impact and new-model features: `docs/superpowers/plans/2026-12-11-catalog-model-3-api-mapping.md`
- The API additions this plan relies on come from backend Plan 3a: `trophy-rooms-backend` branch `catalog-model`, `docs/superpowers/plans/2026-12-11-catalog-model-3a-api-for-web.md`

## Global Constraints

- **Branch and worktree.** Work only in `~/Developer/trophy-rooms/trophy-rooms-web-catalog`, on branch `catalog-model`. Never commit to `main` or touch the shared checkout `trophy-rooms-web`. Push `origin catalog-model` at the end, and never merge. The ShadCN redesign session owns `main`.
- **Merge main first.** Every task starts with `git fetch origin && git merge origin/main`. Resolve conflicts by keeping the redesign's markup and styling and this branch's data code. If a shared component changed props, adapt the callers on this branch. Never edit a shared component's props or delete one without telling the controller, who tells the redesign session. Adding a new shared component is allowed: say so in the task report, and the controller tells the redesign session.
- **Who owns what (agreed with the redesign session on 2026-12-11).**
  - **Redesign session, on `main`:** the admin shell (`admin/layout.tsx`), the `/admin` dashboard markup, `/admin/users`, `AdminFloatingToolbar`, `Pagination`, and `GameCombobox` keyboard access. Its new optional `label` prop keeps the existing props. Merge these and keep their markup. This branch rewires only the dashboard's data.
  - **This branch:** the admin games, game-versions (becoming Editions), DLCs, bundles (becoming products), trophy-lists, trophies and platforms pages. It also owns `admin/page.module.css`, `GameEditModal`, `GameCloneModal`, `game-search-picker` and `game-family-search-picker`.
  - **Also this branch:** the redesign's leftover items on the pages it rewires. They're listed under "Left by Plan 4" in `docs/superpowers/plans/2026-12-09-web-redesign-carry-forward.md`. Each page's task picks up that page's items. When the port deletes the last old CSS modules, the task report lists which legacy CSS variables are now free, so the redesign session can delete them.
- **The look.** Follow the redesign spec: its tokens, `src/components/ui` (shadcn), Lucide icons only, sentence-case labels, and no em dashes in UI copy. Show each number once, with no filler subtitles or tags (the owner's UI rule). Keep AA contrast, visible focus states, and keyboard access to menus and dialogs. Add shadcn components through the CLI: `npx shadcn@latest add <name>`.
- **Links.**
  - A Game links by slug: `/games/<slug>`, plus `?release=<id>` for a specific release. Never by title or by a family id.
  - A Product links to `/products/<id>`, a DLC to `/dlcs/<id>`, a user to `/users/<id>`.
  - All of these come from one helper module, `src/lib/links.ts` (Task 2).
- **Ticks keep the server's dates.** `setRunAchievement` returns the run and any trophy. The cache takes `earnedAt` and progress from that answer, never from the browser clock.
- **Previews:**
  - **Public pages:** check them against the local API on `trophy_dev`, which holds the evidence build: about 39k games and the owner's restored runs and copies. Start it from `~/Developer/trophy-rooms/trophy-rooms-backend-catalog` with `npm run dev` (port 4000; its `.env` points at local `trophy_dev`). Run this app with `npm run dev -- -p 3100` and `.env.local` set to `NEXT_PUBLIC_GRAPHQL_URL=http://localhost:4000/graphql`. Don't start a second backend if one is already running on 4000.
  - **Signed-in states:** check them with the preview harness from Task 1, a fake Apollo link keyed by operation name. Never sign in with real credentials.
  - Never point anything at production.
- **Each task's gate:**
  - `npm run lint`
  - `npm run build`
  - `npm run codegen`: checks every document under `src/` against the schema. It must pass for the documents the task touched. Untouched old documents may still fail until their task, and the task report lists which fail.
  - A browser check at desktop and phone widths of each page the task touched.
- **Commits** are small conventional commits on `catalog-model`, with no attribution lines. Never commit `.env.local` or the preview harness.
- **Privacy page.** If a task adds a third-party data collector, `src/app/privacy/page.tsx` must name it. The product photos go to the Supabase storage the privacy page already lists, so no change is expected.

## Review Focus

- **Several runs of one release.** A player who replays a game has two Runs of the same release. Ticking on the Game page must go to the run shown as selected. Switching runs must show that run's ticks and progress, and the second run must never show the first run's trophy as its own. Task 3 checks pin this.
- **A brand-new player.** With no runs, copies, trophies or buylist items, every signed-in page shows its empty state, with no crash and no endless skeleton. Tasks 5 to 8 each check a signed-in user with no data.
- **Signed-out visitors.** Game, product, DLC, profile and catalog pages never send an auth-only query when signed out. The Game page shows the lists without tick boxes. Tasks 3, 6, 7 and 8 check this.
- **A failed write.** When a tick, run edit or copy write fails, a toast appears and the cache is left as the server last said, with no half-applied optimistic state. Tasks 3, 5 and 6 force an error through the harness.
- **Old URLs.** `/games/<old numeric id>`, `/games/title/<x>` and `/bundles/<id>` render the not-found page, not an error. Task 10 checks this.

---

### Task 1: Set up the branch, codegen and the preview harness

**Files:**
- Modify: `codegen.ts`, `.gitignore` (only if `.env.local` isn't ignored already)
- Create (never commit): `.env.local`, `src/app/games/zz-preview/harness.tsx`, `src/app/games/zz-preview/page.tsx`. Add `src/app/games/zz-preview/` to `.git/info/exclude`.

**Interfaces:**
- Produces:
  - `codegen.ts` reads `CODEGEN_SCHEMA`. It defaults to `../trophy-rooms-backend-catalog/schema.graphql` when that file exists, and otherwise uses `NEXT_PUBLIC_GRAPHQL_URL`. It writes `src/generated/graphql.ts` as today, and that output stays uncommitted.
  - `Preview({ data, signedIn, pending, children })`: copy the redesign session's harness (it has `stubSupabase` and `{ __error }` responses) from `~/Developer/trophy-rooms/trophy-rooms-web/.superpowers/preview-harness/` into `src/app/games/zz-preview/`, outside git. `data` is keyed by GraphQL operation name.
  - `/games/zz-preview?case=<name>` picks a case. Later tasks add their own cases.

- [ ] **Step 1:** Merge `origin/main`. Write `.env.local`. Change `codegen.ts` as described.
- [ ] **Step 2:** Run `npm run codegen` and record which documents fail against the new schema. It's expected to fail almost everywhere, and this list is the baseline. Put it in the task report.
- [ ] **Step 3:** Copy the harness and add one case, `smoke`, that renders a `Preview` holding a `<p>`. Open `/games/zz-preview?case=smoke` on port 3100.
- [ ] **Step 4:** Lint and build, then commit `codegen.ts` only: `chore: check GraphQL documents against the backend's committed schema`.

### Task 2: Data foundation, links and the tick hook

**Files:**
- Create: `src/lib/links.ts`
- Modify: `src/graphql/queries.ts` and `src/graphql/mutations.ts` (fragments, plus deleting the dead duplicates of the admin mutations), `src/lib/apollo-wrapper.tsx`, `src/lib/use-trophy-tick.ts` (renamed `use-run-tick.ts`), `src/lib/slug-utils.ts` (deleted once nothing imports it)

**Interfaces:**
- Produces:
  - In `links.ts`: `gameHref(slug: string, releaseId?: string)`, `productHref(id)`, `dlcHref(id)`, `userHref(id)`.
  - Fragments: `GAME_CARD_FIELDS` (Game: id, slug, title, coverUrl, firstReleaseDate, `releases { id platform { slug name } }`), `RELEASE_FIELDS`, `RUN_FIELDS` (id, status, progress, startedAt, finishedAt, completedAt, `release { id platform { slug name } edition { name game { id slug title coverUrl } } }`, device, method) and `PRODUCT_CARD_FIELDS`.
  - `useRunTick(runId)` returns `{ tick(achievementId, earned): Promise<void>, pending: Set<string> }`. It calls `setRunAchievement`. On success, it writes the returned run and trophy into the cache exactly as the server sent them. On error, it shows a toast through the existing toast helper and leaves the cache untouched.
  - Apollo `typePolicies`:
    - `Query.games` keyed by `["search", "platformSlug", "orderBy", "hasAchievements"]`, merging cursor pages.
    - `Query.products` keyed by `["releaseId", "search", "platformSlug"]`.
    - Drop the old `Query.achievements` policy.
- Rule: delete `mutations.ts`'s nine dead duplicates of `admin_mutations.ts`. The mapping, section 0, names them.

- [ ] **Step 1:** Merge `origin/main`. Write `links.ts`, the fragments, `useRunTick` and the policies.
- [ ] **Step 2:** Add harness cases:
  - `tick-ok`: a two-achievement list, where ticking one shows the server's `earnedAt`.
  - `tick-error`: the mutation errors, a toast shows, and the box stays unticked.
- [ ] **Step 3:** Run codegen. The new fragments and the tick mutation must pass. Then lint and build. Commit in three commits: links, fragments and policies, then the tick hook.

### Task 3: The Game page at `/games/[slug]`

**Files:**
- Create: `src/app/games/[slug]/page.tsx`. This route replaces `src/app/games/[id]` and `src/app/games/title/[slug]`.
- Modify: `src/app/games/[id]/GameDetail.tsx`, moved into `[slug]`, and the components it embeds: `GameStatusSelector` becomes a run control, plus `BuylistSelector`, `CollectionSelector`, `TrophyLists` and `AchievementCard`.
- Delete: `src/app/games/[id]/` and `src/app/games/title/`, once nothing links to them.

**Interfaces:**
- Consumes: `game(slug:)` with `editions { releases { … } includedDlcs }`, `relations`, `trophyHolders`, `achievementCount` and `trophyCount`; `release(id:) { gatingAchievementSets achievementSets { achievements { earnedPercent } } }`; `myRuns(gameId:)`; `myCollection`; `createRun`, `updateRun` and `useRunTick` (Task 2); the buylist add and remove calls (mapping, section 2).
- Page rules:
  - **The selected release** is `?release=<id>`. Otherwise it's the release of the viewer's most recently updated run of this game. Otherwise it's the Game's first-released Release. The release picker lists every Release as `platform · edition`, with editions grouped. The picker writes `?release=` with `router.replace`.
  - **Lists:** the Trophies tab shows the selected release's gating lists first, then its other visible lists, marked "Doesn't count toward the trophy". Achievement rarity shows `earnedPercent`, and nothing when it's null.
  - **Ticking:**
    - Signed out, there are no tick boxes.
    - Signed in, ticks go to the selected run.
    - The selected run is the viewer's most recently updated run of the selected release that isn't DROPPED.
    - If there's none, the first tick creates one with `createRun({ releaseId, status: PLAYING, deviceId: <the release's platform id>, method: NATIVE })`, then ticks it. This follows CLAUDE.md: a device equal to the release's platform preselects NATIVE.
    - When the viewer has several runs of the release, a run switcher shows `Run N · started <date> · <device>`.
  - **"Your play":** the viewer's runs of this game, with status, device and method, plus their trophy for the release. Status changes go through `updateRun`. Deleting a run asks for confirmation first.
  - **"Your copies":** the viewer's copies of products holding the selected release. "Add to collection" opens Task 6's flow with this release prefilled.
  - **Holders:** `trophyHolders`, as avatar and name rows linking to `userHref`.
  - **Relations:** "Remake of" and "Based on" links.
  - **DLC tab:** the game's DLC with links to `dlcHref`. This replaces the old owned-DLC toggles, since owning DLC now means owning a product that includes it.

- [ ] **Step 1:** Merge `origin/main`. Move and rewire the page.
- [ ] **Step 2:** Add harness cases:
  - `game-signed-out`
  - `game-no-runs`: the first tick creates a run.
  - `game-two-runs`: switching runs changes the ticks.
  - `game-tick-error`
- [ ] **Step 3:** Run the live check. On port 3100 against the local API, open `/games/the-legend-of-zelda-breath-of-the-wild` and a game with several platforms. Check the release picker, the lists, rarity and holders, signed out.
- [ ] **Step 4:** Run codegen for the page's documents, then lint and build. Commit per concern: route move, release picker, lists and ticking, your play and copies, holders and relations.

### Task 4: Catalog, home and search

**Files:**
- Modify: `src/app/games/page.tsx`, `src/app/page.tsx` and `src/components/home/*`, `src/components/GlobalSearch.tsx`, `src/components/GameCard.tsx`, `src/components/CatalogFilterPanel.tsx`
- Delete: `src/components/GroupedGameCard.tsx`, if nothing else uses it. The new Game is already the title.

**Interfaces:**
- Consumes: `games(first, after, search, platformSlug, orderBy, hasAchievements)` with `GAME_CARD_FIELDS`, `achievementCount` and `trophyCount`; `popularGames(limit: 6)`; `globalSearch`; `myTrophies`; `recentTrophyActivity`.
- Rules:
  - The six sort options keep their labels and map one to one onto `GameOrderBy`.
  - `groupGamesByTitle` goes.
  - Cards show the platforms from `releases`, deduplicated.
  - Every card and search result links with `gameHref`.
  - The home cover wall sorts by `ACHIEVEMENT_COUNT_DESC`, the shelf uses `popularGames`, and recent platinums link with `gameHref(slug, releaseId)`.
  - Search results group into games, products and DLC, linking with the helpers.

- [ ] **Step 1:** Merge `origin/main`. Rewire.
- [ ] **Step 2:** Live check `/` and `/games` against the local API: each sort, the platform filter, has-trophies, and paging two pages deep. Type "zelda" into the header search.
- [ ] **Step 3:** Run codegen for these documents, then lint and build. Commit.

### Task 5: Runs (library and journal)

**Files:**
- Modify: `src/app/library/page.tsx`, `src/app/journal/page.tsx`, `src/components/GameProgressCard.tsx`
- Create: `src/components/RunDialog.tsx`, which edits a run.

**Interfaces:**
- Consumes: `myRuns(status)`, `updateRun`, `deleteRun`, `createRun`, `platforms { compatibleWith }`, `myPlaySessions(runId, from, to)`, `logPlaySession(runId)`, `updatePlaySession`, `deletePlaySession`.
- Produces: `RunDialog({ run?, releaseId?, onDone })`, which creates or edits:
  - status
  - device: a platform picker that suggests `compatibleWith`, but suggests only and never blocks
  - method: `PlayMethod`, preselected NATIVE when the device equals the release's platform
  - subscription: `RunSubscription`, optional
  - copy: optional, from the viewer's copies of products holding the release
  - startedAt and finishedAt
  - notes
- Rules:
  - **Library** is a list of runs in status tabs: Playing, Backlog, Paused, Completed, Dropped. A release can appear twice. The row shows the game, the release's platform, and "on <device>, <method>" only when the device differs from the release platform, plus progress. A row links to `gameHref(slug, releaseId)`.
  - **Journal:** logging a session picks one of the viewer's runs, or starts one with `RunDialog`.

- [ ] **Step 1:** Merge `origin/main`. Build `RunDialog`, then the library and the journal.
- [ ] **Step 2:** Add harness cases:
  - `library-empty`
  - `library-two-runs-same-release`
  - `run-dialog-backward-compatible`: a PS1 release played on a PS2 shows "on PlayStation 2, backward compatible".
  - `journal-log-to-new-run`
  - `run-update-error`
- [ ] **Step 3:** Run codegen, lint and build. Commit per page, plus one commit for the dialog.

### Task 6: Collection, adding a copy, and products

**Files:**
- Modify: `src/app/collection/page.tsx`, `src/components/CollectionItemCard.tsx`, `src/components/CollectionSelector.tsx`
- Create: `src/components/AddCopyFlow.tsx` (it replaces `AddToCollectionModal.tsx`), `src/app/products/page.tsx`, `src/app/products/[id]/page.tsx`
- Delete: `src/app/bundles/`, `src/components/BundleCard.tsx`, `src/components/AddToCollectionModal.tsx`

**Interfaces:**
- Consumes: `myCollection`, `addCopy`, `updateCopy`, `removeCopy`, `productByBarcode`, `products(releaseId | search | platformSlug)`, `product(id)`, `createProduct`, `updateProduct`, `setProductImage(productId, side, path)`, `platforms`.
- Produces: `AddCopyFlow({ releaseId?, onDone })`, with these steps. The spec's "Adding products as you go" section describes them.
  1. **Find.** A barcode field (typed) calls `productByBarcode`. A search field lists `products(search:)`. With a `releaseId`, it lists `products(releaseId)` first.
  2. **Create the product if it's missing.** The fields are platform, format, region, variant, serial, barcode, name, which releases it holds (prefilled with `releaseId`), and included DLC. Front and back photos upload to the `product-images` bucket at `<productId>/front` and `<productId>/back` through the Supabase browser client, the way the profile avatar upload does today. Then call `setProductImage`. If the photo upload fails, the product is still created, and a toast says the photos can be added later from the product page.
  3. **Copy details:** condition, box, disc, manual, extras, sealed, price, purchase date and notes, then `addCopy`.
- Rules:
  - **Collection** lists copies with the product's region, format and variant. Stats and filters are computed on the client from `myCollection`, since `collectionStats` is gone.
  - **The product page** shows the product's images, its releases (linking to `gameHref`), its DLC, and the viewer's copies. The creator, TRUSTED and ADMIN users get an edit button.
  - **`/products`** browses `products(search, platformSlug)` with "Load more", replacing `/bundles`.
  - Removing a copy asks for confirmation.

- [ ] **Step 1:** Merge `origin/main`. Build `AddCopyFlow`, then the collection, the product page and `/products`.
- [ ] **Step 2:** Add harness cases:
  - `add-copy-by-barcode`
  - `add-copy-create-product`
  - `add-copy-photo-upload-fails`
  - `collection-empty`
  - `product-page-signed-out`
- [ ] **Step 3:** Live check `/products` and a product page against the local API: the owner's restored compilation Products, such as Super Mario 3D All-Stars.
- [ ] **Step 4:** Run codegen, lint and build. Commit per concern.

### Task 7: DLC and buylist

**Files:**
- Modify: `src/app/dlcs/[id]/page.tsx`, `src/app/buylist/page.tsx`, `src/app/users/[id]/buylist/page.tsx`, `src/components/BuylistItemCard.tsx`, `src/components/BuylistSelector.tsx`, `src/components/MarkAsPurchasedModal.tsx`

**Interfaces:**
- Consumes: `dlc(id) { game releases achievementSets }` with ticks through `useRunTick` (a DLC list ticks in the run of the selected release, as on the Game page); `myBuylist`, `buylistStats`, `userBuylist`, `addToBuylist`, `updateBuylistItem`, `removeFromBuylist`, `markAsPurchased`.
- Rules:
  - The DLC page shows `earnedAt` from the server.
  - Buylist items are a Release or a Product, and the filter tabs follow that.
  - "Mark as purchased" on a Release item opens `AddCopyFlow` with the release, then removes the buylist item. On a Product item, it goes straight to copy details.

- [ ] **Step 1:** Merge `origin/main`. Rewire.
- [ ] **Step 2:** Add harness cases: `buylist-empty`, `buylist-mark-release-purchased`, `dlc-signed-in-ticks`.
- [ ] **Step 3:** Run codegen, lint and build. Commit per page.

### Task 8: Player pages

**Files:**
- Modify: `src/app/trophy-room/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/users/[id]/page.tsx`, `src/app/activity/page.tsx`, `src/app/leaderboards/page.tsx`, `src/app/profile/page.tsx`, `src/app/account/page.tsx`, `src/components/ProfileHeader.tsx`, `ProfileGames.tsx`, `ProfileShowcases.tsx`, `RecentActivity.tsx`, `ActivityFeedEntry.tsx`, `LeaderboardEntry.tsx`, `SummaryStats.tsx`, `TierProgress.tsx`

**Interfaces:**
- Consumes: `User.trophyCount`, `achievementCount`, `stats { goldCount silverCount bronzeCount completionRate }`, `userRuns(userId)`, `myRuns`, `myTrophies`, `activityFeed`, `recentTrophyActivity`, `recentRunActivity`, the four leaderboard queries, `updateMyProfile`, `setProfileShowcase`, `deleteMyAccount`.
- Rules:
  - The progress grids group runs by game.
  - The public profile shows the in-progress runs from `userRuns`.
  - Feed entries are run and trophy events. A per-achievement row has no data source now, so drop it.
  - Every link uses `links.ts`.
  - `ShowcaseEditor` builds its candidates from `myTrophies` and `myRuns`, plus `autocompleteGames`.

- [ ] **Step 1:** Merge `origin/main`. The redesign's Plan 5 rebuilds `account` and `profile`. Merge its versions and rewire only their data.
- [ ] **Step 2:** Add harness cases for each page signed in with no data, plus the live public profile of the owner on the local API, `/users/<owner id>`. Look the id up with a read-only query on `trophy_dev`, and never print it in a commit or report.
- [ ] **Step 3:** Run codegen, lint and build. Commit per page.

### Task 9: Admin

**Files:**
- Modify: `src/app/admin/page.tsx`, `admin/games`, `admin/dlcs`, `admin/platforms`, `admin/trophies`, `admin/trophy-lists`, `admin/users`, `src/graphql/admin_queries.ts`, `admin_mutations.ts`, `src/components/admin/*`
- Replace: `admin/bundles` with `admin/products`, and `admin/game-versions` with an Editions section inside `admin/games`
- Delete: `src/app/games/new/`. Creating a game moves into `admin/games`.

**Interfaces:**
- Consumes:
  - from backend Plan 3a Task 6: `deleteGame`, `deleteRelease`, `deleteEdition`, `deleteDlc`, `updatePlatform`, `deletePlatform`, the platform launch-date mutations, `achievementSets(gameId, search)`, `AchievementSet.game`, and `UpdateAchievementSetInput.type`
  - plus the existing `createGame`, `updateGame`, `createEdition`, `updateEdition`, `createRelease`, `setReleaseDate`, `createDlc`, `createAchievementSet` (with `releaseIds` and an optional `dlcId`, which is set at create only), `updateAchievementSet` (with `releaseIds`), the achievement CRUD, `createProduct`, `updateProduct`, `deleteProduct`, `mergeProducts`, `setUserRole`, `relateGames`, `setCompatibility`
- Rules:
  - Tables use cursor paging with "Load more".
  - A delete that the API refuses shows the API's message.
  - Merging products names the product being kept.
  - The redesign's Plan 6 restyles admin on `main`. Merge it when it lands, and keep its markup.

- [ ] **Step 1:** Merge `origin/main`. Rewire each admin page, one commit per page.
- [ ] **Step 2:** Add harness cases: `admin-delete-refused`, `admin-merge-products`, `admin-create-game-with-release`.
- [ ] **Step 3:** Run codegen, lint and build.

### Task 10: Cleanup and the full check

**Files:**
- Delete: every document, component and route nothing uses any more.

- [ ] **Step 1:** Merge `origin/main`.
- [ ] **Step 2:** `npm run codegen` passes with zero errors across all of `src`.
- [ ] **Step 3:** The old URLs `/games/12345`, `/games/title/zelda` and `/bundles/1` render the not-found page.
- [ ] **Step 4:** Click through every route against the local API at desktop and phone widths: signed out live, and signed in through the harness. List each route checked in the report.
- [ ] **Step 5:** Lint and build. Push `origin catalog-model`.

## Calls Claude made writing this plan

- **Routes:**
  - The Game page moves to `/games/[slug]`, with `?release=`.
  - `/games/[id]` and `/games/title/[slug]` go away.
  - `/products` and `/products/[id]` replace the bundle pages.
  - `/games/new` moves into admin.
  - There's no separate run page: library rows open the Game page at that release, and `RunDialog` edits a run.
- **The first tick starts a run.** It's PLAYING, on the release's own platform, native. Several runs get a switcher. This keeps ticking one click, as it is today.
- **Dropped with the old model:**
  - owned-DLC toggles
  - DLC price and date
  - per-achievement feed rows
  - age rating
  - collection stats from the server (computed on the client now)
  - offset paging in admin
- **No sell-list or platform pages.** The web app has neither today.
- **Previews** use the local evidence build for public pages and the harness for signed-in states, because signing in needs the owner's credentials.

---
name: trophy-rooms-design
description: Trophy Rooms' web visual system ("let the art do it"), covering tokens, type, layout, the shared components and their props, state patterns, trophy and copy rules, accessibility, previews and the shared-checkout commit protocol. Use it for any visual work on the Trophy Rooms web app, such as a new page, a restyled component or an empty, loading or error state, so it matches the redesign.
---

# Trophy Rooms web design

This covers the web app and the auth emails. The emails live in `trophy-rooms-backend/scripts/email-templates.ts` with the tokens copied in as inline hex. iOS has its own skill with the same tokens, `trophy-rooms-ios/.claude/skills/trophy-rooms-design`.

The spec is `docs/superpowers/specs/2026-12-09-web-redesign-design.md`. Where it and the code differ, the code wins.

## Direction

Let the art do it. Game covers and trophy icons bring the color. The page around them stays near-black and quiet: hairlines instead of boxes, one display heading per section, and tier colors only on trophies. It shouldn't look like stock shadcn, a console dashboard or the old trophy cabinet (wood, brass, crimson, Anton). If something only adds decoration, leave it out.

## Tokens

They're defined in `:root` in `src/app/globals.css` and mapped to Tailwind in `@theme inline`.

| CSS var | Tailwind | Value | Use |
|---|---|---|---|
| `--bg` | `bg-bg` | `#0b0b0c` | Page background |
| `--surface` | `bg-surface` | `#121214` | Menus, dialogs, popovers, toasts, and the placeholder behind covers and avatars. Never a page section |
| `--line` | `border-line`, `divide-line` | `rgba(255,255,255,0.08)` | Hairlines between sections and rows |
| `--line-strong` | `border-line-strong` | `rgba(255,255,255,0.14)` | Input and secondary-button borders |
| `--text` | `text-fg`, `bg-fg`, `ring-fg` | `#edebe7` | Main text, primary button fill, focus ring |
| `--text-2` | `text-fg-2` | `#a19f9a` | Secondary text, nav links, icons, categories |
| `--text-3` | `text-fg-3` | `#858380` | Faint text: dates, counts, "Not earned" |
| `--bronze` | `text-bronze`, `ring-bronze`, `bg-bronze` | `#c08552` | Bronze tier |
| `--silver` | `text-silver`, `ring-silver`, `bg-silver` | `#a9adb3` | Silver tier |
| `--gold` | `text-gold`, `ring-gold`, `bg-gold` | `#d9b25f` | Gold tier |
| `--platinum` | `text-platinum`, `ring-platinum`, `bg-platinum` | `#c6dcea` | Platinum tier |
| `--destructive` | `text-destructive`, `bg-destructive` | `#e5534b` | Errors and delete confirms only |

- Every text color passes 4.5:1 on `bg`. The lowest is `text-3`.
- The tier colors are the only accents. They show on trophies and on the top three leaderboard medals, nowhere else.
- White at low alpha is fine for hovers and rings: `hover:bg-white/5`, `ring-white/[0.06]`.
- Hex values live only in `globals.css`, plus the Google and Apple sign-in buttons and their logos, which follow their brand rules.
- The old names (`--text-primary`, `--bg-secondary`, `--nintendo-red`, the `--page-shell-*` spacing and so on) are gone. `--radius` stays on purpose: nothing reads it, but it's shadcn's base variable.

## Type

- **Headings and big numbers** use the `heading-display` utility: Archivo at `font-stretch: 125%`, weight 560, tracking -0.015em, line height 1.05. Always mixed case.
- **Everything else** is Hanken Grotesk, the default `font-sans`. Add `tabular-nums` to counts and dates.

| Heading | Classes |
|---|---|
| Home headline | `heading-display text-[36px] sm:text-[60px]` |
| Game title | `heading-display text-[32px] sm:text-[50px]` |
| Page title (`CatalogHero`, profile name, dashboard) | `heading-display text-[32px] sm:text-[40px]` |
| Section heading (`SectionHeading`) | `heading-display text-[24px]` |
| Legal page section | `heading-display text-[22px]` |
| Big stat number (`SummaryStats`, profile header) | `heading-display text-[28px] tabular-nums` |
| Game page progress total | `heading-display text-[34px] tabular-nums` |

Uppercase appears in two places only:
- tier names: `text-[11px] font-semibold uppercase tracking-[0.1em]` in the tier color
- small labels that are the heading of their block: `text-xs font-semibold uppercase tracking-[0.1em] text-fg-3`. These are the game page's sidebar blocks and the admin nav groups. The admin toolbar's entity type uses the same style without `font-semibold`.

## Shape and depth

- **Radius:** `rounded-sm` (4px) on covers and icons, `rounded-md` (6px) on buttons and inputs, `rounded-lg` (8px) on dialogs, menus and popovers. `rounded-xl` and `rounded-2xl` are also 8px in the theme. `rounded-full` is for avatars, small round markers and the `icon-round` button only.
- **Covers and icons** get `ring-1 ring-white/[0.06]` so dark art doesn't melt into the page.
- **Shadows** only go under menus, dialogs and popovers: `shadow-[0_12px_32px_rgba(0,0,0,0.5)]`.
- **Hover** changes color or opacity, never position: `hover:text-fg`, `hover:bg-white/5`, `hover:bg-fg/90`. Use `transition-colors duration-150`. Nothing animates in, with one exception, edit in place.
- **Edit in place** keeps every box where it was, so the page turns editable without moving.
  - Fields have no border, padding or font of their own, and they sit in the container of the text they replace.
  - An outline drawn outside the text marks each field, and it grows out of the text as edit mode starts (`starting:outline-offset-0 starting:outline-transparent`).
  - New controls fade in with `starting:opacity-0`.
  - `motion-reduce:transition-none` turns both off. Leaving edit mode is instant.
- **Cursor:** `globals.css` gives every clickable control the pointer by what it is: buttons, `summary`, `select`, checkbox and file inputs, checkbox rows' labels and ARIA roles like `option` and `menuitem`. Disabled ones keep the arrow. Don't add `cursor-pointer`. Give a clickable element the right tag or role instead, which screen readers need anyway.

## Layout

- **Frame:** every page renders inside `<PageShell className="py-10">`, and so do its loading, error and not-found states. Forms (account) and legal pages use `width="reading"`.
- **Admin pages** sit in the admin layout's `main`, which supplies the padding. Each one starts with `CatalogHero`.
- **Sections** are split by `border-line` hairlines and whitespace. Boxes on `surface` only appear in overlays. Never put a card inside a card.
- **Lists are rows:** `divide-y divide-line`, with `py-3` on each row.
- **Grids are covers:** use `coverGridClass` from `@/components/CardCover` (`grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-6`). Pass the same class to the grid's skeleton.
- **Heading rows** keep the heading and its count, link or button on one line at every width.

## Components to reach for

Import from `@/components` unless a path is given. Check the file before adding a prop. The catalog session builds on these, so existing props don't change.

The catalog port deleted `GameStatusSelector`, `GroupedGameCard`, `RecentActivity`, `BundleCard`, `AddToCollectionModal`, `MarkAsPurchasedModal`, `Pagination` and `AdminFeedback`.

- **`PageShell`**: `width?: "standard" | "reading"`, `className?`, `children`. Standard is `max-w-[1240px]`, reading is `max-w-[720px]`. The gutter is `px-[clamp(16px,3vw,40px)]`.
- **`CatalogHero`**: `title`, `titleMeta?`, `action?`, `stats?: { icon, label }[]`.
  - It renders the page's h1 and the hairline under it.
  - `titleMeta` is faint text after the title, like "1,284 games". It wraps under long titles.
  - `action` sits on the right. `stats` is a row of icon plus label.
  - `classes` is legacy and ignored, so don't pass it.
- **`SectionHeading`**: `title`, `id?`, `count?: string`, `link?: { href, label }`. The count comes formatted ("12 games"). Pass a count or a link, not both: it renders whatever it gets.
- **`CardCover`** (`@/components/CardCover`): `src?`, `title`. It draws a 3:4 cover, or the title's first letter when there's no art. Build a card from it, `CardTitle` and the class strings in the same file:

  ```tsx
  <Link href={gameHref(slug)} className={cardLinkClass}>
    <CardCover src={coverUrl} title={title} />
    <CardTitle title={title} platforms={[release.platform]} />
    <p className={cardSubClass}>{release.edition.name}</p>
  </Link>
  ```

  - `CardTitle`: `title`, `platforms?`. The `h3` led by its platform logos, so they stay against the text however it wraps and the clamp never cuts them.
  - `cardTitleClass` clamps to two lines and underlines on hover and focus.
  - `cardSubClass` is one faint truncated line.
  - `CardAction` holds one `icon-round` button on the cover's top-right corner, like the pencil that edits a library or collection card. It shows when the card is hovered or holds focus, and always on touch screens, which can't hover. The card's root is `group/card relative`.
- **Links** come from `@/lib/links`: `gameHref(slug, releaseId?, runId?)`, `productHref(id)`, `dlcHref(id, releaseId?)` and `userHref(id)`. A game links by slug, never by id or title.
- **`PlatformIcon`**: `slug`, `name?`, plus `AppImage` props like `className` and `fallback`. One platform's logo from `/platforms/{slug}.svg`. `name` becomes its alt text and tooltip, so leave it out when text beside it already names the platform.
- **`PlatformIcons`**: `platforms: { slug, name }[]`. Logos in place of names, once each, sitting inline so text after them still truncates and clamps. A missing logo falls back to the name.
  - Cards and rows show platforms as logos beside the title: library, profile, collection, product and buylist cards through `CardTitle`, and dashboard and journal rows.
  - A game card lists every platform a game is on, often too many for the title line, so its logos get their own line.
  - Names stay where the platform is picked or read: pickers and filters, release choices, sentences, the Game page's Details and admin pages.
- **`GameCard`**: `slug`, `title`, `coverUrl?`, `achievementCount`, `releases?: { platform? }[]`. It links to the Game page and shows the releases' platform logos, or the trophy count when there are none.
- **Copies and regions** read as collectors write them, the same on iOS (`@/lib/product-labels`):
  - `CopyLine` (`@/components/CopyLine`): `copy`, `format`, `fallback?`. "Sealed", "CIB", "Boxed", "Box only" and so on, with "+ extras" after, then the condition ("CIB", a gap, "Good"). A loose copy is its medium's icon (`Disc`, `CardSim`, `Ticket`), and screen readers hear "Loose disc, Good". The logic is `completeness()`. Rows use `CopyLine`; cover cards put the shorthand on the cover as `CopyTag`, through `CardCover`'s `tag` (bottom-left corner), and only the condition under the title.
  - Cards, rows and filter tabs show `REGION_CODES` (NTSC-U, NTSC-J, PAL, PAL-AU, NTSC-K, NTSC-C, BR, Region free) through `productLine`, which leaves the format out. Pickers and product details use `REGION_OPTIONS`, "North America (NTSC-U)".
- **`FilterTabs`**: `tabs: { label, value, icon?, count? }[]`, `value`, `onChange`, `iconSize?` (16), `className?`, `label?`. These are text tabs with a 1px underline on the active one. `label` names the row for screen readers.
- **`UserAvatar`**: `userId`, `name?`, `avatarUrl?`, `className?` (default `size-8`). It shows initials without a picture. Its image has `alt=""`, so name the person in the text or link around it.
- **`TierProgress`**: `tiers: { tier: "GOLD" | "SILVER" | "BRONZE", earned, total }[]`, `showEarned`. It draws one bar segment per tier, sized by the tier's share, with per-tier counts under it.
- **`AchievementCard`**: `id`, `title`, `description?`, `iconUrl?`, `tier?`, `isCompleted?`, `earnedAt?`, `earnedPercent?`, `gameName?`, `revealDescription?`, `onToggle?`, `disabled?`.
  - Leave `isCompleted` undefined when nobody's signed in.
  - A null `earnedAt` shows "Earned" with no date.
  - Never pass `onToggle` for the Platinum.
  - Pass `disabled` while its tick saves: `disabled={pending.has(id)}` with `useRunTick`.
- **`TrophySet`**: `title`, `note?`, `achievements`, `filter`, `isSignedIn`, `defaultOpen?`, `sort?`, `renderAchievement`. One list, folded behind its name and count. `note` is a faint line under the title, like why the list doesn't count.
- **`GameProgressCard`**: `href`, `gameTitle`, `platforms?`, `lines?`, `gameCoverUrl?`, `earnedCount`, `totalCount`, `percentComplete`, `hasTrophy`, `trophyEarnedAt?`, `action?`. `href` is usually `gameHref(slug, releaseId)`. `lines` are faint lines under the title, like "Run 2". `action` is an `icon-round` button, like the library's edit pencil. The card puts it in a `CardAction`. The title's link stretches over the whole card, so the rest of the card still opens the game.
- **`RunStatusControl`**: `run?: { id, status }`, `onStart?`, `onDeleted?`. It replaced `GameStatusSelector` and has no `size`.
  - It changes one run's status in place, and deletes the run.
  - With no run it offers "Add to library", and picking a status calls `onStart(status)`, usually `useStartRun`'s start.
- **`RunPicker`** (`@/components/RunPicker`): `runs`, `run?`, `onSelect`, `className?`. It picks which of a release's runs the ticks go to. Pass `runsOf(runs, releaseId)` from `@/lib/runs`, so each run keeps its "Run N". The file also exports `pickerPopup`, the `SelectContent` class every picker uses: as wide as its longest label, within the screen.
- **`RunDialog`** (`@/components/RunDialog`): `run?`, `releaseId?`, `start?`, `onDone`, `onDeleted?`, `focusAfterDelete?`. It renders its own dialog.
  - With `run` it edits that run. With `releaseId` it starts one. With neither, the player picks a game and release first.
  - `onDone` gets the saved run's id, or nothing on cancel or delete.
  - After a delete, focus goes to `focusAfterDelete`, since the button that opened the dialog went with the run. That element is `tabIndex={-1}` or holds something tabbable.
- **`useStartRun(release, onStarted)`** (`@/lib/use-start-run`) returns `start(fields)`. It starts a run on the release's own platform, played natively. Only one start runs at a time, so a tick, "Add to library" and the run dialog meanwhile all get the same run. It resolves with the run's id, or undefined after a toast. A new run joins both the game's runs and `MyRuns` through `addNewRun(cache, run)`, which any other `createRun` should use too.
- **`useRunTick(runId?)`** (`@/lib/use-run-tick`) returns `{ tick, pending }`.
  - `tick(achievementId, earned, runId?)` waits for the server and stores its answer, so dates and progress are the server's.
  - A failed tick shows a toast and leaves the cache as it was.
  - `pending` is the set of achievement ids being saved.
- **`BuylistSelector`**: `releaseId?` or `productId?`, `variant?: "default" | "compact"`, `className?`.
- **`BuylistItemCard`**: `item`, `onPurchased?`, `onRemove?`, `removing?`. `item` holds exactly one of `release` and `product`, and links to the Game page at that release or to the product.
- **`CollectionSelector`**: `releaseId?`, `product?`, `compact?`. "Add to collection" for a signed-in viewer. It opens `AddCopyFlow` from a release, a product or a blank search. With `compact`, only the icon shows on phones, for a heading row.
- **`AddCopyFlow`** (`@/components/AddCopyFlow`): `releaseId?`, `product?`, `copy?`, `onAdded?`, `onDone`, `focusAfterRemove?`. It renders its own dialog.
  - It finds the product by barcode or search, adds the product when it's missing, then takes the copy's details.
  - With `product` it starts at the details. With `copy` it edits or removes that copy.
  - `onAdded` runs after a new copy is added, before `onDone`.
  - After a removal, focus goes to `focusAfterRemove`, since the button that opened the dialog went with the copy. That element is `tabIndex={-1}` or holds something tabbable.
- **`ProductForm`** (`@/components/ProductForm`): `product?`, `release?`, `barcode?`, `onSaved`, `onCancel`, `onSavingChange?`. It adds or edits a product with its front and back photos. It renders a dialog's body and footer, so put it inside a `DialogContent`. Editing, give `product` its `frontImageUrl` and `backImageUrl`: each saved photo shows with "Remove photo", which deletes the file after a confirm.
- **`CollectionItemCard`**: `copy`, `onEdit?`. One copy in the collection grid, linking to its product.
- **`ActivityFeedEntry`**: `entry`, `highlight?`. `entry` is a run or trophy row with `gameSlug` and `releaseId`. `highlight` marks the viewer's own.
- **`FastestCompletionEntry`**: `rank`, `userId`, `userName`, `gameSlug`, `gameTitle`, `releaseId`, `completionTimeHours`, `completedAt`, `highlight?`.
- **`ProfileGames`**: `trophies`, `runs`, `isOwnProfile`. A player's Platinums, then the games they're playing, one card per game.
- **Profile editing** happens in place, on `/trophy-room?edit`. `/profile` redirects there.
  - `ProfileHeader`'s `editor` prop puts each editor inside that part's own box: `avatar`, `name`, `bio`, the links row's `links` items, and the `actions` (Cancel and Save) where Edit profile and Share sat. The editors are `AvatarEditor`, `NameEditor`, `BioEditor` and `LinksEditor` from `@/components/ProfileEditor`.
  - Links edit in their row: each handle becomes a field with a remove button, and Add link offers the networks not yet there.
  - `ShowcaseEditors` keeps the pinned lists' cover grid, with move and remove buttons on each cover's corner. It shows all three lists, empty ones too.
  - They all read and write one `useProfileForm(profile, supabaseId, editing)` from `@/lib/use-profile-form`. It fills each time editing starts, and a new picture saves at once.
  - Cancel with unsaved changes asks before it discards them. Save returns to the profile.
- **`GlobalSearch`**: `placeholder?`, `className?`, `variant?: "hero" | "header"`, `shortcut?`. Results come grouped under Games, Products and DLC, and the arrow keys walk them in that order.
- **`EmptyState`**: `title`, `icon?`, `description?`, `action?`, `className?`. The icon is a Lucide icon, drawn at 32px.
- **`ErrorState`**: `title?`, `description?`, `action?`.
- **`QueryState`**: `isLoading?`, `skeleton?`, `error?`, `errorTitle?`, `errorDescription?`, `errorAction?`, `isEmpty?`, `emptyState?`, `children`. It shows loading, then error, then empty, then the content.
- **`PageSkeleton`**: `variant: "covers" | "cards" | "rows" | "detail" | "profile"`, `label?`, `header?`, `count?`, `gridClassName?`. Set `header={false}` when the page already shows its heading while loading.
- **`FormField`** (`@/components/ui/form-field`): `label`, `htmlFor?`, `required?`, `hint?`, `error?`, `className?`, `children`. Always pass `htmlFor`, and give the input the matching `id`. With `htmlFor` and a single child, it ties the hint to the input through `aria-describedby`.
- **`LegalPage`** (`@/components/LegalPage`): `title`, `updated`, `children`. It renders at reading width with the date in the hero's stats. The children are `section`s holding `h2`, `p` and `ul`.
- **`GameCombobox`** (`@/components/ui/game-combobox`): `games`, `value`, `onChange`, `label?`, `placeholder?`, `disabled?`, `excludeIds?`, `onSearchChange?`, `loading?`.
  - Pass `label` unless a visible label already sits beside it.
  - With `onSearchChange`, `games` is the server's result list for the typed term.
- **`AdminConfirmDialog`** (`@/components/admin`) and **`AdminFormDialog`** (`@/components/admin/admin-form-dialog`) take `finalFocus?`, where focus goes when they close. After a delete or merge removes the row whose button opened the dialog, use `useFocusAfterRemove()` from the form dialog's file: put `target` on the list, call `removed()` once the write went through, and pass its `finalFocus`.
- **`Button`**: `variant` is `primary` (the default), `secondary`, `ghost`, `destructive` or `link`. `outline` looks the same as `secondary`. `size` is `sm`, `md`, `lg`, `icon`, `icon-sm`, `icon-xs` or `icon-round`. `href` makes it a link, and `loading` adds a spinner. `destructive` belongs in confirm dialogs only.
  - `variant="secondary" size="icon-round"` is for an icon that shares a row or a card with other content: edit, delete, merge, mark as purchased, sync, link. It's the web's match for iOS's `.buttonStyle(.icon)`. The circle is 32px, it sizes its own icon, and clicks count out to 44px, so keep 12px (`gap-3`) between two of them. Always give it an `aria-label` that names the thing, like "Edit Hades, PlayStation 5". On the account page an X at the end of a row opens `RemoveDialog` from `shared-account`, which says what goes away.

## State patterns

- **Loading:** a `PageSkeleton` shaped like the real layout, inside the same `PageShell`.
- **Error:** `QueryState` shows `ErrorState` with the error message and a secondary button, usually "Try again".
- **Empty:** `EmptyState` with one next step, like "Browse games".
- **Filtered-empty:** it gets its own title ("No items match your filters") and a secondary "Clear filters" button. Never show the first-run copy when a filter caused the empty list.
- **Your own rows** on activity and leaderboards add ` (you)` after the name, in `text-fg-3`. There's no background highlight.

## Trophy rules

- Icons sit inside a 1px inset ring in their tier color (`p-0.5 ring-1 ring-inset ring-gold`).
- Unearned trophies get `grayscale brightness-[0.65]`, and their title turns `text-fg-2`.
- Tier names are small uppercase text in the tier color.
- The Platinum stays out of every count and out of the bar. Filter it with `notPlatinum` from `@/components`. Its status only shows in the Platinum frame, which has a `platinum` ring.
- Descriptions start hidden behind the eye toggle. `TrophyToolbar` has a reveal-all switch (`showReveal`, `revealAll`) for lists where some trophy has a description.
- Earned rows show the date. Old bulk imports show "Earned" with no date, because their date is the import.

## Copy rules

- Use sentence case for labels, buttons, nav and titles: "Open trophy room", "Game versions".
- No em dashes in UI copy.
- No dots (·) or other marks between facts. A line of facts is `<Facts facts={[…]} />`, which sets them apart with a gap. Plain strings (select options, labels, one-line card subtitles) use commas.
- Apostrophes in copy are curly (’), in JSX text and strings alike. Never `&apos;` or a straight `'`.
- No filler: no tags, no subtitle under a heading, no small label above a heading.
- Show each number once per page and keep the fullest version.
- Get singular and plural right: "1 item", "1 trophy", "1 day".
- Toasts are one or two short sentences, each ending in a period.
  - A success says what happened, like "Profile saved." or "Deleted Hades."
  - An error starts with "Couldn’t", says what failed and adds a next step when there is one, like "Couldn’t load more games. Try again in a moment."
  - Never "Failed to", "Unable to", "successfully" or an exclamation mark.
  - Inline form errors follow the same rule.
- Status, priority, type, region and condition are `text-fg-2` text with a Lucide icon where it helps. Never color them.
- Use an icon instead of a text badge when the icon says the same thing.

## Banned

- gradients, except the scrim that fades an image into the page
- blur or glass effects
- colored left stripes
- hover lift or scale
- entrance animations
- emojis, and icons from anything but Lucide
- uppercase display headings
- cards inside cards, bento grids and rows of three feature cards
- colored categories
- new accent colors, new fonts and new dependencies
- cabinet leftovers: wood, brass, crimson, Anton, Yellowtail, offset text shadows and silhouette trophies
- any change to the logo (`public/logo.png`)

## Accessibility

- **Focus:** every interactive element gets `focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg`. Inside a scrolling row, use `focus-visible:ring-inset` instead of the offset, as `FilterTabs` does.
- **The `outline-none` gotcha:** in Tailwind 4, `outline-none` sets `--tw-outline-style: none`, and `focus-visible:outline-2` reads that variable. Put together, they draw nothing. Use the ring, or an outline without `outline-none`. Before committing, run `grep -n "outline-none" <changed files>` and check none sits beside a `focus-visible:outline-*`. Then press Tab in a real browser.
- **Labels:** every form control has a visible label tied by `htmlFor` and `id`. Edit-in-place fields that replace a heading or paragraph, like the profile's name and bio, are named by `aria-label` instead, since the text in them is what they edit. Keep existing `autoComplete`, `type`, `required` and `minLength` attributes so password managers keep working.
- **Comboboxes** work by keyboard:
  - the input is `role="combobox"` with `aria-expanded`, `aria-controls` and `aria-activedescendant`
  - the popup is `role="listbox"` with `role="option"` items
  - arrow keys move, Enter picks, and Escape closes and returns focus
  - `GlobalSearch` and `GameCombobox` are the references.
- **Announcements:** keep a `role="status"` node mounted and change its text. A node that mounts with its text already in it may not be read.

## Previewing

The backend's `.env` points at the local `trophy_dev` database, so check pages against the local API on :4000. For states the local data doesn't have, use the preview harness. Never seed production.

- The harness is saved outside git, in `.superpowers/preview-harness/` (`harness.tsx` and `page.tsx`).
- Copy both into `src/app/games/zz-preview/` and open `/games/zz-preview?case=<name>`.
- `Preview({ data, signedIn = true, pending = false, children })` fakes Apollo by operation name and ignores variables.
  - A `{ __error: "message" }` value fails that operation.
  - `pending` keeps everything loading.
  - Admin cases need `GetMe` to return a user whose `role` is `ADMIN`.
- `stubSupabase(overrides)` replaces the auth and storage methods. Afterwards, `read_network_requests` must show no request to `supabase.co`.
- Check each case at 1440px and 375px.
- **Never commit `src/app/games/zz-preview/`.** Copy any new cases back into `.superpowers/preview-harness/page.tsx` before you delete the folder.

## Committing in the shared checkout

Other sessions edit and commit in this same folder.

- Never run `git stash`.
- Don't start a second `next dev`. Reuse the running one.
- `npm run build` clobbers `.next` under a running `next dev`. So stop the preview first, or build from a clean copy: `git archive HEAD | tar -x -C <scratch>`, copy in your changed files and `.env*`, symlink `node_modules`, then run `npx next build` there.
- Each commit is small and conventional (`style:`, `fix:`, `refactor:`), and it passes `npm run lint` and `npm run build` on its own.

Commit only your files, from a private index. `git diff --cached --name-only` must print nothing first.

```sh
export GIT_INDEX_FILE=<scratch>/idx
old=$(git rev-parse HEAD)
git read-tree HEAD
git update-index --add --cacheinfo 100644,$(git hash-object -w <file>),<file>   # once per file; --remove for a deleted file
new=$(git commit-tree -p $old -m "<message>" $(git write-tree))
git update-ref refs/heads/main $new $old
unset GIT_INDEX_FILE
git reset -q -- <files>
git show --stat $new   # must list your files
git push origin main
```

Every push deploys to production, so every commit must leave every page readable.

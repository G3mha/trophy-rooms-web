# Web redesign: what Plan 1 leaves for Plans 3 and 4

Plan 1 (foundation, shell and shared components) landed on main as 0a4bc6d..4f5be59. Every task was reviewed. A whole-plan review followed, with one fix wave. This note lists the decisions made along the way and the smaller items left for later plans, so those plans start from them.

## Decisions made during Plan 1

- **The header search shows from 1024px, not 768px.** Below that, the bar can't fit the logo, nav and search on one line, so tablets use the search on each page.
- **`CatalogHero` ignores the `classes` prop.** Every field is optional and nothing applies them. Callers' page-module hero and panel rules are dead code, to delete when each page is rebuilt.
- **`CatalogHero` stats are icon plus label.** That matches the data shape `{ icon, label }`.
- **Card titles rest at `text-fg` and underline on hover and keyboard focus.** The mockup shows names in full primary text, which overrides the plan's "hover brightens the title".
- **Pages that haven't been rebuilt keep their uppercase headings** until their own rebuild.
- **Leftover `--tint-*` references in `AdminFloatingToolbar` and the auth buttons** already render neutral through the Task 1 mapping. They go away when those components are rebuilt.

## Must do in Plan 4

- **Add combobox and listbox ARIA to `GlobalSearch`:** `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, an `aria-label`, and `role="listbox"` on the popup. No later plan rebuilds the header, so this has to be named here.

## For Plans 3 and 4

These were triaged as safe to wait. Pick each up when its page or component is rebuilt.

**Plan 3 (home and game page):**
- `src/app/page.module.css` typed caret still uses `--cabinet-crimson`. The typing headline is dropped in Plan 3 anyway.
- `ui/progress.tsx` still has `rounded-full` and `transition-[width]`. Settle it when the segmented tier bar is built.
- `FilterTabs` inset focus ring sits tight against the first glyph, because tabs have no horizontal padding. Restyle it with the trophy list tabs.
- Input focus styles vary: Input, Select and the filter fields add `focus:border-fg` under the ring, and `GlobalSearch` doesn't. The hero search uses `rounded-lg` where inputs should use `rounded-md`. Pick one style.
- `ExpandableText`'s link-style toggle only underlines on hover. Decide when it's reused for the game description.

**Plan 4 (remaining pages and cleanup):** Plan 4 was later split into Plans 4, 5 and 6. Its plan doc (`2026-12-10-web-redesign-4-player-pages.md`) says which plan closes each item below.
- `buylist/page.module.css`: hover `transform: scale()` (lines 58 and 63), plus a white icon on `--tint-positive` hover at about 2.6:1 contrast (lines 279-282).
- `.allComplete` and similar blocks in the `trophy-room` and `users/[id]` page modules still use gradients.
- `ProfileHeader.module.css:60` and `ProfileShowcases.module.css:25` still have hardcoded brass gradients.
- The home hero wood texture and the sign-in card's brass edge are hardcoded in page CSS. Home is Plan 3; sign-in is Plan 4.
- `admin/layout.module.css` still offsets 64px for the old sticky header. Pagination's "per page" label sits before its select.
- Pagination: 28px page buttons that show on phones, the current page shown by color only, and "Showing a-b of n" dropped (admin only).
- The clear buttons in `ui/game-combobox.tsx` and `ui/platform-picker.tsx` have no focus ring.
- Cards:
  - `BundleCard` and `GroupedGameCard` sub-lines truncate silently.
  - There's `tabular-nums` on text-only lines.
  - Counts read "1 trophies".
  - `CollectionItemCard` renders an empty facts div when there are no facts, and repeats its label in a `title` attribute.
  - The Platinum icon on `GameProgressCard` uses `fg-3`, not the platinum tier color.
- Selectors: the popover classes are duplicated in `BuylistSelector` and `CollectionSelector`. Run `npx shadcn@latest add popover` when a third popover shows up.
- Removing a buylist item or a collection copy still has no confirmation. That's existing product behavior, so ask the owner before changing it.
- The `GlobalSearch` `/` guard (`inputRef.current?.offsetParent === null`) misses a null ref. It can't be reached in the current layout.

## Left by Plan 3 (home and game page, landed 2026-12-10)

- The trophy list sorts "By tier" by default, with "A to Z" as the other option. The backend has no stored list position and returns each list sorted by title. On 2026-12-10 the owner chose to keep "By tier" as the default, so don't add official list order (a position column plus importer changes) unless they ask.
- `useTrophyTick` writes the browser's clock as `earnedAt` after a successful tick instead of the server's value, and "Your copy" shows a stale "Last trophy" until reload.
- Recent platinums on home show dates with no year. Use the relative format `ActivityFeedEntry` uses. (Closed by Plan 4.)
- The DLC page still selects no `earnedAt`, so its earned rows say "Earned" with no date. Add it when the DLC page is rebuilt.

## Left by Plan 4 (player pages, landed 2026-12-10 as c312c0b..960bb5c)

**Split on 2026-12-11 (owner approved).** The backend is moving to a new catalog model (`G3mha/trophy-rooms-backend#2`). That session ports the web app on its own `catalog-model` branch, and it owns bundles, bundles/[id], games/title/[slug], games/new and dlcs/[id]. So these items go with that port, not with Plans 5 or 6:
- the title-link bug below
- `useTrophyTick`'s browser-clock `earnedAt`
- the DLC page's `earnedAt`
- `BundleCard` truncation

Plan 5 (`2026-12-11-web-redesign-5-account-auth-legal.md`) covers account, the profile editor, auth and the legal pages, plus the shared section heading. Plan 6 takes admin, `Pagination`, `PlatformPicker` and the rest of the smaller items below.

**Do first in Plan 5:**
- **Title links break on hyphens and punctuation.**
  - `/games/title/[slug]` turns every `-` back into a space and looks the game up by exact title.
  - So links built with `titleSlug()` (activity feed, progress cards) fail for titles like "Spider-Man 2".
  - Links that pass the database slug (recent activity, pinned lists) fail for titles with punctuation, like "Watch Dogs: Legion".
  - Fix: look the family up with `gameFamilyBySlug`, and have the activity queries return the family slug.
- **Shared section heading.** The heading-row and underline-link class strings are copied in several pages and components. Make one shared section heading before more pages copy them.

**Smaller items:**
- **Removing an item drops keyboard focus to the page** on library, collection, buylist and journal, because the card disappears. `removing` also disables every remove button while one request runs.
- **Error states:**
  - On error, the library's status tabs show 0 counts.
  - "Try again" on collection and buylist refetches only the list, not the counts.
  - Retrying shows no loading cue.
- **Profile pages:**
  - The `profile` skeleton doesn't match the new header, so the page shifts on load.
  - On a profile with no Platinums, the header's "Games" and the "In progress" count show the same number.
  - The Share icon button is 4px taller than Edit profile.
- **Journal:**
  - The history has no headings (the day labels are spans).
  - The steppers never disable at 15 or 1440 minutes.
  - The "Other" date input is named only by `aria-label`.
- **Search:** "Searching..." and "No results" are `role="status"` nodes mounted with their text already in them, so some screen readers won't announce them. No plan rebuilds the header, so fix it in place.
- **Code tidying:**
  - `ActivityFeedEntry` takes unused `id`, `achievementId` and `gameId` props.
  - The leaderboard's internal tab values (`trophies`, `achievements`) no longer match their labels.
  - `GET_MY_GAMES_BY_STATUS` fetches fields nothing reads.
- **Layout:**
  - The dashboard skeleton's heading is one bar on phones, while the real heading wraps to two lines.
  - Scrolling tab rows show a scrollbar in browsers with classic scrollbars.
- **The preview harness was deleted.** Plan 4's Task 1 describes how to rebuild it. It renders a real page with a fake Apollo link keyed by operation name, plus a faked `AuthContext`, which `src/lib/auth.tsx` exports for this. It ignores query variables, so check server-side filtering by reading the code.

## Left by Plan 5 (account, auth and legal pages, landed 2026-12-11 as 3647f4a..1b7244d)

**For Plan 6.** These touch shared components, so agree any prop change with the catalog session first:
- **`GameCombobox` can't be used by keyboard and has no label.**
  - The trigger is a clickable `div` with no `tabIndex`, the options are click-only `div`s, and the search input has only a placeholder.
  - So keyboard users can't add a pinned game on `/profile`.
  - It's used by the profile editor (twice) and `admin/trophy-lists`.
- **`CatalogHero`'s `titleMeta` squeezes long titles on phones.** It's `nowrap` and `shrink-0`, so at 375px a long `h1` breaks mid-word. The legal pages avoid it by putting the date in `stats`.
- **Label weights differ.** `EmailForm` labels are `font-medium` and `FormField` labels are `font-semibold`; the account page shows both. Pick one.
- **`FormField` hints aren't tied to their input** by `aria-describedby`. That covers the bio counter and every other hint.
- **`SectionHeading` renders both `count` and `link` if both are passed.** It also has no `min-w-0` for very long titles.

**Smaller items:**
- **Profile editor:**
  - The sticky save bar can cover a field reached by Tab. Try `scroll-margin`.
  - The avatar lost its "Your profile picture" name, because `UserAvatar` renders `alt=""`.
- **Account:**
  - The disabled Disconnect's visible reason isn't tied to the button by `aria-describedby`.
  - The password code step is left-aligned, where it used to be centered.
- **Auth:**
  - `AuthDivider`'s `role="separator"` may hide "or" from screen readers.
  - The brand buttons' hover and disabled shades were approximated from the old CSS.
- **Legal pages:**
  - Two whitespace-only lines are left inside the privacy page's external links.
  - The sections keep an extra indent level.
  - The date isn't a `<time>`.

**The preview harness** is saved outside git, in `.superpowers/preview-harness/` (`harness.tsx` and `page.tsx`). It now also has:
- `stubSupabase(overrides)`, which replaces methods on the shared Supabase client so auth and account pages can be previewed without reaching the real project
- `{ __error: "message" }` values, to fail an operation

Copy both files to `src/app/games/zz-preview/` to use them, and never commit that folder.

## Left by Plan 6 (admin shell, shared polish and cleanup, landed 2026-12-11 as fb292c2..8c5a934)

With Plan 6, every page on `main` that the redesign owns is on the new look. The rest belongs to the catalog session's port (see `web-port-split` in memory). The web design skill is `.claude/skills/trophy-rooms-design/SKILL.md`.

**Owner decisions:**
- **A fast double press on Next on `/admin/users` corrupts paging.** The final fix stopped `Pagination` disabling its buttons while loading, to keep keyboard focus. Now a second Next before the refetch lands stores page 1's cursor for page 3, so later pages show the wrong users. Fix: `if (usersLoading) return;` at the top of `handlePageChange`, with `usersLoading` added to its dependencies.
- **Jumping to a page by number, or with "Last page", on `/admin/users` shows page 1's users.** The page only stores a cursor for "next page". This predates the redesign. Either the backend adds an offset argument, or the jump buttons go. The catalog session is moving the admin tables to "Load more" anyway.

**Legacy CSS variables still in use.** These stay until the catalog session's port deletes the old modules; then it says which are free:
- **Text, background and red, used by all five catalog pages and admin:** `--text-primary`, `--text-muted`, `--text-secondary`, `--bg-secondary` and `--nintendo-red`.
- **Used by all five catalog pages:** `--cabinet-bone`, `--cabinet-shadow-red` and `--page-block-gap`.
- **Page-shell spacing,** used by the catalog pages and `admin/page.module.css`: `--page-shell-gutter`, `--page-shell-padding-bottom`, `--page-shell-max-standard`, `--page-shell-padding-top-standard`, `--page-shell-max-full` and `--page-shell-padding-top-full`.
- **Tints:** `--tint-info` (bundles/[id] and admin), `--tint-violet` (dlcs/[id]) and `--tint-positive` (admin).
- **Admin cards and borders,** used by admin and its model-bound components: `--page-block-gap-lg`, `--bg-card`, `--bg-card-hover`, `--bg-primary`, `--border-color`, `--border-radius`, `--border-radius-lg` and `--border-radius-xl`.
- **Admin platforms only:** `--switch-neon-red`.
- **Kept on purpose:** the unused `--radius`, which is shadcn's base variable.

**Smaller items:**
- **Users page:** the hero count is formatted with `toLocaleString`, but the `Pagination` range isn't. Two unnamed users get the same "Role for Unnamed user" label. A long unbroken name has no wrap guard.
- **Admin toolbar:** an empty action strip shows when an entity type has no actions. The open panel has no region name.
- **`CoverPreview`** shows the browser's broken image instead of its fallback.
- **Admin layout:** `aria-current` is an exact match, so it misses nested admin routes. A failed count query on `/admin` shows 0.
- **`GameCombobox`:**
  - Picking the 10th pinned game unmounts the picker and drops focus to the page.
  - A stale highlight can come back in search mode.
  - A blur with no target closes the list (iOS "Done").
  - The clear button ignores `disabled`.
- **`SectionHeading`:** the count and link lack `shrink-0 whitespace-nowrap`, so a long wrapped title can squeeze "12 games" onto two lines.
- **Search:** the status lags by the debounce, and still says "No results" after Escape.
- **`CatalogHero`:** wrapped meta sits tight under the h1. Add `gap-y-1`.

**The preview harness** is saved outside git in `.superpowers/preview-harness/`, now with 30 cases. Those include the admin shell and users page, the toolbar, the game picker, and the catalog pages for style checks.

## Process notes for the next plans

- Check keyboard focus by tabbing in a real browser, not by reading class names. In Tailwind 4, `outline-none` together with `focus-visible:outline-*` gives no outline, and Plan 1 shipped that once. Grep for the pair before committing.
- Production data was empty on 2026-12-09. Data pages were checked on temporary preview pages with sample props.

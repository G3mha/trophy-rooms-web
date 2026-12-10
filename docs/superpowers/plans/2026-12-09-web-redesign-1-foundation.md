# Web Redesign, Plan 1: Foundation, Shell and Shared Components

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the new look on every page at once (colors, fonts, page shell), then rebuild the shared components that most pages use, on shadcn and Tailwind.

**Architecture:** Task 1 adds the new tokens and points every old CSS variable at the closest new value, so pages that haven't been rebuilt yet change color immediately. Tasks 2 to 7 rebuild shared components with Tailwind classes, keeping their current props so no page has to change, and delete each component's CSS module.

**Tech Stack:** Next 15 (App Router), React 19, Tailwind 4, shadcn `base-nova` style (Base UI), `next/font/google`, Lucide icons.

**Spec:** `docs/superpowers/specs/2026-12-09-web-redesign-design.md` (read it first; the mockup next to it shows the target look).

**This is plan 1 of 4:**
1. This plan.
2. Backend additions (`trophy-rooms-backend`).
3. Home and game page. Needs plans 1 and 2.
4. Remaining pages and cleanup.

The trophy row (`AchievementCard`, `TrophyLists`) is left for Plan 3, because only the game and DLC pages use it and its look depends on the new game page.

## Global Constraints

- **Colors** (from the spec):
  - `bg #0b0b0c`, `surface #121214`
  - `line rgba(255,255,255,0.08)`, `line-strong rgba(255,255,255,0.14)`
  - `text #edebe7`, `text-2 #a19f9a`, `text-3 #858380`
  - `bronze #c08552`, `silver #a9adb3`, `gold #d9b25f`, `platinum #c6dcea`
  - `destructive #e5534b`
- **No other accent colors.** Status, condition, priority and game type are shown as `text-2` text with an optional Lucide icon.
- **Fonts:**
  - Headings use Archivo at `font-stretch: 125%`, weight 560, tracking -0.015em, mixed case, through the `heading-display` utility (Task 1).
  - Everything else uses Hanken Grotesk, with `tabular-nums` on counts and dates.
- **Radius:** 4px on covers and icons, 6px on buttons and inputs, 8px on dialogs and menus. Nothing goes above 8px except round avatars.
- **Separation:** sections and rows are split by `line` hairlines. Boxes (`surface`) appear only in menus, dialogs, popovers, toasts and inputs. No card inside a card.
- **Banned:**
  - gradients other than an image scrim
  - blur or glass effects
  - colored left stripes
  - hover lift or scale
  - entrance animations
  - emojis
  - em dashes in UI copy
  - uppercase display headings
- **Transitions:** 150ms, on color and opacity only.
- **Focus:** a visible 2px ring in `text` with a 2px offset on every interactive element.
- **Icons:** Lucide only (project rule).
- **No new dependencies.** Add shadcn components only through `npx shadcn@latest add`, if one is needed.
- **Never change the logo** (`public/logo.png`).
- **No unit test runner exists in this repo.** Each task is checked with:
  - `npm run lint`, which must exit 0
  - `npm run build`, which must exit 0
  - the `grep` checks listed in the task
  - a browser check at 1440px and 375px wide
- **Preview page:** components with no page that shows them (empty production data) are checked on a temporary page at `src/app/games/zz-preview/page.tsx`. It sits under `/games` because that route is public. Delete it before committing, and never commit it.
- **Shared checkout.** Other sessions work in this same folder. So:
  - Never `git stash`.
  - Before committing, `git diff --cached --name-only` must print nothing.
  - Commit only this task's files, from a private index: `GIT_INDEX_FILE=<scratch>/idx git read-tree HEAD`, then `git update-index --add --cacheinfo` (or `--remove`) per file, `git write-tree`, `git commit-tree -p HEAD`, and `git update-ref refs/heads/main <new> <old>`. Then run `git reset -q -- <files>` so the shared index matches.
  - Push with `git push origin main`.
  - If another session's `next dev` is running, don't start a second one. Use its port, and build from a clean copy: `git archive HEAD | tar -x -C <scratch>`, copy your changed files and `.env*` in, symlink `node_modules`, then run `npx next build` there.
- **Every push deploys to production,** so each commit must leave every page readable.
- **Never point anything at the production database,** whether to seed, reset or test. The local backend `.env` points at production.

## Review Focus

- **Text on old crimson backgrounds.** Rules that paint `--nintendo-red` as a background with white text would turn white-on-off-white. Task 1 checks it.
- **The `/` search shortcut must not fire while typing.** Inputs, textareas, selects and contenteditable must keep `/` as a typed character. Task 3 checks it.
- **Phone header at 360px.** The logo plus Sign In and Sign Up (signed out), or the logo plus avatar (signed in), must fit on one line without overflow. Task 3 checks it.
- **Cover cards with no cover or a very long title.** A missing cover shows a `surface` placeholder with the title's first letter, and long titles clamp to two lines. Task 5 checks it.
- **Focus rings on off-white primary buttons.** The ring must stay visible against both `bg` and the off-white fill, which is why it has an offset. Task 2 checks it.

---

### Task 1: Tokens, fonts and old-variable mapping

**Files:**
- Modify: `src/app/globals.css`
- Modify: `src/app/layout.tsx`
- Modify: every CSS rule that paints `var(--nintendo-red*)` as a background. Find them with `grep -rnE "background[^;]*var\(--nintendo-red" src --include='*.css'`. That's 19 rules today, in about 12 files.

**Interfaces:**
- Produces:
  - CSS variables `--bg --surface --line --line-strong --text --text-2 --text-3 --bronze --silver --gold --platinum --destructive`.
  - Tailwind colors `bg`, `surface`, `line`, `line-strong`, `fg`, `fg-2`, `fg-3`, `bronze`, `silver`, `gold`, `platinum`, `destructive`, so classes look like `bg-surface`, `text-fg-2`, `border-line`.
  - Radii `rounded-sm` (4px), `rounded-md` (6px) and `rounded-lg` (8px).
  - Font utilities `font-sans` (Hanken Grotesk) and the `heading-display` utility.

- [ ] **Step 1: Swap fonts in `layout.tsx`**

  Remove Geist, Anton and Yellowtail. Add:
  - `Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken" })`
  - `Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" })`

  Put both `.variable` classes on `<html>`.

- [ ] **Step 2: Add the new tokens to `:root` in `globals.css`**, with the values from Global Constraints.

  Point the shadcn variables at the new tokens:

  | shadcn variable | New value |
  |---|---|
  | `--background` | `bg` |
  | `--foreground` | `text` |
  | `--card` | `bg` |
  | `--card-foreground` | `text` |
  | `--popover` | `surface` |
  | `--popover-foreground` | `text` |
  | `--primary` | `text` |
  | `--primary-foreground` | `bg` |
  | `--secondary` | `surface` |
  | `--secondary-foreground` | `text` |
  | `--muted` | `surface` |
  | `--muted-foreground` | `text-2` |
  | `--accent` | `rgba(255,255,255,0.06)` |
  | `--accent-foreground` | `text` |
  | `--destructive` | `#e5534b` |
  | `--border` | `line` |
  | `--input` | `line-strong` |
  | `--ring` | `text` |
  | `--radius` | `0.375rem` |

- [ ] **Step 3: Point the old variables at new values**

  This keeps pages that haven't been rebuilt yet in the new palette.

  | Old variables | New value |
  |---|---|
  | `--bg-primary`, `--switch-darkest`, `--cabinet-walnut`, `--cabinet-walnut-deep`, `--cabinet-ink` | `var(--bg)` |
  | `--bg-secondary`, `--bg-card`, `--switch-dark`, `--switch-darker` | `var(--surface)` |
  | `--bg-card-hover` | `#1a1a1d` |
  | `--text-primary`, `--cabinet-bone`, `--switch-neon-blue` | `var(--text)` |
  | `--text-secondary`, `--switch-lighter-gray`, `--switch-blue`, `--cabinet-brass`, `--cabinet-brass-light`, `--cabinet-brass-deep`, `--switch-neon-green` | `var(--text-2)` |
  | `--text-muted`, `--switch-light-gray` | `var(--text-3)` |
  | `--border-color`, `--switch-gray` | `var(--line)` |
  | `--nintendo-red`, `--nintendo-red-dark`, `--nintendo-red-light`, `--cabinet-crimson` | `var(--text)` |
  | `--switch-neon-red`, `--tint-alert`, `--tint-alert-text` | `var(--destructive)` |
  | `--switch-gold` | `var(--gold)` |
  | `--tint-neutral`, `--tint-info`, `--tint-violet`, `--tint-amber`, `--tint-positive`, `--tint-warm`, `--tint-muted`, `--tint-muted-text` | `var(--text-2)` |
  | `--tint-positive-deep`, `--tint-muted-deep` | `var(--text-3)` |
  | `--cabinet-shadow-red` | `transparent` |
  | `--border-radius` | `6px` |
  | `--border-radius-lg`, `--border-radius-xl` | `8px` |
  | `--page-shell-max-full`, `--page-shell-max-standard` | `1240px` |
  | `--page-shell-gutter` | `clamp(16px, 3vw, 40px)` |
  | `--font-display` | `var(--font-archivo), system-ui, sans-serif` |

  Keep each old name until Plan 4's cleanup removes it.

- [ ] **Step 4: Replace the `body` rule and the `@theme inline` block**

  - The body background is `var(--bg)` alone, with no radial gradients, and the font family is `var(--font-hanken), system-ui, sans-serif`. `::selection` becomes `rgba(237,235,231,0.25)`.
  - In `@theme inline`:
    - `--font-sans` and `--font-display` use the next/font variables.
    - Add the color names listed under Interfaces.
    - Set `--radius-sm: 4px; --radius-md: 6px; --radius-lg: 8px; --radius-xl: 8px; --radius-2xl: 8px`.
  - Add:

    ```css
    @utility heading-display {
      font-family: var(--font-archivo), system-ui, sans-serif;
      font-stretch: 125%;
      font-weight: 560;
      letter-spacing: -0.015em;
      line-height: 1.05;
    }
    ```

- [ ] **Step 5: Delete dead global CSS**

  Delete every global class from `.btn` through `.trophy-glow`, plus their keyframes. Before deleting each one, confirm `grep -rn "className=.*\b<name>\b" src` finds no use. All were unused on 2026-12-09.

  Also delete the two `[data-slot="input"]` and `[data-slot="dialog-content"]` focus overrides at the end of the file. Task 2 moves focus styling into the components.

- [ ] **Step 6: Fix text on old red backgrounds**

  In every rule the grep under Files lists, set that rule's `color` to `var(--bg)` wherever it was `white`, `#fff` or `#ffffff`. Do the same in any `:hover` or `.active` companion rule that paints the same background.

  Check: `grep -rnE -A4 "background[^;]*var\(--nintendo-red" src --include='*.css' | grep -iE "color: ?(white|#fff)"` prints nothing.

- [ ] **Step 7: Check the change**

  Run `npm run lint` and `npm run build`. Both exit 0.

  Then open `/`, `/games`, `/sign-in`, `/leaderboards` and `/privacy` at 1440px and 375px. Expect:
  - a near-black background with no brown or red
  - Archivo headings (old uppercase headings stay uppercase until rebuilt; that's expected)
  - Hanken body text
  - no white-on-white buttons
  - the logo unchanged

  In devtools, check that a heading's computed `font-family` starts with Archivo and the body's starts with Hanken Grotesk.

- [ ] **Step 8: Commit and push**

  Message: `style: switch the site to the new colors and fonts`. Follow the private-index steps in Global Constraints.

---

### Task 2: shadcn primitives

**Files:**
- Modify: `src/components/ui/button.tsx`, `badge.tsx`, `card.tsx`, `checkbox.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, `input.tsx`, `select.tsx`, `textarea.tsx`, `progress.tsx`, `selectable-button.tsx`, `form-field.tsx`, `game-combobox.tsx`, `platform-picker.tsx`, `sonner.tsx`
- Modify: the callers of the `variant="..."` and `size="..."` values this task removes. Find them by grep.

**Interfaces:**
- Consumes: Task 1's Tailwind colors and radii.
- Produces:
  - `Button` variants `primary | secondary | outline | ghost | destructive | link` and sizes `sm | md | lg | icon | icon-sm | icon-xs`, with the same props as today.
  - `Badge` variants `default | outline`.
  - Every primitive uses only Task 1 tokens, with no `var(--old-name)`.

- [ ] **Step 1: Restyle `button.tsx`**
  - `primary`: `bg-fg text-bg`, with hover `bg-fg/90`.
  - `secondary` and `outline`: `border border-line-strong bg-transparent text-fg`, with hover `bg-white/5`.
  - `ghost`: hover `bg-white/5`.
  - `destructive`: `bg-destructive text-bg`.
  - `link`: `text-fg underline-offset-4 hover:underline`.
  - Delete the `neon` variant and every `hover:scale`, `active:scale` and `shadow`.
  - Sizes use `rounded-md`.
  - Focus is `focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg`.

- [ ] **Step 2: Restyle the rest**
  - `badge.tsx`: keep only `default` (`bg-surface text-fg-2`) and `outline` (`border border-line-strong text-fg-2`), with `rounded-sm`, mixed case and `text-xs`. Nothing else uses the other variants (checked 2026-12-09).
  - `card.tsx`: transparent, no border and no radius. It's a layout wrapper now, not a box.
  - `dialog.tsx` and `dropdown-menu.tsx`: `bg-surface border border-line rounded-lg`, with one subtle shadow (`shadow-[0_12px_32px_rgba(0,0,0,0.5)]`) and items hovering to `bg-white/5`. Destructive items use `text-destructive`.
  - `input.tsx`, `select.tsx`, `textarea.tsx` and `game-combobox.tsx`: `bg-transparent border border-line-strong rounded-md`, placeholder in `text-fg-3`, focus `border-fg`. Their popups match `dropdown-menu`.
  - `checkbox.tsx`: checked is `bg-fg` with a `text-bg` check.
  - `progress.tsx`: a 4px track in `bg-white/8` and a fill in `bg-fg`.
  - `selectable-button.tsx`, `platform-picker.tsx` and `form-field.tsx`: selected state is `border-fg text-fg`, unselected is `border-line-strong text-fg-2`, and field errors are `text-destructive`.
  - `sonner.tsx`: toasts on `surface` with a `line` border.

- [ ] **Step 3: Check no old variables remain**

  `grep -nE "var\(--(nintendo|switch|bg-|text-(primary|secondary|muted)|border-(color|radius)|tint|cabinet)" src/components/ui/*.tsx` prints nothing.

- [ ] **Step 4: Check in the browser**

  Make the preview page. Show every Button variant and size, an Input, a Select, a Textarea, a Checkbox, a Progress at 60%, an open Dialog and an open DropdownMenu.

  Tab through it at 1440px. Every control shows a visible ring, including the primary button (an off-white fill with an offset ring). Then delete the preview page.

- [ ] **Step 5: Check, commit and push**

  Lint and build exit 0. Message: `style: restyle the shadcn components for the new look`.

---

### Task 3: Page shell, header, footer and search

**Files:**
- Create: `src/components/PageShell.tsx`
- Modify: `src/components/Header.tsx`, `src/components/Footer.tsx`, `src/components/GlobalSearch.tsx`, `src/components/index.ts`
- Delete: `src/components/Header.module.css`, `src/components/Footer.module.css`, `src/components/GlobalSearch.module.css`

**Interfaces:**
- Produces:
  - `PageShell({ width = "standard", className, children }: { width?: "standard" | "reading"; className?: string; children: React.ReactNode })`. It renders a `div` with `mx-auto w-full px-4 sm:px-10`, and `max-w-[1240px]` for standard or `max-w-[720px]` for reading. Export it from `src/components/index.ts`.
  - `GlobalSearch` gains `variant?: "hero" | "header"` (default `"hero"`) and `shortcut?: boolean` (default `false`). Its other props don't change.

- [ ] **Step 1: Rebuild `Header.tsx` with Tailwind**
  - A 64px bar with a `border-b border-line` and `PageShell` inside.
  - Left to right:
    - the logo at 26px tall, with the same `Image` and `src`
    - the nav links: `text-sm text-fg-2`, the active one `text-fg`
    - `GlobalSearch variant="header" shortcut`, 240px wide
    - Sign In (`ghost`) and Sign Up (`primary`) `Button`s, size `sm`, when signed out
    - the avatar menu when signed in
  - The avatar menu becomes the shadcn `DropdownMenu`, with the same links, icons, email line and sign-out behavior as today.
  - Below 768px, hide the nav links and the header search, as today. The bar holds the logo plus the auth buttons or avatar.

- [ ] **Step 2: Rebuild `Footer.tsx`**

  `border-t border-line`, and `PageShell` with the copyright in `text-fg-3 text-sm` on the left and the same four links on the right in `text-fg-3 hover:text-fg-2`. The links wrap below the copyright under 640px.

- [ ] **Step 3: Rebuild `GlobalSearch.tsx`**

  Keep its query, debounce and results logic.
  - `hero`: a 52px field with `border border-line-strong rounded-lg`.
  - `header`: a 34px field with `rounded-md`, and a `/` key hint on the right when `shortcut` is on.
  - Results: a `surface` popover with rows divided by hairlines. Each row has a 32px cover (`rounded-sm`), the title, and the platforms in `text-fg-3`.
  - When `shortcut` is on, a `keydown` listener on `window` focuses the field when the key is `/`, unless `event.target` is an `input`, `textarea`, `select` or `[contenteditable]`, or a modifier key is held. It calls `preventDefault` only when it focuses.

- [ ] **Step 4: Check in the browser**
  - At 1440px, signed out and signed in:
    - the header matches the mockup
    - the avatar menu opens with a click and with Enter, and closes with Escape
  - Press `/` on `/games` and the header search gets focus.
  - Press `/` inside the page's own search input and a `/` is typed.
  - At 360px wide, signed out, the logo and both buttons fit on one line with no horizontal scroll.
  - The footer links work.

- [ ] **Step 5: Check, commit and push**

  Lint and build exit 0. Message: `style: rebuild the header, footer and search on the new shell`.

---

### Task 4: Empty, error and loading states

**Files:**
- Modify: `src/components/EmptyState.tsx`, `ErrorState.tsx`, `FormAlert.tsx`, `Skeleton.tsx`, `PageSkeleton.tsx`, `ExpandableText.tsx`
- Delete: their `.module.css` files

**Interfaces:**
- Consumes: `PageShell` from Task 3.
- Produces: the same props as today for all six. `PageSkeleton` keeps `variant: "covers" | "cards" | "rows" | "detail" | "profile"`, `label`, `header`, `count`, and `gridClassName`.

- [ ] **Step 1: Rebuild the states**
  - `EmptyState`: centered with no box. The icon is 32px in `text-fg-3`, the title is `text-base font-medium`, the description is `text-sm text-fg-2`, and the action sits below.
  - `ErrorState`: the same layout. The icon is Lucide `TriangleAlert` in `text-destructive`.
  - `FormAlert`: an inline line with a 16px `TriangleAlert` and the message in `text-destructive text-sm`. No box.
  - `ExpandableText`: the same behavior, with the toggle as a `link` style text button in `text-fg-2`.

- [ ] **Step 2: Rebuild the skeletons**

  `Skeleton` is `bg-white/[0.06] rounded-sm` with a 1.5s opacity pulse. Each `PageSkeleton` variant mirrors the new layouts:
  - `covers`: a cover grid at 3:4.
  - `rows`: 52px rows with an icon block and two text lines, divided by hairlines.
  - `cards`: covers with two text lines under each.
  - `detail`: a 200x267 cover block beside a title bar and meta line, with rows below.
  - `profile`: an 80px avatar circle, a name bar and a stats line.

  `header` still draws a heading bar.

- [ ] **Step 3: Check in the browser**

  On the preview page, render one of each, plus each `PageSkeleton` variant. Also hold one real page (`/games`) in its loading state with the socket trick from the web skeleton checks memory: a Python socket on 127.0.0.1:4000 that never replies. Then free the port.

- [ ] **Step 4: Check, commit and push**

  Lint and build exit 0. Message: `style: rebuild the empty, error and loading states`.

---

### Task 5: Cover cards

**Files:**
- Modify: `src/components/GameCard.tsx`, `GroupedGameCard.tsx`, `BundleCard.tsx`, `CollectionItemCard.tsx`, `GameProgressCard.tsx`
- Delete: their `.module.css` files

**Interfaces:**
- Produces: the same props as today for all five. Every page that uses them keeps working unchanged.

- [ ] **Step 1: Rebuild each card cover-first**
  - The cover is `aspect-[3/4] rounded-sm`, with a 1px `rgba(255,255,255,0.06)` ring (`ring-1 ring-white/[0.06]`).
  - Under the cover: the title in `text-sm font-medium`, clamped to 2 lines, and one line in `text-fg-3 text-[13px]` (platforms, or the card's existing secondary fact).
  - No box, border or background behind the card.
  - Hover only brightens the title to `text-fg`.
  - With no cover, show a `bg-surface` block with the title's first letter in `heading-display text-fg-3`.
  - `GameProgressCard` keeps its progress. It uses `Progress` from Task 2 (4px), with the earned count as `tabular-nums` text after it.
  - `CollectionItemCard` keeps its condition facts as `text-fg-2` text with Lucide icons, not colored chips.

- [ ] **Step 2: Check in the browser**

  On the preview page, show each card in a 6-column grid. Include one with `coverUrl: null`, one with a 90-character title, and one with every optional field filled. Check at 1440px and 375px (2 columns).

- [ ] **Step 3: Check, commit and push**

  Lint and build exit 0. Message: `style: rebuild the game, bundle and collection cards cover-first`.

---

### Task 6: Catalog header, filters, tabs, pagination and stats

**Files:**
- Modify: `src/components/CatalogHero.tsx`, `CatalogFilterPanel.tsx`, `FilterTabs.tsx`, `Pagination.tsx`, `SummaryStats.tsx`, `StatCard.tsx`
- Modify: the 2 callers that pass `StatCard`'s `variant`
- Delete: their `.module.css` files

**Interfaces:**
- Produces:
  - The same props as today, except `StatCard` drops `variant`. Remove the prop at its 2 call sites.
  - `CatalogHero` still takes `classes`. Its fields stay optional overrides, so callers don't change.

- [ ] **Step 1: Rebuild them**
  - `CatalogHero`:
    - The title is `heading-display text-[40px]` (32px under 640px), with `titleMeta` after it in `text-fg-3 text-sm` and `action` on the right, all on one row at every width.
    - `stats` render as one row of `value label` pairs in `text-fg-2 text-sm` separated by 24px gaps, with no boxes.
    - A hairline sits below.
  - `CatalogFilterPanel`: the search field and selects on one row (wrapping under 768px), with no surrounding box.
  - `FilterTabs`: text tabs in `text-fg-2`. The active tab is `text-fg` with a 1px `fg` underline on a `border-b border-line` row. Icons are 16px.
  - `Pagination`: "Page 2 of 9" in `text-fg-3`, `ghost` icon buttons for previous and next, and page numbers in `text-fg-2` with the current one in `text-fg`. The page-size select uses the Task 2 `Select`.
  - `SummaryStats` and `StatCard`: a value in `heading-display text-[28px] tabular-nums` over a label in `text-fg-2 text-sm`, in a row with no boxes.

- [ ] **Step 2: Check in the browser**

  Open `/games`, `/bundles`, `/leaderboards` and `/library`. Expect them to render with no boxes around the header or filters, and with the heading row kept on one line at 375px. Check `Pagination` on the preview page with `totalPages: 9, currentPage: 2`.

- [ ] **Step 3: Check, commit and push**

  Lint and build exit 0. Message: `style: rebuild the catalog header, filters, tabs and stats`.

---

### Task 7: Status, buylist and collection selectors, and their modals

**Files:**
- Modify: `src/components/GameStatusSelector.tsx`, `BuylistSelector.tsx`, `CollectionSelector.tsx`, `AddToCollectionModal.tsx`, `MarkAsPurchasedModal.tsx`
- Delete: their `.module.css` files

**Interfaces:**
- Produces: the same props, mutations and behavior as today. Only the markup and styling change.

- [ ] **Step 1: Rebuild the triggers**

  Each trigger is a `secondary` `Button` (size `md`) showing the current value. Status uses `Gamepad2` for playing, `CheckCircle2` for completed, `Pause` for paused, `X` for dropped and `Bookmark` for backlog; buylist and collection keep their current icons. The menu is the Task 2 `DropdownMenu`. The selected item shows a `Check` icon. There's no colored dot or tint anywhere, and `--status-color`, `--option-color` and `--badge-color` are removed.

- [ ] **Step 2: Rebuild the modals**

  `AddToCollectionModal` and `MarkAsPurchasedModal` use the Task 2 `Dialog`.
  - Fields are stacked `FormField`s with Task 2 inputs.
  - Toggle groups (disc, box, manual, extras, digital, sealed) are `SelectableButton`s.
  - The footer has `ghost` Cancel and `primary` Save.
  - Errors use `FormAlert`.

- [ ] **Step 3: Check in the browser**

  On the preview page, render each selector with a fake id, and open each menu and modal. Don't press Save. Check:
  - keyboard: Tab to the trigger, Enter opens it, the arrows move, and Escape closes it
  - no colored chips
  - both widths

- [ ] **Step 4: Check that no colors remain**

  `grep -rnE "status-color|option-color|badge-color|var\(--tint" src/components` prints nothing.

- [ ] **Step 5: Check, commit and push**

  Lint and build exit 0. Message: `style: rebuild the status, buylist and collection selectors`.

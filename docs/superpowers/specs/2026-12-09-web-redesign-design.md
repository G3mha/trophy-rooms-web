# Web redesign: let the art do it

Date: 2026-12-09
Status: waiting for the owner's approval
Mockup: [2026-12-09-web-redesign-mockup.html](2026-12-09-web-redesign-mockup.html) (open it in a browser; the bar at the top switches between the game page and home and between the three heading fonts that were compared, and B is the chosen one)

Where this doc and the mockup disagree, the doc wins. For example, the mockup counts the Platinum in the total and uses a dimmer faint gray.

## Why

The owner thinks the current web look comes across as amateur. It tries to have personality through the "trophy cabinet" theme: walnut textures, brass, uppercase Anton with a red offset shadow, and silhouette trophies. The result reads as a costume. On top of that, nearly every section is a rounded box inside another rounded box.

The owner wants the site to feel sleek and elegant to someone landing on it for the first time. It shouldn't look generic, and it should still clearly be about games. They also want a proper component library as the base, which the site then customizes.

## Goals

- Give all 35 web pages the new look described below.
- Make shadcn plus Tailwind the base for every page. Each page's CSS module gets deleted when the page is rebuilt. The site has about 12,200 lines of module CSS today.
- Define the colors as named tokens that the iOS app can copy one-to-one in its own redesign, the way `Cabinet.Tint` mirrors the web tints today.

## Non-goals

- **The iOS app.** It gets the same look in a separate project after this one. Until then iOS keeps the cabinet look.
- **App Store cards and the sign-up and sign-in emails.** These are cabinet-styled too, and they move along with the iOS project.
- **The logo.** The colorful six-trophy logo (`public/logo.png`) is locked. Don't restyle, recolor or replace it.
- **Database changes.** The new game page and home content (see "Content") need new GraphQL fields and one new query, but every value they show is already stored. Key art for the game page header does need a new column, so it's a follow-up, not part of this work.
- **Light mode.** The site stays dark-only, like today.

## Anti-goals

The work fails if it ends up with any of these, even when everything works:

- **A stock shadcn look:** gray cards everywhere, the default font, the same large radius on everything.
- **Cabinet leftovers:** wood, brass, crimson, Anton, Yellowtail, offset text shadows, silhouette trophies.
- **A copy of a console interface.** The site must not look like the PlayStation or Xbox dashboard, or look tied to any one platform.
- **Filler,** per the owner's standing rules. That means no page tags, no subtitle lines under headings, no small labels above headings, and no number shown twice on a page (keep the fullest version). Prefer an icon to a text badge when the icon says the same thing. A heading and its count, badge or button stay on one row at every width.
- **Anything on the owner's "vibecoded" list.** That means:
  - no gradients other than the scrim that fades an image into the page
  - no glass or blur effects
  - no colored left stripes on cards
  - no bento grids
  - no rows of three feature cards
  - no emoji headings
  - no em dashes in UI copy
  - no hover effects that lift or scale things

## Visual system (decided)

### Color

| Token | Value | Use |
|---|---|---|
| `bg` | `#0b0b0c` | Page background |
| `surface` | `#121214` | Only inside overlays and inputs: menus, dialogs, popovers, toasts, text fields |
| `line` | `rgba(255,255,255,0.08)` | Hairlines between sections and rows |
| `line-strong` | `rgba(255,255,255,0.14)` | Input and outline-button borders |
| `text` | `#edebe7` | Primary text, primary button fill |
| `text-2` | `#a19f9a` | Secondary text, nav links, icons |
| `text-3` | `#858380` | Faint text: dates, counts, "Not earned" |
| `bronze` | `#c08552` | Bronze tier |
| `silver` | `#a9adb3` | Silver tier |
| `gold` | `#d9b25f` | Gold tier |
| `platinum` | `#c6dcea` | Platinum tier. It's a pale icy blue so it never reads as silver. |
| `destructive` | `#e5534b` | Errors and delete confirmations only |

Every text color above passes 4.5:1 on `bg`. The lowest is `text-3` at 5.2:1. The mockup's original faint gray (`#6d6b67`, 3.7:1) failed, so it was replaced.

The four tier colors are the only accent colors. Game art supplies every other color on the page.

The current semantic tints (`--tint-*`) are used in 25 files for game status, item condition, buylist priority and game type. They go away; the owner confirmed this. Those categories become text in `text-2`, with a Lucide icon when one fits. The only colored exception is `destructive`, for delete and error states. In phase 0, point every `--tint-*` variable at `text-2` (and `--tint-alert` at `destructive`) so pages that haven't been rebuilt yet lose their colors right away.

### Type

- **Headings, page titles and large numbers:** Archivo, using its variable width axis at 125% (Archivo Expanded), weight about 560, tracking -0.015em. Load it with `next/font/google` and `axes: ["wdth"]`. Headings are mixed case, never uppercase.
- **Everything else:** Hanken Grotesk, with tabular figures for counts and dates.
- **Small uppercase labels** (11 to 12px, tracking 0.1em, weight 600) are allowed only where the label is the heading itself, such as the "Platinum" heading in the game sidebar, and for tier names.
- Geist, Anton and Yellowtail are removed from `layout.tsx`.

### Shape and depth

- Radius: 4px on covers and icons, 6px on buttons and inputs, 8px on dialogs and menus. Nothing goes above 8px except avatars, which are round.
- Covers and icons get a 1px `rgba(255,255,255,0.06)` ring so dark art doesn't melt into the background.
- Shadows go only under menus, dialogs and popovers, and they stay subtle.

### Layout

- **Sections are separated by hairlines and whitespace, not boxes.** No card ever sits inside another card.
- **Lists are rows divided by hairlines.** Grids are covers.
- **Width:** content maxes out at 1240px, with 40px gutters on desktop and 16 to 20px on phones.

### Trophies

- **Icons** sit inside a 1px ring in their tier color, inset about 2px.
- **Unearned trophies** keep today's treatment: `grayscale(1) brightness(0.65)`, with the title in `text-2`.
- **Tier names** are small uppercase text in the tier color.
- **The progress bar** is split into three segments (gold, silver, bronze), each sized by that tier's share of the list and filled to the earned fraction. Below it is one line of per-tier counts, such as "2 / 3 Gold". The total, such as "31 / 41", appears once, in the display font.
- **The Platinum stays out of the count and the bar,** as it does today. The backend awards it when the rest of the list is done (`notPlatinum`, `trophyAchievementCount`). Its status shows only in the Platinum frame. This is my call: the mockup counted it, which would change the number users see and show the Platinum twice.
- **Earned trophy rows show the date earned,** from `UserAchievement.createdAt`. Rows that `withoutBulkMarked` (`src/schema/queries/activity.ts` in the backend) would hide from the feed are old bulk imports that share one timestamp; they show no date, because that date is the import, not the play.
- **The Platinum frame** keeps its current behavior: it shows the Platinum's icon, falls back to the box art, and stays grayscale until the player makes progress. Its ring is `platinum`.
- **Trophy descriptions** stay hidden behind the eye toggle by default, as today.

### Buttons and controls

- **Primary:** `text` fill with `bg` text.
- **Secondary:** transparent with a `line-strong` border.
- **Ghost:** text only.
- **Destructive:** used only in confirm dialogs.
- **Hover:** a slight background or opacity change, with no movement.
- **Focus:** a visible 2px `text` ring with an offset.
- **Tabs:** text with a 1px underline on the active tab.
- **Filters:** plain text segments.

### Icons and motion

- **Icons:** Lucide only (project rule), 16px, in `text-2`.
- **Transitions:** 150ms for color and opacity only. No entrance animations.
- **Loading:** every async state keeps a skeleton shaped like the real layout. `PageSkeleton`'s variants survive, restyled.

### Page shell

- **Header:** a hairline at the bottom; the logo; text nav (Games, Bundles, Leaderboards, Activity); a search field with a `/` shortcut; and the avatar menu. The phone menu keeps today's behavior.
- **Footer:** a hairline at the top, the copyright, and the Privacy, Terms, Age Suitability and Accessibility links. These pages already exist and must stay linked.

### Game page header

At launch there's no art band. The page opens on the title block: cover on the left, then the title, meta line and actions, as in the mockup but without the image above. The owner chose this because the database has no key art yet, and stored screenshots can show mature scenes at the top of the page.

Build the title block so an art band can be added above it later without restructuring the page. The planned band is about 360px of official key art fading into `bg` through a vertical scrim, with the cover overlapping its bottom edge (see "Follow-ups").

## Content (decided)

The mockup sets the content of the game page and the home page, not just their look. The owner approved the lists below. Every other page keeps its current content and only gets the new look.

### Game page (`games/[id]`)

It stays a page for one platform, and `games/title/[slug]` stays the platform picker.

**Added:**
- **Earned dates** on trophy rows (see "Trophies").
- **A "Your copy" sidebar block** for signed-in owners, showing:
  - platform (`UserGame.platform`)
  - digital or physical (`CollectionItem.isDigital`, shown only when a collection item exists)
  - first played (the earliest `PlaySession.playedOn`, shown only when there's a session)
  - last trophy (the latest `UserAchievement.createdAt` in this game's lists)
- **An Editions tab** listing the game's versions (`GameVersion`).
- **The meta line lists every platform the game family is released on,** next to the developer and year.
- **A sort control** with the list's own order as the default and labeled for what the list is (for example "PSN order" on official lists, "List order" on completionist ones). The builder picks the other sort options.

**Kept, restyled** (the mockup left them out, but they're real features):
- the status, collection and buylist buttons
- Extra lists (non-gating lists such as DLC and online trophies)
- rarity % on each trophy
- Platinum holders, moved under the Platinum frame in the sidebar
- the description, collapsed by default
- publisher, genre and age rating, in a sidebar block

**Dropped:**
- the stat row, since its numbers repeat the progress block
- the screenshot gallery and its lightbox

### Home

**Added:**
- **A cover wall** beside the headline, made of real catalog covers. The mockup's dot on a cover marks a game the signed-in player has platinumed. Show it only when signed in.
- **"Popular this week":** the games added to the most libraries in the last 7 days (count `UserGame` rows by `createdAt`). While fewer than six games have any adds that week, fill the rest with the games with the most trophies.
- **"Recent platinums":** the latest Platinum awards from the existing activity feed.

**Dropped:** the typing headline, the rotating spotlight (the cover wall replaces it), the "Clear the list" steps and the silhouette trophy shelf (`TrophyShelf`).

The headline is plain text: "Every game you own, in one place." The mockup's placeholder usernames and dates are not real data.

## Build approach

### Approaches considered

- **A. New tokens first, then rebuild page by page on main (chosen).** The site works at every step, and each step lands as small commits on main. That's how this repo is already worked on: other sessions commit to the same checkout most days. The cost is that some pages show old layouts in new colors for a while.
- **B. Build the new site alongside the old one and switch over at the end.** This gives a clean cutover. It was rejected because other sessions keep changing the same pages, so the parallel copy would drift and merging it back would be painful.
- **C. Restyle the CSS modules in place, without shadcn.** This is the fastest way to the new look. It was rejected because it keeps the hand-written CSS and doesn't give the owner the component base they asked for.

### Phases

**0. Foundation**
- Add the new tokens to `globals.css` and map the shadcn variables (`--background`, `--primary`, `--ring` and so on) onto them.
- Point the old variables (`--bg-primary`, `--text-secondary`, `--nintendo-red` and so on) at the closest new values. Every page that hasn't been rebuilt yet then picks up the new palette immediately. For example, `--nintendo-red` becomes `text` for buttons and `destructive` for errors, depending on use.
- Remove the body's radial gradients.
- Switch the fonts in `layout.tsx`.
- Restyle the existing shadcn components in `src/components/ui` (button, card, dialog, input, select and so on) to the new tokens. Drop variants with no place in the new system, such as `neon`.

**0b. Backend additions** (in `trophy-rooms-backend`, following its own `CLAUDE.md`)
- Expose the earned date on achievements for the signed-in user, hidden for bulk-imported rows.
- Add the "Your copy" fields, the game's versions and the family's platforms to what the game page can query.
- Add a `popularGames` query for the home shelf, with the fallback described above.
- No migrations. Each change ships, and Railway deploys it, before the web page that uses it is rebuilt.

**1. Shell and shared components**
- Rebuild the header, footer and page container.
- Rebuild the shared components that most pages use: game card, trophy row (today `AchievementCard`), the empty, error and skeleton states, filter tabs, pagination, the stat components, and the modals.
- Merge or delete components that turn out to repeat each other. That's a builder call.

**2. Pages, most-seen first**
1. Home
2. `games/[id]`
3. `games`
4. `library`
5. `users/[id]`
6. `dashboard`
7. `trophy-room`
8. `activity`
9. `leaderboards`
10. `collection`
11. `buylist` and `users/[id]/buylist`
12. `journal`
13. `bundles` and `bundles/[id]`
14. `dlcs/[id]`
15. `games/title/[slug]`
16. `games/new`
17. `account` and `profile`
18. Sign-in and sign-up
19. The legal pages
20. Admin, last

Each page follows the same steps: rebuild it with Tailwind and shadcn, delete its CSS module, pass `npm run lint` and `npm run build`, check it in a browser at desktop and phone widths, then commit.

**3. Cleanup**
- Delete the old variables and any cabinet CSS left over.
- Keep public assets that the emails or the iOS app still use.
- Write the new design skill at `.claude/skills/trophy-rooms-design/SKILL.md`, covering this visual system.
- Point the "Visual Identity" section of the web `CLAUDE.md` at the new skill. Keep `trophy-cabinet-design` in place for iOS until the iOS project replaces it.

## Constraints

- **Shared checkout.** Other Claude sessions edit and commit in this same checkout at the same time:
  - Commit from a private index (`GIT_INDEX_FILE`), never `git stash`, and check that `git diff --cached` is empty before committing.
  - Don't start a second `next dev` if one is already running; use its port.
- **Every commit:** passes lint and build, is a small conventional commit (`style:`, `refactor:`, `feat:`), and is pushed to `origin main`. Those are the project rules.
- **Production data.** Production was emptied on 2026-12-09, and the local backend `.env` points at production. Never seed, reset or write to it to get test data. If it's still empty when a data page is rebuilt, check that page against a throwaway local database or against frozen API responses (see the web skeleton checks memory).
- **Stack:** Next 15, React 19, Tailwind 4, and shadcn in the `base-nova` style (Base UI). Add new shadcn components through its CLI so they match the existing ones.
- **Accessibility:** keep AA contrast, visible focus states, and keyboard access to menus, dialogs and the description toggle.

## Left to the builder

- The exact spacing scale and breakpoints.
- Component APIs, and which shared components to merge or delete.
- The order inside each phase, and how to split commits.
- Smaller layout choices on pages the mockup doesn't cover. Use the game page and home mockup as the pattern: hairlines, rows, covers, and one display heading per section.

## Follow-ups (separate projects)

- **Key art for the game page header.** Add an IGDB artwork column to `GameFamily`, have the importer fill it, backfill it, and apply the migration to production by hand. Do it once production data is restored. Then add the art band above the title block.
- **The iOS redesign.** iOS copies the token table above and replaces the cabinet look.
- **App Store cards and the sign-up and sign-in emails,** together with the iOS project.

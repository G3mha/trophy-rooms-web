# Sync Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give sync its own page on web (`/sync`) and iOS (account sheet > Sync), listing Steam with its status and a Sync or Connect button.

**Architecture:** A list page reads the user's Supabase identities (like the account page) and shows one row per sync platform. The existing Steam sync page moves under it. No backend changes.

**Tech Stack:** Next.js app router, supabase-js, Lucide; SwiftUI, supabase-swift.

**Spec:** `docs/superpowers/specs/2026-12-12-sync-section-design.md`

## Global Constraints

- UI copy: no em dashes, no filler subtitles (see the trophy-rooms-design skill).
- Web icons from Lucide; the Steam logo is the existing `SteamLogo` brand asset.
- Every web page must be in exactly one list in `src/lib/routes.ts` (`npm run lint` checks it).
- iOS main holds commits until the owner checks on the phone.

## Review Focus

- Steam connect fails or is cancelled: the error shows under the list, the button stops spinning.
- Steam identity with no `preferred_username` or `name`: the row still says "Connected".
- Signed-out visitor on `/sync` or `/sync/steam`: middleware sends them to sign-in.
- Old `/library/steam` bookmarks land on `/sync/steam`.

---

### Task 1: Web Sync page

**Files:**
- Create: `src/app/sync/page.tsx`
- Move: `src/app/library/steam/page.tsx` -> `src/app/sync/steam/page.tsx`
- Modify: `next.config.ts` (redirect `/library/steam` -> `/sync/steam`), `src/lib/routes.ts` (`/^\/library$/`, `/^\/sync(\/steam)?$/`), `src/app/library/page.tsx` (button href), `src/components/Header.tsx` (menu link "Sync", Lucide `RefreshCw`, before Edit profile)

- [ ] The Steam page's not-connected state keeps its link to account settings, which can connect Steam too.
- [ ] `/sync`: `linkIdentity({ provider: "custom:steam", options: { redirectTo: origin + "/sync" } })`; reads `error_description` from the URL like `/account`.
- [ ] Verify: `npm run lint`, `npm run build`, open `/sync` and `/library/steam` in the browser.
- [ ] Commit: move + redirect, then the Sync page + menu link.

### Task 2: iOS Sync list

**Files:**
- Create: `Trophy Rooms/Views/SyncView.swift`
- Modify: `Trophy Rooms/Views/Components/NavigationBarModifier.swift` (row "Sync", `arrow.triangle.2.circlepath`)

- [ ] `SyncView` loads `authManager.currentUser()`, reloads on `AuthUserDidChange`, connects with `authManager.linkSteam(launch:)` the way `AccountView.connect` does.
- [ ] Verify: `swiftc -typecheck` run (see memory), then the owner checks on the phone before commit.

# Sync section (web and iOS)

Approved by the owner on 2026-12-12.

## Why

Steam sync is hard to find. On web it's a "Sync Steam" button on My library, and on iOS it's an unlabeled icon in the Library toolbar. Connecting Steam lives under account settings, in a list of sign-in methods. People should be able to find sync again when they want to update it, and platforms added later (PSN, Xbox and so on) need an obvious home. Those won't be sign-in methods, so they don't belong in account settings.

## Approaches

1. **A Sync page of its own, in the account menu.** Picked. It keeps sync apart from sign-in and security and has room for more platforms.
2. A Sync section inside account settings. Cheaper, but it mixes sync with sign-in.
3. A Sync button on each Connected accounts row. Breaks for platforms you can't sign in with.

## Design

Web
- New page `/sync`, titled "Sync", linked as "Sync" in the account menu next to Edit profile and Account.
- One row per platform. Today that's only Steam: logo, name, and "Connected as <Steam name>" or "Not connected". The button says "Sync" and opens the Steam page, or says "Connect" and runs the same Supabase `linkIdentity` as account settings, coming back to `/sync`.
- The Steam sync page moves from `/library/steam` to `/sync/steam`. `/library/steam` redirects there.
- The library's "Sync Steam" button stays and points at `/sync/steam`.

iOS
- A "Sync" row in the account sheet, under Edit profile and Account settings, opens the same list: Steam with its status, tapping through to the existing Steam sync screen, or a Connect button.
- The Library toolbar icon stays and still opens the Steam screen.

## Non-goals

- No placeholder rows for platforms that don't exist yet.
- No "last synced" time. The backend doesn't record one.
- No backend changes.

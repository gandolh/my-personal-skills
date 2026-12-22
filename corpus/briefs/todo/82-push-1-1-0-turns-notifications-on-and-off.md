# Task 82: push 1.1.0 turns notifications on and off

**Depends on:** none.

**Builder:** Opus: the browser's push rules, for three apps.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by an improvements sweep over the estate's repos. The code was read again before filing. Line numbers
are from that day.

## Context

The shared push library gets the flow that three apps have each written: read the state, turn on, turn off, and forget
on sign-out. Its source is in the libraries repo, `packages/push/`.

Version 1.0.0 holds the small helpers. The flow around them is a near copy in Satchel
(`web/src/settings/Notifications.tsx:117-255`), Almanac (`web/src/account/Notifications.tsx:125-285`) and Orangery
(`web/src/features/reminder/EveningReminder.tsx:124-282`), and the copies differ in small ways. Only Satchel ends the
subscription when someone signs out (`web/src/push/account.ts`). In the other two a signed-out browser goes on getting
that person's reminders.

## Decisions

All settled. None is open.

- **Four functions in `push.js`:** `readPushState`, `enablePush`, `disablePush` and `forgetPush`.
- **The app passes in its scope, its public key and its three calls to its own server** (key, save, delete). The
  library knows no address and no words.
- **`readPushState` answers with one value** that says what a screen has to show: not supported and why, blocked, off,
  on, or on in the browser but unknown to the server.
- **Turning off unsubscribes the browser first and then tells the server.** A failed delete on the server is
  swallowed: the push service answers 404 or 410 at the next message, and the server forgets the subscription then.
- **`forgetPush` never throws and takes at most two seconds**, as Satchel's does, so signing out always works.
- **Rebinding after a sign-in stays in Satchel.** Nobody else needs it.
- **Version 1.1.0.** Nothing that exists changes.

## Files you OWN

- libraries: `packages/push/src/`, `packages/push/README.md`, `packages/push/CHANGELOG.md`,
  `packages/push/package.json`, the table in the root README

## Files you must NOT touch

- libraries: `packages/theme/`, `ward/`. The three apps: each has its own task for the switch.

## What to do

1. Put the three copies side by side and list where they differ. Decide each from what the browser does, and write the
   list into the outcome note.
2. Write the functions with a fake `pushManager`: permission denied, permission dismissed, no worker, a key that
   changed, a server that doesn't answer.
3. Write the changelog entry with what an app deletes when it moves.

## Acceptance

- The tests pass, and a server that never answers doesn't hold `forgetPush` past two seconds.
- `npm run check` exits 0 in libraries. Nothing deploys: the apps take it with their own tasks.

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

## Outcome (2026-12-22)

push 1.1.0 is in the libraries repository, the commit ending in "(brief 82)": `readPushState`, `enablePush`, `disablePush`
and `forgetPush`, 30 new tests against a fake `pushManager`, and 19 deliberate breaks of the source that the tests caught.
`npm run check` exits 0 there. No real browser ran it: the first app that switches tries it in Chrome on Android.

**Where the three copies differed, and what the library does:**

| Point | The copies | The library |
|---|---|---|
| finding the worker to read the state | Satchel and Almanac wait up to 4 seconds, then say "can't"; Orangery looks once | looks once: reading needs no active worker, so the screen says off at once |
| finding it to turn off | the same two wait, then say off with the subscription still there | looks once |
| the order when turning off | Satchel: the browser first, a server failure ignored; the others: the server first, and they stay on if it fails | Satchel's, so turning off works offline |
| the browser can't unsubscribe | Satchel shows the error; the others say off and turn on again at the next check | Satchel's: `disablePush` rejects |
| registering a missing worker | Orangery only | an optional `registerUrl`, used when turning on |
| an "asking" line | Orangery only | no option: the app can ask for the permission itself first |
| the key call | Satchel's answers an object, the others a string | a string |
| signing out | Satchel only | delete and unsubscribe at the same time, two seconds at most |

**Settled here, because all three did the same or none did anything:**

- The state for "the server doesn't know it" is `on-unsaved`: the save at reading failed or took over 4 seconds. Each app
  needs words for it, and the first check waits for that save.
- A server without keys: `key`'s own error passes through, before "blocked" is looked at.
- On a shared origin the browser can answer with another app's worker of a wider scope. The new functions ignore it, or
  signing out of one app could end another app's subscription.
- A subscription without keys is ended before `enablePush` throws, and `disablePush` waits two seconds at most.

**For the app tasks (Almanac 29, Orangery 12, Satchel 26):** `packages/push/CHANGELOG.md` lists what each deletes and what a
person can notice. `scope` must match the registered scope exactly, with its last slash. Call `enablePush` straight from the
tap. Almanac and Orangery add `await forgetPush(push)` before their logout call.

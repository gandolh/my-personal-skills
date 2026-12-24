# Task 117: theme 1.2.0: a theme picked in one tab shows in the others

**Depends on:** none. It touches the same README table of the libraries repo as
[task 118](../todo/118-a-vendored-copy-is-what-its-version-says.md), so the two are built one after the other.

**Builder:** Sonnet: one listener in a small store and its tests. The change was tried in a copy.

**Before you start:** run `brief-board guide`.

Filed 2026-12-23 by the third improvements sweep over the estate's repos. The code was read again before filing. Line
numbers are from that day.

## Context

In the libraries repo. When somebody picks Dark in one tab, the other open tabs of that app stay light until they are
reloaded, and the switch in them still says Light.

The choice is saved in `localStorage`, which all tabs of an app share. The store reads it once, when it is made
(`packages/theme/src/store.ts:71`), and nothing listens for a change from outside. Run on 2026-12-23 in Chromium with
the built library, one second after Dark was picked in the first tab: the second had `data-theme="light"`,
`getTheme()` said `light` and the theme-color meta was the light one, while the saved value was `dark`. A reload
brought it right.

An installed app and a browser tab beside it differ in the same way when they share their storage. Eight apps use this
store: almanac, brief-board, gazette, lantern, oriel, satchel, shelfmark and wicket. The browser has an event for
this, `storage`, which fires only in the other tabs. Shelfmark, orangery and lectern already use it for other things.

## Decisions

All settled. None is open.

- **The store listens to `storage` on `window`** from the moment it is made, for as long as the page lives, as it does
  for a system change.
- **It acts on its own key, and on a key of `null`** (somebody cleared the storage). A bare `theme` key or another
  app's key does nothing.
- **An unknown or missing value reads as light,** as it does when the store is made. The carry-over from the bare key
  doesn't run here.
- **It never writes storage in answer.** Two tabs would otherwise answer each other.
- **It does the rest of what a pick does:** `data-theme`, both metas when asked, and every subscriber, so `useTheme`
  and `useResolvedTheme` render again. The same value again does nothing.
- **It asks first whether `window.addEventListener` is a function.** The theme tests of brief-board, shelfmark and
  satchel stub `window` with an object that has none, and they must pass with the new copy.
- **No option.** There is no app that would want its tabs to differ.
- **The boot script doesn't change.** It runs before there is anything to follow.
- **Version 1.2.0.** No app changes its code.
- **The apps take it with their next web change.** None needs a deploy of its own for this.

## Files you OWN

- libraries: `packages/theme/src/store.ts`, `packages/theme/src/store.test.ts`, `packages/theme/README.md`,
  `packages/theme/CHANGELOG.md`, `packages/theme/package.json`, and the theme row in `README.md`
- my-personal-skills: the section "The theme library" in `skills/base-ui/references/theme.md`, with the plugin's
  version as its rules say

## Files you must NOT touch

- libraries: `packages/theme/src/boot.ts` and its snapshot, `packages/push/`, `ward/`, `scripts/`
- Every app

## What to do

1. Write the tests with a dispatched `StorageEvent`: the app's key with each of the three themes, with an unknown
   value and removed, a key of `null`, the bare `theme` key, another app's key, and the same value twice. Check the
   attribute, both metas, the subscriber's calls and that `setItem` was never called. One test makes a store with
   `window` stubbed as `{}`.
2. Add the listener. It needs about ten lines beside `apply` and `setTheme`.
3. README: one line under "Behaviour". Changelog entry, version, table row.
4. In the skill's section: the version, and one bullet that says the store follows other tabs.

## Acceptance

- The new tests fail when the listener is taken out.
- In Chromium, two tabs of a page with the built store: after a pick in the first, the second shows it without a
  reload. Say in the outcome what was run.
- The boot script's snapshot is unchanged.
- `npm run check` exits 0 in libraries, and the skill repo's own checks pass. Nothing deploys.

## Outcome (2026-12-24)

`theme` 1.2.0 is in the libraries repository, the commit ending in `(brief 117)`. The theme section of `base-ui` follows
in v0.105.1. `npm run check` exits 0 in both. No app was touched.

**The listener** is one function beside `setTheme`. On its own key, or on a key of `null`, it reads `<app>.theme` again
without the carry-over. When the value is a new one it sets the attribute and the metas and calls every subscriber.

**It reads the storage, not the event's `newValue`.** Two things come out right that way. A frame of the same tab that
clears its `sessionStorage` also sends a key of `null`, and the theme stays. Two tabs that pick at the same moment both
end on the value that was saved last.

**Tests.** Ten new ones, with a dispatched `StorageEvent` after the storage was changed the way another tab changes it.
Six failed before the listener existed. The other four guard what it must not do. Then ten rules were broken once each,
and every break failed a test: no listener; no check that `addEventListener` is a function; writing back; acting on the
bare key; acting on every key; ignoring a cleared storage; telling subscribers of the same value again; running the
carry-over; not telling subscribers; not setting the attribute.

**In Chromium 160**, two pages of one browser context, each with the built `theme.js` and a small React switch on both
hooks, one second after each pick in the first page:

| Pick in the first | The second with 1.1.0 | The second with 1.2.0 |
|---|---|---|
| Dark | light, the light meta | dark, the dark meta |
| System | light | system, `light dark` in the color-scheme meta |
| Light, then Dark again | light | light, then dark |

No page was reloaded, the second page wrote nothing in answer, and a pick in the second showed in the first. The bare key
and another app's key changed nothing. A cleared storage brought it back to light.

The boot script and its snapshot are unchanged. `package-lock.json` in libraries carries the new version too, which the
list of files above doesn't name.

Owner steps: push libraries, and update the plugin.

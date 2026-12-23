# Task 119: The limits follow a reset

**Depends on:** 109 (it changes `plugin.json` too, so this one comes after it).

**Builder:** Opus, on the owner's word of 2026-12-23 for this batch.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md` and `docs/architecture.md`.

Filed 2026-12-23 on the owner's words: "the extension didnt reset the weekly usage even though we did a reset. Can you
check why?", and after the cause was shown, "yes please clean the stale information and use fresh from claude". The cause
was found that day in the code and in the stored values. Line numbers are from that day.

## Context

On 2026-12-23 the account's weekly limit was reset. Claude Code's own reading said 2.6% at 15:24. The pane's `Week` row
said 93% at 15:43 and would have said so until the window ended two days later.

Both readings had the same end of window, `2026-12-25T20:00Z`. The mod keeps one reading per limit in its store, shared by
every session of the computer, and picks the newer of two with `isNewer` (`hooks/features/quota/quota.service.ts:38`):
a later end of window wins, and with the same end (within a minute, line 40) the higher share wins. That rule assumes a
share only rises inside one window. A reset lowers the share and leaves the end where it was, so the fresh 3% lost against
the stored 93%, both when the row is drawn (`loadQuota`, line 18) and when a reading is kept (`recordQuota`, line 10).

The rule is there because the engine gives a reading no time. `SessionRateLimit` has `kind`, `percentUsed` and `resetsAt`
only, and a session that has been quiet for an hour still answers `$.session.usage()` with the limits of its last
response. Without the rule such a session would draw its old figure over a newer one from the store.

What the engine does say: `session.measure` carries `changed`, the units that moved since the last measurement, and
`"rateLimits"` is one of them (`UsageUnit`). Its `rateLimits` are "the rate-limit windows the last response reported".
So a measure that names `rateLimits` is a fresh reading, and the mod can stamp it itself.

The stale 93% was taken out of the owner's store by hand that day. The code is unchanged.

## Decisions

All settled. None is open.

- **A kept reading carries the time it was taken:** `readAt?: number` on `QuotaWindow`, from `$.clock.now()`. It is
  optional because the store holds readings from before this change.
- **A reading is kept only at a `session.measure` whose `changed` names `rateLimits`.** The hook gets the matcher
  `{ changed: "rateLimits" }`, as `fill` has `{ changed: "context" }`. A measure for the context alone keeps nothing: its
  limits may be older than what another session stored.
- **The later `readAt` wins,** whatever the share and whatever the end of window. A reading without `readAt` counts as
  taken at 0, so the first new one replaces it. `isNewer`'s two rules and `SAME_WINDOW_MS` go.
- **The row is drawn from the store.** The session's own `$.session.usage()` fills in only a limit the store has no
  reading for, or one whose stored window has ended. When the store can't be read, the row is drawn from the session's
  own reading alone, as today.
- **Nothing else changes:** the rows, their order, their colours, `0%` after the end of a window, the store's key.
- **A patch release.** No setting.

## Files you OWN

- `mods/session-panel/hooks/features/quota/` (service, repository, controller, tests), `types/index.d.ts` (`QuotaWindow`)
- The line about the quota in the mod's `README.md` ("How it works" list) and `docs/architecture.md` ("Rules the engine
  sets", the sentence that says `quota` has the bare `session.measure`), and `plugin.json`

## Files you must NOT touch

- `hooks/features/fill/`, `quota.view.tsx` beyond what the new `loadQuota` needs, the meter row in `ui/components.tsx`.

## What to do

1. Tests first, in `quota.test.tsx`:
   - a reset: kept `seven_day` 93 with `readAt` 1000, then a measure with `seven_day` 3 and the same `resetsAt` at 2000.
     The row shows 3%.
   - a kept reading without `readAt` loses against any measured one.
   - a measure whose `changed` is `["context"]` keeps nothing.
   - the store says 3 and the session's own usage says 93, same window: the row shows 3%.
   - a limit the store lacks is drawn from the session's own reading.
   - a stored window that has ended gives way to the session's own later one.
   The test "the newest reading wins, whichever session had it" is rewritten on `readAt`.
2. The service and the hook, then the two doc lines.
3. Try it in a private session started with `--plugin-dir` on a copy: write a `seven_day` entry of 93 with the live
   `resetsAt` and no `readAt` into that session's store file (Claude Code keeps one JSON file per mod under its
   `plugins/store/` folder; a `--plugin-dir` session has its own), send one short prompt, and read the `Week` row.

## Acceptance

- [x] The six tests of step 1 pass, and the reset test fails on the code as it is today.
- [x] In the private session of step 3 the `Week` row shows the account's real share after one answer. Quote the stored
      93 and the share shown.
- [x] A second private session that sent nothing shows the same share as the first, from the store.
- [x] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open.

## Outcome (2026-12-23)

Built in session-panel 1.4.1, the commit ending in `(brief 119)`. On the code of before, five of the six tests failed, and so
did the rewritten one. The sixth, about a window that has ended, passed: that already worked. Then 14 lines were broken one at
a time. One break found no failing test: nothing checked the `0%` after the end of a window. It has a test now.

**The private sessions,** with Haiku 5.5 on Claude Code 2.1.357:

| When | In the store, `seven_day` | The `Week` row |
|---|---|---|
| first session, nothing sent | 93, no time | 93% |
| first session, after one answer | 11, with its time | 11% |
| second session, nothing sent | the same 11 | 11% |

- `/usage` said 12% a minute and a half later, with other sessions at work on the same account.
- To see that the second session reads the store, 42 was written there by hand. Its row showed 42% about half a minute
  later.
- The one answer cost $0.0015 by `/usage`. The second session cost nothing.
- **Every `--plugin-dir` copy of a mod shares one store file,** because the file is named after `<mod>@inline` and not after
  the folder. The copy here had another name in its `plugin.json` and its code, so it got a file of its own.

**When a reading is lost.** In both cases the row keeps the share of the reading before, and the next measure that names the
limits puts it right, from any session. That is a session's first answer, or one after which a limit has moved a whole point,
so not every answer.

- **Two sessions write at nearly the same time.** Each reads the store and then writes it, so the later write can drop the
  other's. That costs one reading, and both were taken within the same moment.
- **The computer's clock steps back.** A reading taken after a step of 25 seconds looks older than one from just before it
  and is dropped. Tried in a test copy: 93% stayed after the step and also 25 seconds later, and the next measure showed 4%.
  Only a reading that comes less than the step after another one is hit.

A session that still runs 1.4.0 keeps the higher share by the old rule and writes it without a time. The next measure in a
session with 1.4.1 replaces it.

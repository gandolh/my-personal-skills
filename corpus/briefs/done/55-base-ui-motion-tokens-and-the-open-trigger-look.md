# Task 55: base-ui motion tokens and the open trigger look

**Depends on:** none.

**Builder:** sonnet. Two rules' wording, about a dozen class strings in the references, one Tailwind check.

**Before you start:** run `brief-board guide`.

## Context

Filed 2026-12-02 by task 53 ([juxtopposed-2026-12.md](../../wiki/juxtopposed-2026-12.md), patterns 5 and 6).

**Motion.** juxtopposed's Stack Sorted runs every state change on one duration and one curve, and the app reads as
made by one hand. The estate's apps have no shared names, so each picks its own:

- Almanac and Shelfmark: `--duration-fast: 120ms`, `--duration: 180ms`, `--duration-sheet: 240ms`,
  `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`.
- Postern: `--duration-fast: 120ms`, `--duration-normal: 200ms`, `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)`, and one
  `prefers-reduced-motion` block that sets both durations to `0ms`. Its brief 09 adds `--ease-in`.
- Satchel's brief 10 plans `--duration-fast`, `--duration-base` (200 ms), `--ease-out` and `--ease-in`; its brief 11
  adds `--ease-nav`.

base-ui rule 7 says "Motion keys on `data-starting-style` and `data-ending-style`, under `motion-safe:`; keyframes are
`--animate-*` in `@theme`" and names no timing. The skill's own references hold literal timings: `duration-100`,
`duration-150`, `duration-200` and `duration-300` classes in `dialog.md`, `confirm.md`, `toast.md`, `tooltip.md`, `drawer.md`,
`tabs-toggle-group.md` and `tailwind.md`, and `--animate-fade-in: fade-in 150ms ease-out` in `tailwind.md`.

**The open trigger.** In juxtopposed's VLC file, a button whose panel is open wears the look of a toggle that is on,
so the eye pairs the panel with its button. In base-ui, `toolbar.md` already styles `data-popup-open:bg-hover` and
`select.md` `data-popup-open:border-accent`, but the Menu and Popover triggers in `menu.md` and `popover.md` show
nothing while open, and no rule asks for it. `tailwind.md` lists the variant only as an example.

## Decisions

All settled. None of them is open.

- **Rule 7 gains the timing tokens.** Its new text: "Motion keys on `data-starting-style` and `data-ending-style`,
  under `motion-safe:`; keyframes are `--animate-*` in `@theme`. The app's common timings are tokens with these names:
  `--duration-fast` (100 to 150 ms: colour fades, small exits), `--duration-normal` (180 to 220 ms: enters and state
  changes), `--duration-slow` (240 to 300 ms: drawers, sheets, screen changes), `--ease-out` for enters and changes,
  `--ease-in` for exits. A moment that needs another value (a 90 ms press, a 160 ms tick) writes it once, in its
  keyframe or its class, under `motion-safe:`. An exit is shorter than its enter. A transition names its properties
  (`transition-colors`, `transition-[opacity,scale]`), never `transition-all`. One `prefers-reduced-motion: reduce`
  block sets the duration tokens to `0ms`." The Why column: "One scale and one curve make every control feel made by
  one hand; the apps had three names for 200 ms. Zeroed tokens and `motion-safe:` honour reduced motion, and a named
  property list never animates layout by accident." Enforced by review.
- **The names are fixed; the values are the app's.** The ranges hold every app's current token values, and a
  moment's own value stays legal, so nobody's motion changes: the Satchel and Postern motion briefs use 90, 140, 160,
  180, 260 and 280 ms for single moments, and exits at 60 to 86% of their enters. Hallmark's microinteractions aim
  exits at 60 to 75%; the rule asks only that an exit be shorter, so no app brief has to change. An app may add one
  more easing named for its use (`--ease-nav` for a screen slide). `--duration-normal` wins over `--duration-base`
  and `--duration` because Postern ships it today.
- **Where they live.** `--ease-*` is a Tailwind namespace: the easings go in `@theme` after `--ease-*: initial`, which
  gives `ease-out` and `ease-in` utilities. Durations are not a namespace; classes use `duration-(--duration-fast)`.
  Step 1 checks, in the Tailwind version `tailwind.md` records, whether an unused non-namespace `@theme` variable is
  emitted. If it is, the durations go in `@theme`; if not, in `:root` inside `@layer base`. The reference says which.
- **Rule 4 gains one sentence:** "A trigger whose popup is open shows it through `data-popup-open:` (the references
  use `bg-hover`, as a pressed toolbar button does), so the eye pairs the popup with its button." No new rule number,
  so the skill's description keeps "17 numbered rules".
- **No sweep.** This brief edits no app. Postern already uses the names. Almanac and Shelfmark rename `--duration` to
  `--duration-normal` and `--duration-sheet` to `--duration-slow` in their next motion or base-ui brief. Satchel, if
  its brief 10 ships `--duration-base` first, renames it in its next motion change. The history paragraph lists them.
- **No check-base-ui rule.** Token names in CSS vary too much for a regex worth its false positives; review carries
  it. A check can follow if the drift returns.

## Files you OWN

- `skills/base-ui/SKILL.md` (rules 4 and 7, and the rules 7 and 8 note under the table if it names timings)
- `skills/base-ui/references/tailwind.md` (the token block, the motion example, `--animate-fade-in`)
- The class strings with literal durations in `dialog.md`, `confirm.md`, `toast.md`, `tooltip.md`, `drawer.md`,
  `tabs-toggle-group.md`, and the trigger class strings in `menu.md` and `popover.md`
- The plugin version (`.claude-plugin/plugin.json`, both places in `.claude-plugin/marketplace.json`), the version
  line in `README.md` and `docs/history.md`
- `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- Any app repo, and `house-style/` (no new check).
- The other skills, and every vendored skill.

## Steps

1. Check the Tailwind question above in a scratch Vite app with the version `tailwind.md` records (outside the repo,
   deleted after), and note the result in `tailwind.md` the way its "Checked in 4.3.5" lines do.
2. Write rule 7's and rule 4's text as given.
3. Add the token block to `tailwind.md`'s stylesheet example (`--duration-fast: 120ms`, `--duration-normal: 200ms`,
   `--duration-slow: 260ms`, `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)`, `--ease-in: cubic-bezier(0.7, 0, 0.84, 0)`,
   and the reduced-motion block), and make `--animate-fade-in` use them.
4. Replace every literal duration class in the references with its token (`duration-100` and
   `duration-150` become `duration-(--duration-fast)`, `duration-200` becomes `duration-(--duration-normal)`, the
   drawer's `duration-300` becomes `duration-(--duration-slow)`), and add the matching easing
   class where a transition has none. `data-swiping:duration-0` stays: it is a swipe, not a timing.
5. Add `data-popup-open:bg-hover` to the Menu and Popover triggers in `menu.md` and `popover.md`.
6. Bump the plugin's minor version the way `corpus/CLAUDE.md` says. The `docs/history.md` paragraph names the apps
   that rename on their next motion change.

## Acceptance

- [ ] `grep -rnE "duration-[0-9]" skills/base-ui/references` prints only `duration-0` lines.
- [ ] `grep -rn "transition-all" skills/base-ui/references` prints nothing.
- [ ] Rule 7 names the five tokens, the ranges, the one-off value, the shorter exit and the reduced-motion block; rule 4 names
      `data-popup-open:`; the description still says 17 rules.
- [ ] The Tailwind check's result is written in `tailwind.md`, and the token block's placement follows it.
- [ ] `node scripts/check-skills.mjs` exits 0 and `bash corpus/lint.sh` exits 0.

## Owner steps

- Update the plugin. No app changes until its own brief.

## Owner decisions

- Asked 2026-12-02 (owner, task 53): refresh the personal skills "for better human taste" from juxtopposed's work,
  each change as its own brief. The token names, the ranges, the placement rule and the no-sweep adoption are task
  53's calls, made from the four apps' stylesheets and briefs.

## Outcome (2026-12-04)

Done in v0.73.0. The Tailwind check: an unused non-namespace `@theme` variable is not emitted, so the durations live in `:root` inside `@layer base` and the easings in `@theme`; the result is in `tailwind.md`. Beyond the brief, drawer exits use `--duration-normal` against the `--duration-slow` enter so the exit is shorter, and dialogs, popups and the drawer carry `ease-out` with `data-ending-style:ease-in`. Menu and Popover triggers take `className` on the Base UI Trigger (the `render` element merges it).

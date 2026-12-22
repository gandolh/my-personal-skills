---
name: base-ui
description: The estate's conventions for React UI built on Base UI (@base-ui/react, pinned at 1.9.0) and styled with Tailwind 4, as 18 numbered rules, each with its reason and what enforces it (the house-style check-base-ui script, or review). Copy-ready Tailwind wrappers for dialogs, menus, popovers, selects, tabs, toasts, forms and the rest, the Light / Dark / System theme switch, the one stylesheet and its token names, and the method for moving an app from plain CSS to Tailwind.
when_to_use: Use when the user says "Base UI", "add a dialog", "style a Base UI component", "why does check-base-ui flag this", "move this app to Tailwind", or a repo brief says to follow the base-ui skill. Not for the visual direction of a redesign (the design skills) or for server code.
paths: ["**/*.tsx", "**/web/src/**", "**/ui/src/**", "**/src/components/**"]
---

# Base UI with Tailwind

Every web app in the estate builds its interactive parts on Base UI
(`@base-ui/react`), pinned at 1.9.0, and styles the whole app with
Tailwind 4. There is no shared component library: each app keeps its own
look on purpose (many carry a `DESIGN.md`), and the one shared kit that
exists, imbatranimOS's, shows what lockstep costs. What repeats from app to
app is behaviour and its traps: an Esc that closes the wrong layer, a
button nested in a button, a select showing a raw id, a native `confirm()`.
This skill writes those down once, as numbered rules and as wrappers each
app copies and restyles with its own tokens.

The verdict is in the library's [decisions.md](../../corpus/wiki/decisions.md),
and the owner's calls, whose Q numbers appear below, are on
[grilling-2026-11-10.md](../../corpus/wiki/grilling-2026-11-10.md) and
[its technical page](../../corpus/wiki/grilling-2026-11-10-technical-calls.md).

## How the rules are checked

House-style brings the checker to each repo; `check:conventions` runs it:
`node vendor/house-style/bin/check-base-ui.mjs [--warn-only] [--version 1.9.0] [repo-root]`.
Errors are rules 1, 2, 3, 5, 6 (arbitrary colours only), 11, 14 (the key only)
and 18; warnings are 9 and 10; the rest is review. A finding the repo accepts
is an exception with a `reason` in its `conventions.json`.
[checking.md](references/checking.md) has the exit codes, the web roots, what
tests are exempt from and when an exception is right.

## The rules

| # | Rule | Why | Enforced by |
|---|---|---|---|
| 1 | Pin exactly: `"@base-ui/react": "1.9.0"`, never `^` or `~` | The estate moves together; a later bump is a brief of its own, like the library's brief 04 | `check-base-ui` rule 1, in every `package.json` from a web root up to the repo root |
| 2 | Import a part's subpath, `@base-ui/react/dialog`, never the package root | One module per part keeps the dev server and tests small, and a grep for a part finds every use | rule 2 |
| 3 | Base UI is imported only under a `ui/` folder: one wrapper per primitive at `components/ui/<Name>.tsx`, or a composite only one feature uses in `features/<name>/ui/` (Q15, Q59). Feature code imports the wrapper | The look and the behaviour rules live in one file per primitive, and a Base UI change touches one folder | rule 3, against the `ui` globs; tests exempt |
| 4 | Style each part with Tailwind on its `className`: state through `data-*` variants (`data-checked:`, `data-[side=top]:`), positioner variables through `origin-(--transform-origin)` and the like, merged with `cn()` from `src/lib/cn.ts`. No CSS selector aimed at a part, no query into Base UI's DOM. A trigger whose popup is open shows it through `data-popup-open:` (the references use `bg-hover`, as a pressed toolbar button does), so the eye pairs the popup with its button | The state is on the element; Base UI's inner markup is not an API and changes in minor releases | review |
| 5 | One stylesheet, `src/styles/index.css`: `@import "tailwindcss"`, the `@theme` tokens, `@custom-variant dark`, fonts, third-party CSS in `layer(vendor)`, a small `@layer base`. No other `.css`, no CSS modules, no inline `style` except computed geometry | Cascade layers decide what wins only when every rule sits in one ordered stack | rule 5: other stylesheets, CSS modules, and the one without `@import "tailwindcss"`. Inline `style` is review |
| 6 | Colours, radii, shadows and z-indexes come from `@theme` tokens named for a role (`bg-surface`, `text-ink`, `rounded-control`, `z-popup`; Q17, Q61). No arbitrary colour | A token restyles the app at once, and dark mode is a token's second value | rule 6: an arbitrary colour anywhere in code (`bg-[#…]`, `rgb(`, `hsl(`, `oklch(`, `color-mix(`, in `cn()` and cva too). Radius, shadow and z literals are review |
| 7 | Motion keys on `data-starting-style` and `data-ending-style`, under `motion-safe:`; keyframes are `--animate-*` in `@theme`. The app's common timings are tokens with these names: `--duration-fast` (100 to 150 ms: colour fades, small exits), `--duration-normal` (180 to 220 ms: enters and state changes), `--duration-slow` (240 to 300 ms: drawers, sheets, screen changes), `--ease-out` for enters and changes, `--ease-in` for exits. A moment that needs another value (a 90 ms press, a 160 ms tick) writes it once, in its keyframe or its class, under `motion-safe:`. An exit is shorter than its enter. A transition names its properties (`transition-colors`, `transition-[opacity,scale]`), never `transition-all`. One `prefers-reduced-motion: reduce` block sets the duration tokens to `0ms` | Base UI keeps a popup mounted until its transition ends. One scale and one curve make every control feel made by one hand; the apps had three names for 200 ms. Zeroed tokens and `motion-safe:` honour reduced motion, and a named property list never animates layout by accident | review |
| 8 | Every popup goes through its `Portal`, and its z-index comes from the token scale | A popup inside `overflow` or a transform gets clipped; literal z values put a Select under a Dialog in imbatranimOS | review |
| 9 | A trigger that wraps a component uses `render`: `<Tooltip.Trigger render={<Button … />} />`, for every trigger. A `render` function returns the element itself, not a span around it | A trigger is a `<button>`; a Button inside it nests a button in a button, invalid and click-swallowing | rule 9, a warning. It can't see a part re-exported under a new name; an icon child (from an icon package, or named `…Icon`) is skipped since house-style 1.3.0 |
| 10 | A Select whose values differ from their labels passes `items` to `Select.Root` | Without them the trigger shows the raw value | rule 10, a warning on every `Select.Root` without `items`. Blind to a re-exported root |
| 11 | No `window.confirm`, `alert` or `prompt`. Ask with `ConfirmAction`, `useConfirm()` or an inline Yes / No (Q58) | A native dialog blocks every script on the page, can't be styled, and some browsers suppress it | rule 11: bare, `window.`, `globalThis.` and `self.` calls; a name the file binds itself is skipped |
| 12 | Dialogs: controlled `open` and `onOpenChange` with the Escape guard; initial focus on `[data-autofocus]`, else the first field, else the footer's first button; `disablePointerDismissal` on a dialog that holds a form (Q58); a `Title` on every dialog; an `aria-label` on every icon-only control | Each was found by hand in three or more apps | review |
| 13 | Prefer Base UI over a hand-built or third-party widget: a menu, dialog, popover, select, switch, checkbox, tabs, toast or slider starts from Base UI (`sonner` moves behind a wrapper with its call shape). Native stays for text, date and time inputs, and for a `<select>` on phones where an app decided so (Q16) | One accessible behaviour per widget, one look per app | review |
| 14 | Every app has a Light / Dark / System choice; a first visit shows light; the choice is kept on the device under the app's own key, `<app>.theme`, never the bare `theme` (one localStorage serves every app on the domain); `dark:` keys off `data-theme` on `<html>` through `@custom-variant`, never `prefers-color-scheme` alone; the `theme-color` meta follows it; the store and boot script come from the `libraries` repository's `theme` library where an app vendors it (Q18) | The owner's call: a switch everywhere, light first. The attribute lets the choice override the system | `check-base-ui` for the key; the rest by review. The apps that bend it record a `conventions.json` exception |
| 15 | A phone navigation panel is a `Drawer`, closed by a swipe, a tap outside, the X or Esc, and it has a `Drawer.Title` (Q40) | A swipe is how a phone closes a side panel; the title names it for a screen reader | review |
| 16 | One of several. A filter that always has one chosen, and a setting kept only on the device (theme, language, a view mode), is a `RadioGroup` (`Tabs` with `activateOnFocus` when it switches panels). A picker that saves to the server on each choice is a `ToggleGroup` with the guard. A filter that can be empty, where a second press clears it, is a `ToggleGroup` without the guard (Q41, Q57) | Arrow keys may try out a filter or a device setting, which cost nothing; they must never write to the server. A radio can't be cleared | review |
| 17 | jsdom tests only for wrappers that hold logic; flows in Playwright. Tests select by role and name, with `data-testid` only where no role fits (Q60, Q62) | A test of a thin wrapper tests Base UI; a role query tests what a user and a screen reader get | review |
| 18 | A focus ring drawn with an outline has no `outline-none` or `outline-hidden` beside it: delete the reset, since a browser draws no outline without `:focus-visible`. Where the reset must stay, the ring's variant also sets the style (`focus-visible:outline-solid`) | In Tailwind 4 both resets set `--tw-outline-style: none`, and `focus-visible:outline-2` draws in that style, so the ring is 2 px wide, coloured and never shown. Lectern lost every ring this way, found by eye; Atrium, 3D-sandbox and Shelfmark had the same pair | `check-base-ui` rule 18: a reset and a focus variant of an outline width with no style of that variant, in one string or across the strings of one `cn()`, `clsx()`, `cva()` or `className={…}`. A width on a pseudo-element and `ring-*` are left alone; [conversion-traps.md](references/conversion-traps.md) has the compiled CSS |

## What review covers

[review.md](references/review.md) is the reviewer's list: what to look for under
each rule the checker can't see.

## The references

Each page has a wrapper ready to copy, compiled against 1.9.0 on every
`npm run check` of the library, and a note on what to adapt. The class names use
the small-tools family's tokens (`surface`, `raised`, `ink`, `line`, `accent`,
`danger`); substitute the app's own.

- [tailwind.md](references/tailwind.md): the one stylesheet in full, the
  layer order, token naming, the attribute-to-variant table, the positioner
  variables, `cn()` with `extendTailwindMerge`, `Button` and the shared
  looks. Read it first: every other page imports from it.
- [theme.md](references/theme.md): rule 14, the Light / Dark / System
  switch, the boot script and the store.
- [dialog.md](references/dialog.md): rule 12 as a wrapper: the Escape
  guard, initial focus, three sizes, full screen below `md`, a form dialog.
- [confirm.md](references/confirm.md): `ConfirmAction` with a pending state,
  `useConfirm()`, and when an inline Yes / No is right.
- [menu.md](references/menu.md): the menu and its items, opening a dialog
  from an item, `modal`, and an item that moves focus.
- [popover.md](references/popover.md): the popover, and an info button that
  works on touch.
- [tooltip.md](references/tooltip.md): `render`, the provider, and what
  replaces a tooltip on touch.
- [select.md](references/select.md): `items`, the label, and native selects
  on phones.
- [combobox.md](references/combobox.md): a filtered long list that stores
  ids, with `Combobox.createItems`.
- [switch-checkbox.md](references/switch-checkbox.md): both, with labels,
  the indeterminate state, and the value the server takes.
- [tabs-toggle-group.md](references/tabs-toggle-group.md): rule 16:
  `RadioGroup`, `Tabs` and the guarded `ToggleGroup`, and which is which.
- [toast.md](references/toast.md): one manager, `notify()`, the host, and
  leaving `sonner`.
- [field.md](references/field.md): `Field`, a text field, validation, and a
  form that shows the server's errors.
- [drawer.md](references/drawer.md): rule 15, the phone navigation drawer.
- [toolbar.md](references/toolbar.md): a toolbar with toggles, a menu and a
  tooltip, and the order of `render`.
- [migrating-from-plain-css.md](references/migrating-from-plain-css.md):
  the method every app's Tailwind brief follows.
- [conversion-traps.md](references/conversion-traps.md): where Tailwind 4
  differs from the CSS being converted, and what the ten moves measured.
- Platform features beyond Base UI (browser support, time zones) are in the web-platform skill.

The package ships its own docs, one Markdown file per component with the
full API tables, at `node_modules/@base-ui/react/docs/react/`. Check a prop
or an attribute there, never from memory.

## In a repo

[in-a-repo.md](references/in-a-repo.md) says what a repo's Tailwind brief and its
Base UI brief each do, what the builds of 2026-11 settled, and how the estate
upgrades Base UI. Where this skill and a repo brief's wording differ, the skill
wins, and the outcome note lists it.

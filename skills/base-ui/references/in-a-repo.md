# Base UI in a repo

A repo meets this skill through two briefs of its own, in the owner's order
(Q20):

- **Before its Tailwind brief**, a repo not yet on Tailwind writes the
  wrappers with plain classes and state through `[data-*]` selectors in its
  one stylesheet: `cn()` and the tokens don't exist yet. Its Tailwind brief
  then converts them.
- **Its Tailwind brief** follows
  [migrating-from-plain-css.md](migrating-from-plain-css.md)
  step by step. A repo already on Tailwind (ro-housing) skips to the token
  and stylesheet checks.
- **Its Base UI brief** moves every Base UI import under `ui/` (rule 3),
  replaces hand-built widgets and native dialogs (rules 11, 13), audits each
  dialog against rule 12, adds the theme switch and the phone drawer (14,
  15), sorts its choice controls (16), and drops `--warn-only` from
  `check:conventions` when `check-base-ui` passes.

What the 2026-11 builds settled (every repo's Base UI and Tailwind briefs):

- **The skill beats a repo brief's wording** where they differ, and the
  outcome note lists it. It happened for the theme picker (a `RadioGroup`
  in six repos where the brief said `ToggleGroup`: ro-housing, sports-app,
  Shelfmark, public-resource-map, SocialEvents, 3D-sandbox), for dark tokens
  (`light-dark()` pairs with `color-scheme` from `data-theme`, where the
  brief said a block under `[data-theme="dark"]`) and for the error toast
  (it stays until dismissed, `timeout: 0`, where a brief said about 5 s).
- **An error toast stays at every call site, not only in the wrapper.**
  Almanac added `type: "error"` and left its six callers on the old default;
  Postern's 17 failure toasts needed `duration: null` one by one. Grep every
  failure toast after changing the default.
- **A `Button` wrapper for a repeated look is in scope** for a Tailwind
  brief (lantern), beside `looks.ts` for the repeated class strings.
- **Before and after screenshots decide parity.** Two throwaway clones,
  `pixelmatch`, a pinned clock, seeded data. It found Satchel's lost bubble
  looks, Lantern's changed grid widths and Almanac's utilities that
  generated no CSS.
  [migrating-from-plain-css.md](migrating-from-plain-css.md) has
  the recipe.

The repo's `.claude/rules/web.md` carries a short copy of the rules that
apply to it, scoped to its web roots, so they load even where this skill
doesn't. The house-style skill describes that file.

## Upgrading Base UI

A new Base UI version is its own brief: read the release notes in
`node_modules/@base-ui/react/docs/react/overview/releases/`, bump every
repo together, and raise `check-base-ui`'s default `--version` in a
house-style minor version. 1.4 to 1.9 had two breaking renames:
`OTPFieldPreview` became `OTPField`, and `sanitizeValue()` became
`normalizeValue()`.

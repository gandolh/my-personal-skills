---
title: Revisit ui-sdk for the web apps once it settles
created: 2026-11-30
status: open
blocked-by: ui-sdk ships 1.0, or its work lands in Base UI
---

# Revisit ui-sdk for the web apps once it settles

On 2026-11-30 Vercel's ui-sdk was a beta (`0.1.0-beta.20`) that shipped almost daily. A full adoption across the estate
came to about 80 to 95 briefs, for gains that don't need it yet. The research and its numbers are on
[ui-sdk-2026-11-30.md](../../wiki/ui-sdk-2026-11-30.md).

When the condition holds, or the owner names another trigger from that page, write one spike brief: move one small app
(Wicket's web app or Gatehouse) in a throwaway clone, with the agent bridge, `OverlayHost` and `checkPattern`. Measure
the effort, the bundle and the parity, then decide on the estate.

## A trial since 2026-12-12

The owner started a trial before the condition held: Lectern (brief 27), Oriel (task 24) and Orangery (brief 01,
which now starts the web on ui-sdk) use `0.1.0-beta.25`, with the agent bridge in all three on the owner's call. Each
app records the same measurements on its own `corpus/wiki/ui-sdk-trial.md`. Measured first: about twice Base UI's
gzipped JS for the same parts, beyond React (Lectern's six: 71 KB against 34; Oriel's three: 28 against 14), with
about 21 KB more for the agent bridge; the parts typecheck
and pass knip and dependency-cruiser, `check-base-ui` can't see ui-sdk imports (each app adds a
`no-restricted-imports` block), and a bare `<meta property="csp-nonce">` keeps Lectern's strict CSP unchanged. When
the three are built, the verdicts go to the owner; this todo stays blocked until the estate is decided.


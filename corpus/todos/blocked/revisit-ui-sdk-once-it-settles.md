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

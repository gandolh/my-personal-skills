---
title: The hallmark and impeccable descriptions wait for the owner's yes
created: 2026-12-22
status: done
tags: [skills, vendoring, design]
---

# The hallmark and impeccable descriptions wait for the owner's yes

**Done 2026-12-22, v0.100.1:** the owner said yes to both, and both are in as written below.

Briefs 103 and 104 settled two edits to vendored skills and left them to the owner, because a vendored file changes only
with its edited line in `ATTRIBUTION.md`. Both texts are ready. On a yes, for either or both: replace the `description`
line, add the `ATTRIBUTION.md` paragraph under that skill's note, and bump the version in the five places.

**`skills/hallmark/SKILL.md`**, from 252 to 366 characters (the neighbour clause, brief 103):

```yaml
description: "Design skill for websites and new pages that look designed, not generated. Use when the user asks to build or design something new, or names Hallmark. Never use it on an existing design unless the user names Hallmark, as in `/hallmark redesign <path>`. Not for improving an existing UI broadly (use impeccable) or a judged redesign competition (use design-pipeline)."
```

> - **One edited line:** `description` in `SKILL.md` ends with a sentence that is ours. It names `impeccable` and
>   `design-pipeline`, which can fire on the same request.

And "copied verbatim" in the same note becomes "copied verbatim but for one line".

**`skills/impeccable/SKILL.md`**, from 895 to 726 characters (the same clause and brief 104's trim):

```yaml
description: Use when the user wants to design, redesign, shape, critique, audit, polish, clarify, distill, harden, optimize, adapt, animate, colorize, extract, or otherwise improve a frontend interface, such as a landing page, dashboard, app shell, form, settings page or empty state. Handles UX review, hierarchy, accessibility, performance, responsive behavior, theming, typography, layout, color, motion, UX copy, error states, i18n, and design systems or tokens. Also use for a design that should become bolder, quieter or more delightful, or live browser iteration on UI elements. Not for backend-only or non-UI tasks, a new build or a redesign behind the Floor (use hallmark), or a judged redesign competition (use design-pipeline).
```

> One edited line: `description` in `SKILL.md` is shorter than upstream's (every session pays for it) and names
> `hallmark` and `design-pipeline`, which can fire on the same request.

---
title: The date check counts in UTC
created: 2026-12-31
status: open
tags: [checks]
---

# The date check counts in UTC

`checkCorpus` in `scripts/check-repo.mjs` takes today from `new Date().toISOString()`, which is the UTC day. Between
midnight and 02:00 in Romania (03:00 in summer), a wiki page with today's date fails with "is after today". It happened on
2026-12-31 at 01:47.

Take the day where the computer is, for instance `new Date().toLocaleDateString("sv")`, and test it with a fixed `TZ`.
Look for the same line in the other scripts first.

---
title: What the sweep page left
created: 2026-12-24
status: promoted
---

Promoted on 2026-12-24 to [task 149](../briefs/done/149-the-order-of-waiters-behind-a-slot-has-a-test.md) and [task
150](../briefs/todo/150-housekeeping-improve-says-what-it-writes-and-what-a-sweep-runs-on.md).

Left by task 116 (a sweep over several repos has its page and three scripts). None of it blocks the
release.

1. **No paid eval ran.** Task 116 decides that none runs, because `improve`'s description is
   unchanged. The release is a minor one (0.105.0), and `evals/README.md` asks for the paid run
   before a minor version that touches a front-door skill's description or rules. The new section
   "Several repos" is a rule in the plain sense. The owner says whether the triggering run for
   `improve` is wanted after the fact.
2. **`skills/improve/SKILL.md:12-13` says the skill writes only briefs under
   `corpus/briefs/todo/`.** A sweep also files drawn briefs under `blocked/` and appends a log
   entry. One sentence there.
3. **"Model routing" in `SKILL.md` names finders per lens only.** `references/sweep.md` names no
   model for a sweep's agents. Decide whether the page says one, or the machine's notes do.
4. **The order of waiters behind one slot has no test** (`scripts/slot.sh`, the turn lock). A test
   can't know that a later caller reached the lock without a clock. A lock file the test can watch
   would do.
5. **`file-drafts.mjs` passes a relative path with a folder called `home`.** It refuses a home
   folder's path in its absolute forms, the tilde form and the variable. Enough for the paths a
   draft holds by accident; say so in its header comment or tighten it.
6. **Left out of the page on purpose:** the checks the scratch filing script had for cited paths
   that don't exist and for references across repos, because they needed a list of repos. If a sweep
   misses them, they come back as an option that takes the list from a file.

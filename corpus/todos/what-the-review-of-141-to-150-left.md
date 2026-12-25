---
title: What the review of 141 to 150 left
created: 2026-12-25
status: open
tags: [skills, tests, evals]
---

# What the review of 141 to 150 left

An independent read of the six commits found nothing that stops them, and these smaller points. None was run.

- **`skills/improve/SKILL.md:13-15`** lets any request that says "briefs only" skip the pick. Step 5 makes the pick mandatory for
  one repo, and its exception stands only under "Several repos". The sentence at the top should say "for several repos".
- **`skills/improve/scripts/file-drafts.mjs:6-8`** says an absolute home path is refused. By the pattern, one with something in
  front of it (`file://`, a mounted drive, a flag without a space) passes. Mend the pattern with a test, or the sentence.
- **`hooks/hooks.test.mjs`, the count of reads:** if `valueOf` copied the line once and walked the copy, the test would count two
  reads with no cap at all. And no test holds the time of a whole answer of the guard any more; only the hook's own 10 seconds do.
- **`mods/session-panel/hooks/common/masking.test.ts`, the ratio:** a bound raised a lot (64 to 20,000 characters) stays under it.
  On a machine with many more busy programs than processors, good code could come out above 8.
- **`evals/build-cases.mjs`, `corpus/routing.md` of the scaffold** says "capture -> corpus-flow", which answers
  `orchestrate-implicit` for an agent that reads it first. In the runs of 2026-12-25 none did.

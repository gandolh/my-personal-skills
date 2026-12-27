---
title: What the review of 141 to 150 left
created: 2026-12-25
status: promoted
tags: [skills, tests, evals]
---

# What the review of 141 to 150 left

Promoted on 2026-12-27 to [task 154](../briefs/done/154-the-guards-test-counts-the-work-of-a-whole-answer.md), [task
155](../briefs/done/155-a-raised-bound-in-the-masking-fails-the-lint.md) and [task
156](../briefs/todo/156-the-filing-script-tells-a-home-path-from-a-folder-called-home.md). Two more of its points ride in
[task 152](../briefs/todo/152-skip-the-plan-means-no-route-plan.md) (the scaffold's "capture" line) and [task
153](../briefs/todo/153-the-panes-hook-that-never-runs-goes.md) (`lastTogether`).

An independent read of the six commits found nothing that stops them, and these smaller points. None was run.

- **`hooks/hooks.test.mjs`, the count of reads:** if `valueOf` copied the line once and walked the copy, the test would count two
  reads with no cap at all. And no test holds the time of a whole answer of the guard any more; only the hook's own 10 seconds do.
- **`mods/session-panel/hooks/common/masking.test.ts`, the ratio:** a bound raised a lot (64 to 20,000 characters) stays under it.
  On a machine with many more busy programs than processors, good code could come out above 8.
- **`evals/build-cases.mjs`, `corpus/routing.md` of the scaffold** says "capture -> corpus-flow", which answers
  `orchestrate-implicit` for an agent that reads it first. In the runs of 2026-12-25 none did.

From the read of 144 to 147, the same day:

- **`skills/improve/scripts/file-drafts.mjs:19`, home paths:** a folder with one letter in front of `home` (`/a/home/x`) and a source
  file on a mounted drive (`/mnt/app/src/home/Feed.tsx`) are refused, and then nothing of the file is filed until the line is
  reworded. A few real ones pass: `sftp://` and `vscode-remote://` addresses, `/var/home/`, `/media/`, a long flag with no space, and
  Windows paths with doubled backslashes. The header says "on a mounted drive", which is wider than the pattern.
- **`mods/session-panel/hooks/ui/components.tsx:129`:** a `lastTogether` above the number of options would box the wrong buttons.
  Nobody calls it so. `Math.max(0, ...)` closes it with the next change of that file.

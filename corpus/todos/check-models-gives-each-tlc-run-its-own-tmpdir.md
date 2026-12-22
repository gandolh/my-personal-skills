---
title: check-models gives each TLC run its own tmpdir
created: 2026-12-22
status: done
tags: [house-style, check-models]
---

# check-models gives each TLC run its own tmpdir

Done 2026-12-22 by brief 107, in house-style 1.11.2.

`house-style/bin/check-models.mjs` starts TLC with the system's temporary folder as `java.io.tmpdir`. Two runs at once
write the same file there, and one dies with a `NullPointerException` that the checker reports as "did not finish".

Give each run a `-Djava.io.tmpdir=<folder of its own>`, in the scratch folder the checker already makes. Every repo that
vendors the script has to sync after the change, so it goes with a release that already asks for a sync.

Until then, `JAVA_TOOL_OPTIONS=-Djava.io.tmpdir=<folder>` in front of a run does the same.

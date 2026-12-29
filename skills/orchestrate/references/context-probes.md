# The conditional probes of Step 2

What `orchestrate` adds to its context fan-out for each kind of input. `corpus/routing.md`
names the tracker and the host. Send these in the same message as the probes that always run.

| If input is | Add to the fan-out |
|---|---|
| A ticket ID | Fetch it via routing.md's tracker tool (description, status, AC). |
| An MR / PR | View it via routing.md's host CLI for description + changed files + state; get the diff. |
| Free-form intent | One `Explore` agent (medium breadth) with the topic terms + any path hint. |
| Verb-only ("open a PR") | `git log <base>..HEAD --oneline`, `git diff <base>...HEAD --stat`. |

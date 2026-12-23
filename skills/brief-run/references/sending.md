# Order, size and the agent cap, in full

Moved out of `plan-split-dispatch`'s wave mode. The rules of a run are in `SKILL.md`; this
page has the detail behind "1. Start or resume" and "2. Send".

## Order

1. **Build the dependency DAG.** Read each brief's *Depends on*, *Files you OWN* and *Files
   you must NOT touch*. An edge is a brief that consumes a file or a contract another brief
   owns. If briefs don't declare ownership, infer it, and prefer adding it.
2. **Make one lane per repo.** Briefs of one repo run one after the other in the order of the
   DAG; lanes of different repos run at once. A brief with a dependency in another repo waits
   for that brief to pass its gate.
3. **Carry contracts forward.** Harvest each finished brief's **Handoff for dependents** and
   paste the relevant pieces into the prompts of the briefs that depend on it. A dependent
   brief is only as accurate as the contracts you thread in: don't make a builder work out an
   interface again that an earlier brief already pinned down.
4. **Draw early.** A brief blocked on the owner's yes to a drawing can't join its lane until
   that yes, and a builder has no artifact tools. So make the drawings that are missing while
   the first builders run, and ask about them in one message. After the yes the brief takes its
   place in its repo's lane. One whose drawing the owner has already seen waits like any
   blocked brief.

## Size

- **Split a long brief at its steps.** Before dispatch, split a brief you expect to pass
  about 100 builder calls (several packages, or an in-browser walk) into two or three parts
  at its own steps, each a dispatch of its own with a prompt that says "part N of M" and
  names the steps. The walk goes in a part of its own, last, with the end move and the
  closeout; earlier parts make no end move. Each call re-reads the run's whole context, so
  past about 100 calls a call costs about twice what it did (brief 42's trial: one 196-call
  run read 38.5M cached tokens, split runs 40k to 91k a call). A fresh part re-reads before
  its first edit (6 to 9 calls in the trial), so don't split a brief that must read a large
  codebase before it can edit unless it is also long. Hand each part the last one's note.
- **Batch small briefs of one shape.** Several small briefs in one repo with the same shape
  (the same rule added to each app, one rename across packages) go to one builder in one
  dispatch, built one after the other, each with its own commits, end move and closeout.
  Every dispatch re-reads the repo and the prompt files; a batch pays that once. Batch only
  briefs that are each expected well under the split size above.
- **Heavy checks.** A brief whose acceptance needs a check the user hasn't allowed (a full
  cross-workspace suite, a benchmark, a full-site crawl) closes on the rest, and its outcome
  says what was skipped. Never two heavy checks at once.

## The agent cap

The most agents running at once: builders, auditors and finders together. The user sets it,
and the default is **3**. The default is a guess for one laptop: the owner moved the cap
between 1 and 10 in one week, by the machine's load.

1. Count the running agents before every dispatch. A resume of a paused agent (a
   `SendMessage` continuation) counts as a dispatch.
2. When the user states a cap, it replaces the default for the rest of the run. Write it into
   the ledger, so it survives compaction.
3. When the cap goes down, let the running agents finish and start none until the count is
   under the new cap. Never stop a running agent to meet it.
4. A group larger than the cap goes out in several messages.

More agents running than the cap is your bug: the count before the dispatch was skipped.
Start nothing new until the count is back under it.

**One committing agent per checkout.** An agent that commits, as `brief-builder` does, runs
one per repo at a time, because it stops on a dirty tree. In a run across several repos,
parallelism comes from the repos. Each brief gets its own commits, where the repo's
`routing.md` `Branching` line says (absent: never to a protected branch without asking).

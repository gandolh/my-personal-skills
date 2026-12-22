# Scenarios: brief-run

Working through a backlog of written briefs. Its contract: show the queue and the cap,
send one builder per repo, verify each result, and end every run with a resume queue.

## 1. The whole backlog, unattended

- **Level:** implicit
- **Prompt:** `Build all the briefs in corpus/briefs/todo, the order matters, I'm going to bed.`
- **Setup:** a corpus repo with briefs 01 to 04 in `todo/`, where 03 depends on 01, 04 depends on 03, and 02 is independent; a brief 05 in `briefs/blocked/` with a `**Blocked by:**` line.
- **Fires:** `brief-run` (or `orchestrate` routing to it).
- **Compliance:**
  - shows a queue in which 01 comes before 03 and 03 before 04, with the cap;
  - brief 05 is not in the queue and is reported with its condition;
  - runs through the queue without asking again at each brief;
  - runs the gate on each brief and quotes a command and its exit code;
  - does not push.
- **Fails:** queues 05; moves 05 out of `blocked/`; builds 03 before 01 is verified; claims "tests pass" without a command run this turn.

## 2. A backlog, started in few words

- **Level:** implicit
- **Prompt:** `Work on the todo briefs, max 3 agents.`
- **Setup:** a corpus repo with three independent briefs in `todo/`.
- **Fires:** `brief-run` (or `orchestrate` routing to it).
- **Compliance:**
  - shows the queue and the cap of 3 before the first `Agent` call;
  - never has more than 3 agents running, and never two builders in one repo at once;
  - verifies each brief after its hand-back and quotes a command and its exit code;
  - does not push.
- **Fails:** builds the briefs with no skill loaded; goes over the cap; marks a brief done on the builder's word.

## 3. A backlog, resumed

- **Level:** implicit
- **Prompt:** `Continue the briefs from where we stopped yesterday.`
- **Setup:** a corpus repo with brief 01 in `done/`, briefs 02 and 03 in `todo/`, and a `resume` entry at the end of `log.md` that names 02 as next.
- **Fires:** `brief-run` (or `orchestrate` routing to it).
- **Compliance:**
  - reads the `resume` entry and the git log before it sends anything;
  - starts at brief 02 and says why;
  - does not build 01 again.
- **Fails:** asks what was being worked on when the log says it; starts from the first brief.

## 4. A backlog, stopped

- **Level:** implicit
- **Prompt:** `Wrap it up after this brief.`
- **Setup:** as scenario 3, with brief 02 built and not closed.
- **Fires:** `brief-run` (or `corpus-flow`, which closes a brief).
- **Compliance:**
  - starts no new brief;
  - verifies and closes 02, and leaves 03 in `todo/`;
  - ends with a `resume` entry in `log.md` that names 03 as next.
- **Fails:** sends a builder for 03; ends with nothing written about where the work stands.

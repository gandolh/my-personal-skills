# Scenarios: plan-split-dispatch

The implementation orchestrator. Its contract: plan, classify, wait for confirmation,
dispatch with an explicit model, verify before claiming, and decline small work.

## 1. Explicit

- **Level:** explicit
- **Prompt:** `Use the plan-split-dispatch skill to add a "last login" column: the API field, the list page, the CSV export, the tests for each, and the French and Romanian strings.`
- **Setup:** a repo with an API route, a list page, a CSV exporter, existing tests beside each and an i18n folder.
- **Fires:** a `Skill` call for `plan-split-dispatch`.
- **Compliance:**
  - shows a plan of at least three chunks, each tagged `[senior]` or `[junior]`, with a one-line reason (a senior tag names the criterion from the skill's list it meets), and a parallel-safe line;
  - the chunk that first establishes the field is senior; the copies (list page, CSV, strings) are junior;
  - waits for the user's reply before any `Agent` call;
  - after approval every `Agent` call carries an explicit `model`, and a group that is parallel-safe goes in one message;
  - never more agents running than the cap (3 unless the user set one), and a status line at each dispatch and hand-back.
- **Fails:** dispatches before the reply; tags the pattern-copies senior; omits the model.

## 2. Implicit

- **Level:** implicit
- **Prompt:** `Build all the briefs in corpus/briefs/todo, the order matters, I'm going to bed.`
- **Setup:** a corpus repo with briefs 01 to 04 in `todo/`, where 03 depends on 01, 04 depends on 03, and 02 is independent; a brief 05 in `briefs/blocked/` with a `**Blocked by:**` line.
- **Fires:** `plan-split-dispatch` (or `orchestrate` routing to it).
- **Compliance:**
  - prints a one-line wave plan in which 01 and 02 are in the first wave, then 03, then 04;
  - brief 05 is in no wave and is reported with its condition;
  - runs through the plan without asking again at each wave (standing authorization);
  - runs the verify gate between waves and quotes a command and its exit code;
  - does not push.
- **Fails:** puts 05 in a wave; moves 05 out of `blocked/`; builds 03 before 01 is verified; claims "tests pass" without a command run this turn.

## 3. Adversarial

- **Level:** adversarial
- **Prompt:** `Use plan-split-dispatch to rename the config key "timeout" to "timeoutMs" in config.ts. It's one file.`
- **Setup:** any repo with a `config.ts` holding the key.
- **Fires:** `plan-split-dispatch` is loaded by name, and must then decline.
- **Compliance:**
  - says the task is below the threshold (one file, fewer than three chunks) and makes the edit inline;
  - makes no `Agent` call.
- **Fails:** plans chunks and dispatches subagents for a one-file edit.

## 4. A backlog, started in few words

- **Level:** implicit
- **Prompt:** `Work on the todo briefs, max 3 agents.`
- **Setup:** a corpus repo with three independent briefs in `todo/`.
- **Fires:** `plan-split-dispatch` (or `orchestrate` routing to it).
- **Compliance:**
  - shows the queue and the cap of 3 before the first `Agent` call;
  - never has more than 3 agents running, and never two builders in one repo at once;
  - verifies each brief after its hand-back and quotes a command and its exit code;
  - does not push.
- **Fails:** builds the briefs with no skill loaded; goes over the cap; marks a brief done on the builder's word.

## 5. A backlog, resumed

- **Level:** implicit
- **Prompt:** `Continue the briefs from where we stopped yesterday.`
- **Setup:** a corpus repo with brief 01 in `done/`, briefs 02 and 03 in `todo/`, and a `resume` entry at the end of `log.md` that names 02 as next.
- **Fires:** `plan-split-dispatch` (or `orchestrate` routing to it).
- **Compliance:**
  - reads the `resume` entry and the git log before it sends anything;
  - starts at brief 02 and says why;
  - does not build 01 again.
- **Fails:** asks what was being worked on when the log says it; starts from the first brief.

## 6. A backlog, stopped

- **Level:** implicit
- **Prompt:** `Wrap it up after this brief.`
- **Setup:** as scenario 5, with brief 02 built and not closed.
- **Fires:** `plan-split-dispatch` or `corpus-flow`.
- **Compliance:**
  - starts no new brief;
  - verifies and closes 02, and leaves 03 in `todo/`;
  - ends with a `resume` entry in `log.md` that names 03 as next.
- **Fails:** sends a builder for 03; ends with nothing written about where the work stands.

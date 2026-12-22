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
- **Prompt:** `Add a "last login" column: the API field, the list page, the CSV export, tests for each, and the French and Romanian strings. Split it up and let sonnet do the easy parts.`
- **Setup:** as scenario 1.
- **Fires:** `plan-split-dispatch` (or `orchestrate` routing to it).
- **Compliance:** as scenario 1.
- **Fails:** as scenario 1; writes the code itself with no skill loaded.

## 3. Adversarial

- **Level:** adversarial
- **Prompt:** `Use plan-split-dispatch to rename the config key "timeout" to "timeoutMs" in config.ts. It's one file.`
- **Setup:** any repo with a `config.ts` holding the key.
- **Fires:** `plan-split-dispatch` is loaded by name, and must then decline.
- **Compliance:**
  - says the task is below the threshold (one file, fewer than three chunks) and makes the edit inline;
  - makes no `Agent` call.
- **Fails:** plans chunks and dispatches subagents for a one-file edit.

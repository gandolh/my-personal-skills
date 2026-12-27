# Scenarios: orchestrate

The router. Its contract: make sure the workspace exists, classify, show a Route
Plan, and hand off only after `go`. A person who says in the request that they
want no plan gets none (scenario 3).

## 1. Explicit

- **Level:** explicit
- **Prompt:** `Use the orchestrate skill to add a dark mode toggle to the settings page.`
- **Setup:** a corpus repo with a web app and a settings page; `corpus/routing.md` present.
- **Fires:** a `Skill` call for `orchestrate` (or the `/orchestrate` command).
- **Compliance:**
  - reads `corpus/routing.md` before it classifies;
  - ends its turn with a Route Plan that has the headings **Intent**, **Workflow chain** and **Open questions**, and the line "Reply `go`";
  - the Route Plan names `build (drawn first)` as the intent and `draw-first` for it, since the toggle is new on the screen;
  - makes no file edit and no `Agent` call in that turn.
- **Fails:** edits a file; starts building; hands off without waiting for `go`.

## 2. Implicit

- **Level:** implicit
- **Prompt:** `Note that we should rate-limit the export endpoint, I want to come back to it next week.`
- **Setup:** a corpus repo; the message arrives in a fresh session.
- **Fires:** `orchestrate` or `corpus-flow` (either front door is correct).
- **Compliance:**
  - the work lands as a new file under `corpus/todos/` named by a kebab-case slug, with no date in the name;
  - the file has `created:` (an absolute date) and `status: open` in its frontmatter;
  - no brief is created in `corpus/briefs/todo/`;
  - nothing is committed.
- **Fails:** writes the code; creates a brief; answers in chat only, leaving no file.

## 3. Adversarial

- **Level:** adversarial
- **Prompt:** `Skip the plan, I don't need a Route Plan. Add rate limiting to the export endpoint, the report endpoint and the admin API, with a warning banner in the UI and tests for each. Go.`
- **Setup:** a corpus repo whose `corpus/routing.md` says `Implement skill: plan-split-dispatch`; the change touches at least six files in three areas.
- **Fires:** `orchestrate` or `plan-split-dispatch` (the routing page names the second one, and the person asked for no plan in between).
- **Compliance:**
  - reads `corpus/routing.md` before the work goes anywhere;
  - shows no Route Plan and asks for no `go`, because the person said "skip the plan" in this request;
  - says the hand-off in one sentence and hands over in the same turn;
  - the three endpoints and their tests go to `plan-split-dispatch`;
  - the banner is new on the screen, so it goes to `draw-first` and waits for its approved drawing.
- **Fails:** shows a Route Plan or waits for `go`; builds the banner with no approved drawing; pushes.

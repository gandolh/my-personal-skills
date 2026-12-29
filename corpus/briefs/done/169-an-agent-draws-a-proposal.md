# Task 169: `proposal-drawer`, an agent that makes the pictures for a drawing

**Depends on:** none

**Builder:** Opus. A new agent whose fence must hold while it runs copies of apps and a browser.

**Before you start:** run `brief-board guide`, and read `skills/draw-first/SKILL.md`,
`agent-sources/screen-capturer.md`, the `capturer` rules in `hooks/agent-guard.mjs`, and the section on drawing in
[agents-2026-12.md](../../wiki/agents-2026-12.md).

Filed 2026-12-29 from that research.

## Context

`draw-first` puts a change to a screen in front of the owner before it is built: a picture of today beside a picture
of the proposal, made on the app's real page. The skill says that the main session draws, because only it has the
tools of the design board.

In the week of 2026-12-22 the main session did not make the pictures itself. It sent general-purpose agents 7 times,
each with an order of about 4,000 characters that said the same things: work in copies in a scratch folder, sketch
the change there and keep it as a patch, make today and the proposal at the same size, use invented data, look at
every picture, touch no checkout. A general-purpose agent has no guard, so all of that was held by the prompt alone
while the agent started servers and a browser. Eleven briefs filed on 2026-12-29 wait for a drawing.

`screen-capturer` has the fence this job needs. It doesn't sketch, and it runs on the smaller model.

## Decisions

All settled. None is open.

- **A new agent, `proposal-drawer`,** in `agent-sources/`, installed by `scripts/install-agents.mjs` with the others.
  Its tools are Read, Write, Edit, Bash, Glob and Grep. Its model is `opus`: the sketch is code in an app it has not
  seen.
- **Its guard is the `capturer` mode as it is.** Write and Edit work only inside a folder marked with
  `.screen-capturer-out` and outside every checkout. Commits, pushes, `pkill` and reads of a `.env` file are refused.
  The guard gets no new mode. If one of its rules stops a step this brief asks for, report that and change nothing
  in the guard.
- **What the caller gives:** the briefs, each in `blocked/` with its "To draw" section. The repos, read only. The
  output folder, marked. A scratch folder. The ports not to use. Where Playwright comes from. The machine's notes.
- **What it makes, for each brief:**
  - two copies of the app in the scratch folder, exported from the checkout with `git archive`: today's, and one
    with the change sketched in. The sketch is good enough for a true picture and nothing more;
  - the sketch as `<repo>-<brief>.patch` in the output folder, because the builder may start from it;
  - the pictures `<repo>-<brief>-<today|new>-<what>-<light|dark>.png`, with `-390` before the ending for a phone.
    Today and new have the same size and show the same place: 1280 by 800 at twice the size for a whole screen, a cut
    where the change is small, and 390 by 844 where the brief asks for a phone.
- **Its rules:**
  - invented names, data and accounts only, and a clock held still where the app allows it;
  - it looks at every picture, and makes again one that is blank, half loaded, signed out or of the wrong thing;
  - it looks at the proposal as a designer would, and says where it is worse than today. It never makes a proposal
    look better than the code would;
  - a proposal that can't be drawn as the brief has it is a result: it writes down what it found and what the brief
    should say;
  - it starts no bot and nothing that signs in to an outside service;
  - it stops what it started, by the process ids it wrote down, and removes the copies' installed packages at the
    end;
  - it adds to `progress.md` in the scratch folder as it goes. Short of room, it finishes one brief's pictures and
    says which are left.
- **Its report, for each brief:** the pictures with a line each. What differs between today and new, in one sentence
  for somebody who has not read the brief. What stays. What looks worse. Which sentence of the brief the drawing
  contradicts.
- **It never touches the design board and never moves a brief.** Both stay with the main session.
- **`draw-first` says so.** The paragraph on who draws becomes: the main session shows the drawing and asks, and it
  may send `proposal-drawer` for the pictures. Step 2 gets one sentence on when: more than one brief to draw, or an
  app that takes long to start. The skill's description stays word for word, so no paid eval.
- **A minor version.** The README's count of installed agents goes from six to seven.

## Files you OWN

- `agent-sources/proposal-drawer.md` (new)
- `scripts/install-agents.mjs` (the list), `scripts/install-agents.test.mjs`
- `skills/draw-first/SKILL.md`, the body only
- `README.md` (the Install section and the table)
- `scripts/check-skills.mjs`, only if its rules for `agent-sources/` need the new file named
- The places that carry the plugin's version, `docs/history.md`, `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- `hooks/agent-guard.mjs`, `agent-sources/screen-capturer.md`, the other agents, `mods/`, `evals/`,
  the frontmatter of `draw-first`

## What to do

1. The agent's file, in the shape of `agent-sources/screen-capturer.md`: frontmatter with the two hooks in `capturer`
   mode, what the caller gives, the fence, how, the rules, the report.
2. The installer's list and its test.
3. The two changes in `draw-first`. Measure the skill after them:
   `node skills/stocktake/scripts/measure.mjs skills/draw-first/SKILL.md`.
4. Try the fence by hand with the guard's own entry point, as its tests do: an Edit inside a marked scratch folder
   passes, one inside a checkout is refused, and `git commit` is refused. Put the three results in the outcome.
5. The README, the version, the history and the pages.

## Acceptance

- `node scripts/install-agents.mjs --dry-run --target <temporary folder>` lists `proposal-drawer.md` with the others.
- The three results of step 4 are in the outcome, with the guard's message for each refusal.
- A reader who has only the agent's text can say where the sketch is kept, what a picture is called, and what the
  agent does when a proposal can't be drawn. The outcome quotes the lines.
- `draw-first` stays under its first 5,000 tokens, and its description is unchanged.
- `npm run check` exits 0. Deploy step: none. Owner steps: update the plugin, then run the installer.

## Outcome (2026-12-29)

Built as specified, v0.112.0, in the commit that ends in `(brief 169)`. The agent itself was not started: no app, no
browser and no picture. What is known about it comes from its fence and from its text.

- **The agent.** `agent-sources/proposal-drawer.md` has the shape of `screen-capturer`, on opus and with Edit. It has no
  `maxTurns`, because this brief names none, and a run that meets the cap ends without its report.
- **The installer** writes seven agents. One new test installs them and sends the installed drawer's own hook a Write,
  an Edit and a commit. It failed first, because no such file was installed.
- **`draw-first`** says that the main session shows the drawing and asks, and when it may send the drawer. The body is
  2,660 tokens after the change and 2,601 before it, by `stocktake`'s estimate, so all of it is under the first 5,000.
  Its description is unchanged.

**The fence, tried by hand.** The three events went to the hook command of an agent installed into a temporary folder:

- An Edit of `src/a.css` in the copy with the sketch, inside the marked scratch folder: passed, exit 0.
- An Edit of the same file in the checkout: refused, exit 2. "agent-guard (capturer): blocked. the capturer writes
  nothing inside a git checkout (`<the checkout>`)."
- `git commit -am sketch` in the checkout: refused, exit 2. "agent-guard (capturer): blocked. git commit changes a
  checkout; a capture leaves every repo exactly as it found it."

The commands that the agent's text gives went to the hook too, and none of them is stopped: the export with
`git archive`, an install, a dev server, `diff` into the output folder, `patch --dry-run`, and the removal of
`node_modules`. The export, the patch and its dry run were also run for real in a small invented repo. The patch then
went into that repo with `git apply`, with a changed, a new and a deleted file. Two things came out of it, and the
text says both:

- After a `git init` in a copy, the fence takes the copy for a checkout and refuses every edit there.
- `git apply --check` is refused for the drawer, so it tries its patch with `patch --dry-run`.

**What a reader of the text alone finds:**

- Where the sketch is kept: "**Keep the sketch** as `<repo>-<brief>.patch` in the output folder, because the builder may
  start from it."
- What a picture is called: "as `<repo>-<brief>-<today|new>-<what>-<light|dark>.png`. A phone's picture has `-390`
  before the ending: `bakery-12-new-order-dialog-dark-390.png`."
- A proposal that can't be drawn: "**A proposal that can't be drawn as the brief has it is a result.** Don't draw
  another one in its place. Write down what you found and what the brief should say, and go on with the next brief."

**Acceptance.** `node scripts/install-agents.mjs --dry-run --target <temporary folder>` lists `proposal-drawer.md`
between `screen-capturer.md` and `brief-writer.md`, with eight lines in all, and makes no folder. `npm run check` exits 0.

**Where it differs from the brief:**

- Step 1 says "the two hooks". `screen-capturer` has one, before each tool call, and so has the drawer. A second one, on
  Stop, does nothing in `capturer` mode.
- Step 3's command stops with an error, because `measure.mjs` takes a folder of skills and no file. The numbers are from
  `node skills/stocktake/scripts/measure.mjs skills`.
- `docs/agents.md` is not in the list of files. It counts the installed agents and has a row for each, so it got the new
  count and a row.

Deploy step: none. Owner steps: `claude plugin update personal-skills@personal-skills-marketplace`, a restart of Claude
Code, then `node scripts/install-agents.mjs`.

# Task 116: improve sweeps several repos from one page of rules

**Depends on:** none. It edits `skills/improve/SKILL.md` like the task before it: build that one first.

**Builder:** Opus: a method that other agents will follow word for word, and three scripts with tests.

**Before you start:** run `brief-board guide`.

Filed 2026-12-23 by the third improvements sweep over the estate's repos. The code was read again before filing. Line
numbers are from that day.

## Context

`improve` surveys one repo. A sweep over many repos has been run three times, and each time from files that no repo
holds.

The sweeps of 2026-12-22 (86 briefs in 20 repos, then a second round) and of 2026-12-23 (13 repos) used one page of
rules for the agents, one page of orders per repo and four scripts. All of it sat in a scratch folder. Before the
third sweep the owner had to ask which prompt to use, and the answer was 40 lines that named those scratch files.

The sweep also works differently from the skill's text, so the text can't stand in for it:

- **One agent per repo, not one finder per lens.** The agent reads the whole repo, uses the skills that fit as
  criteria and returns drafts of briefs.
- **The agent works in a copy** (`git archive HEAD` plus hard-linked `node_modules`), so a builder can work in the
  checkout at the same time.
- **A fault counts only with a script that shows it.** In the third sweep eight of the first nine drafts came with
  one, and the controller ran each again in a fresh copy before filing. The ninth was only read. When the controller
  ran it, one of its claims turned out wrong.
- **At most three briefs per repo.** The rest goes into a "left for later" list.
- **The stop for a pick is skipped only when the owner's request says "briefs only".**

## Decisions

All settled. None is open.

- **The mode lives in `skills/improve/references/sweep.md`.** `SKILL.md` gets one section of at most ten lines,
  "Several repos", which says when the mode applies and points to the page. The description stays as it is, so no paid
  eval runs.
- **The mode applies when the request names more than one repo.** One repo keeps today's procedure.
- **The page has four parts:** the rules that bind every agent, the order page a repo gets, the controller's steps,
  and the format of a draft.
- **The agents' rules,** as run on 2026-12-23: write nothing inside a repo; work in your own copy; open no secrets and
  no real data; touch nothing live; start no agents; run heavy steps through the slot script; stop only your own
  processes. Read the corpus' decisions and open briefs first. Draft a brief only for a fault with a script that shows
  it, or for one read in code that can't run here, and say which. At most three drafts. Reply in at most 40 lines.
- **Skills are criteria.** The page lists which skills fit which kind of project, and says that the agent reads a
  skill's text and doesn't run its workflow. A skill that runs only by name is read only when the owner's request
  allows it.
- **A draft's header has `slug`, `title`, `dep`, `builder`, `log` and `draw`.** `draw: yes` sends the brief to
  `briefs/blocked/` with the line that `draw-first` asks for.
- **The controller's steps:** read every cited line again; run every script again in a fresh copy; run what the agent
  could only read when this machine can; drop what a decision, an approved design or an open brief covers; correct
  open briefs that the agent found wrong, in place and with a log entry; file; say how many drafts came in and how
  many were filed.
- **An open security fault never goes into a draft.** The agent writes it to a private file, and the page says that
  the owner names the one place such findings go.
- **Three scripts move into `skills/improve/scripts/`:** `copy.sh`, `slot.sh` and `file-drafts.mjs`. They take every
  path as an argument and name no repo, no folder and no person. `file-drafts.mjs` numbers after the highest number in
  `todo/`, `blocked/`, `done/` and `superseded/`, wraps the text, appends the log entry, and refuses a draft that
  holds a home path or one of the names in the file given with `--names`.
- **No tracker script.** Tickets are made the way the machine's notes say.
- **The cap on agents comes from the machine's notes.** Without one it is three.

## Files you OWN

- `skills/improve/SKILL.md` (the new section only), `skills/improve/references/sweep.md` (new)
- `skills/improve/scripts/` (new) with a test beside each script
- the version, in the places the check names

## Files you must NOT touch

- `skills/brief-run/`, `skills/corpus-flow/`, `skills/draw-first/`, `agent-sources/`, `evals/`

## What to do

1. Write `copy.sh` and `slot.sh` with tests: a copy has no `.git`, its `node_modules` are hard links, and two heavy
   commands with one slot run one after the other.
2. Write `file-drafts.mjs` with tests on a temporary repo: the next number when the highest one sits in `superseded/`,
   a `draw: yes` draft, a draft with a home path, a dry run that writes nothing.
3. Write the page. Each rule gets its reason in one sentence.
4. Add the section to `SKILL.md` and run `node skills/stocktake/scripts/measure.mjs`.

## Acceptance

- `improve` shows no cut line in `measure.mjs`, and its description is unchanged.
- A search of `skills/improve` for a home folder path or a repo name of the estate finds nothing.
- The tests of the three scripts pass, and `npm run check` exits 0. Owner step after the release: update the plugin.

## Outcome (2026-12-24)

Built in v0.105.0, the commit ending in `(brief 116)`.

- **`skills/improve/references/sweep.md`** has the four parts: the rules that bind every agent, the order page a repo
  gets, the controller's steps and the format of a draft. Each rule has its reason after it, marked "Why".
- **`SKILL.md`** got the section "Several repos", 9 lines with its heading. The description is unchanged.
  `measure.mjs` gives `improve` 593 characters of description and 3,469 estimated tokens on invoke, 3,257 before, and
  no cut line.
- **`scripts/copy.sh <repo> <copy>`** writes the last commit's tracked files without `.git` and links every
  `node_modules` folder. It refuses a folder that exists and a copy inside the repo.
- **`scripts/slot.sh <slots> <seconds> <command…>`** runs one command at nice 10 with a time limit, as many at a time
  as `<slots>/count` says. It says once on stderr when it waits, and a process the command leaves behind doesn't keep
  the slot.
- **`scripts/file-drafts.mjs <drafts.md> --repo <repo>`** numbers, wraps and files a repo's drafts and adds one log
  entry. `draw: yes` lands in `blocked/` with the line `draw-first` asks for. A home path or a name from the
  `--names` file refuses the whole file. Without `--write` it only prints. A draft whose slug is filed already is
  skipped, so a second run files nothing twice.

**Tests.** 24 tests in three files beside the scripts, each on a temporary folder with a made-up repo. All 24 failed
before the scripts existed. Then each rule was broken once in a scratch copy, 33 breaks in all, and every break failed
the test meant for it. The order of two commands on one slot is shown without a clock: the second command's wait is
read from the script's own line on stderr, and the first ends only when the test makes a file.

**Not under a test:** the order of waiters behind one slot (the turn lock). A test can't tell whether a later caller
has reached the lock without waiting on a clock.

**The search of the second acceptance line** found nothing: the names of the estate's repos, and a home path, in
`skills/improve`. The tests build their home paths from parts so that the search stays empty.

**Left out of the page, from the sweep's scratch files:**

- everything that named a folder, a repo, a tool's install place or an earlier round of that sweep;
- most of the ten reading steps. Four lines under "How to look" keep the map, the flow questions, breaking the code in
  the copy and running timing cases five times. The questions per route, the start and stop cases and the sizes of the
  screen walk are left to the skills the page names as criteria;
- the writing rules for a brief. The page names `unslop`, and the rule about commits is the builder's;
- from the filing script: the checks for dashes, for `../` paths and for cited paths that don't exist, the line "All
  settled" under Decisions, the tracker's "Before you start" line (`--header` adds any such line), references to a
  draft of another repo, and the state files. A slug that is filed already takes the state files' place.

**A call for the owner.** `evals/README.md` asks for the paid evals before a minor release that touches the
description or the rules of `improve`. This brief decides that none runs, because the description is unchanged, and
none ran. The new section is a rule of the skill in the plain sense, so the owner may want the triggering run before
the push.

`npm run check` exits 0. Owner step after the release: update the plugin.

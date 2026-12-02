# Task 54: survey the estate for shared code and plan a libraries repo

**Depends on:** none.

**Builder:** opus. A read-only survey across many repos, a judgement of what is worth sharing, and follow-up briefs
written to the bar.

**Before you start:** run `brief-board guide`.

## Context

On 2026-12-02 the owner wrote: "write a brief to take a look for shared functionality and make another potential
libraries. We will gather them in a single repository and put the compilled version into the repos they need with a md
file linking their source." Earlier the same day, about the Jukebox: "I might create a libraries repo where we put
raw-source of the new ones and compilled + link for ward source code."

Two sharing patterns exist today:

- **Ward's library.** wzd_auth builds `shared-library/` into bundles (`ward-auth.js`, `ward-auth-react.js`, their
  `.d.ts`), and each app keeps a generated copy under a `vendor/ward/` folder with a README that names the version, the
  source repository and folder, and where the upgrade notes are. The app never edits it. This is the shape the owner
  asked for.
- **house-style.** This repo's `house-style/` folder is copied into each repo's `vendor/house-style/` by a sync script.
  It stays where it is; it is tooling, not a runtime library.

Several briefs filed on 2026-12-02 already build code "library-style" (a self-contained folder with one entry file,
coupled by props only) so it can be pulled out later: atrium 21 (the note-writing kit), newspapper 22 (the editor
view), atrium 34 (research on a light embedded browser, on imbatranimOS's pattern). Others build the same thing twice
in different apps: a notifications centre (atrium 31, almanac 14), a settings page behind a user menu (atrium 17,
almanac 13), resized local image caches (shelfmark 27, lantern 26), a local `claude -p` runner on the owner's login
(newspapper 25, the ro-housing refresh), a photo gallery dialog (trips 15), a swipe deck (lantern 29).

## Decisions

All settled. None of them is open.

- **Survey and plan only.** No code moves and no repository is created in this task. Each library it recommends, and
  the libraries repository itself, becomes its own brief with a board ticket and no open question.
- **The repository is named `libraries`**, the owner's own word for it. It is a local repository with no remote until
  the owner creates one; nothing is pushed, no CI, no package registry. One npm workspace per library under
  `packages/<name>/`, each with its own version and `CHANGELOG.md`, built to bundled ESM plus `.d.ts` like Ward's.
- **Consumers get the compiled copy, never the source.** A `vendor` script in the libraries repository writes the
  build into the consumer's `vendor/<name>/` with a README in Ward's shape: name, version, source repository and
  folder, upgrade notes, a file table, and what the consumer must provide (peer dependencies such as React, Fastify or
  Base UI). Names only, no machine paths.
- **Ward's source stays in wzd_auth.** The libraries repository holds Ward's compiled copy and a markdown file linking
  its source and vendor script, so every library can be fetched from one place; wzd_auth stays the only place its
  source is edited.
- **A candidate qualifies only if** two or more repos use it or a filed brief is about to build a second copy, its
  contract can be stated in a few lines, and it carries no app's data model. A React library follows the base-ui
  skill's rules and takes its styling from the consumer's tokens. Server and browser code ship as separate bundles.
- **Order with the briefs already filed.** An extraction waits for the brief that first builds the self-contained
  folder (for example atrium 21 before the note kit moves) and names it under `Depends on`. A second copy that a filed
  brief is about to build gets a note on that brief instead of a rewrite (build it in a self-contained folder), which
  the controller adds from this task's report.

## Files you OWN

- `corpus/wiki/shared-libraries-2026-12.md` (new; under the page-size limit, split if it grows past it)
- New briefs in `corpus/briefs/todo/` and their board tickets: the libraries repository skeleton, then one per library
  recommended now. They live here until the libraries repository has its own corpus.
- Nothing in another repo. Where a brief filed in another repo is about to build a second copy, list it in the page
  and in your report with the one-line note it should carry ("build it in a self-contained folder"); the controller
  adds the notes, because builders may be working in those repos.
- `corpus/wiki/status.md`, `corpus/log.md`, `corpus/index.md` (catalog line)

## Files you must NOT touch

- Any file in any other repo, code or corpus. `house-style/`. wzd_auth's code.

## Steps

1. List the estate's repos (apps, games, imbatranim, platform, websites groups) and, for each, the folders with
   generic code: hooks, dialogs and menus, theme switch, settings and account screens, notification UI, image
   handling, file uploads, SQLite helpers, Fastify plugins, PWA manifest and service worker, i18n helpers, Claude CLI
   calls, test fixtures. Use the codegraph skill or grep; read, don't run.
2. Group the duplicates. For each group: the repos and files, how far the copies have drifted, size, and what an
   extraction costs (the consumers to switch, tests to move).
3. Add the self-contained folders and the second copies that the 2026-12-02 briefs will build (Context lists them;
   check each brief's state on the board first).
4. Rank the candidates: Now, Later (with the trigger) or No (with the reason). Expect a short Now list: the few with
   the most consumers and the clearest contract.
5. Write the page: the candidate table, the libraries repository's layout, the vendor flow and the README template,
   and how a consumer upgrades.
6. Write the follow-up briefs: first the repository skeleton (workspaces, build, the `vendor` script, Ward's compiled
   copy and its link file, a README), then one brief per Now library, each moving the code and switching its first
   consumer; further consumers switch in their own repos' briefs, which the extraction brief files.

## Acceptance

- [ ] The page lists every candidate group with its repos and files, drift, cost and verdict.
- [ ] The skeleton brief and one brief per Now library are in `briefs/todo/` with tickets; none has an open question.
- [ ] Each extraction brief's `Depends on` names the brief that first builds its folder, where one exists.
- [ ] `bash corpus/lint.sh` exits 0.

## Owner steps

- Read the page and pick which library briefs to run.
- When the skeleton brief is done: create the GitHub repository for `libraries` if you want a remote (an owner step).

## Owner decisions

- Asked 2026-12-02 (owner): look for shared functionality and plan more libraries, gathered in one repository, with
  the compiled version put into the repos that need it and a markdown file linking the source; Ward's source linked,
  not copied. The repository's name (the owner's word "libraries"), the survey-first split, the qualifying rule and the
  ordering with the filed briefs are the controller's calls.

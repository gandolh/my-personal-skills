# Task 174: Every repo has a mise.toml beside its .nvmrc

**Depends on:** 173, which watches that the two agree.

**Builder:** Sonnet: one file of two lines, many times.

**Before you start:** run `brief-board guide`.

Filed 2026-12-31 from the owner's words: "Make them use the nvmrc and mise to cover for more people".

## Context

Whoever clones a repo should get its Node, with nvm or with mise. Every active repo has `.nvmrc` with 26.15.0. mise doesn't read
that file by itself, and [task 173](../done/173-the-audit-reads-mise-toml.md) says why the number is written twice.

## Decisions

All settled. None is open.

- **The file:** `mise.toml` in the same folder as the `.nvmrc`, with `[tools]` and `node = "26.15.0"`, and nothing else.
- **The repos:** every repo of the owner that has an `.nvmrc` and isn't archived. A second `.nvmrc` in a subfolder gets its own.
  A repo without an `.nvmrc` is named in the outcome and not changed. The archived repos get both files from their own Node
  briefs. prism-rust pins Rust in `rust-toolchain.toml`, which rustup reads for everybody.
- **The README changes only where it tells people to run nvm:** "or `mise install`" beside it.
- **One commit in each repo,** with a line in its `corpus/log.md` where it has one, and whatever a repo's own rules ask of a
  commit (ImbatranimOS bumps its version).

## Files you OWN

- In each repo: `mise.toml`, a line of the README, `corpus/log.md`
- Here: `corpus/log.md`, `corpus/wiki/status.md`

## Files you must NOT touch

- Any version, `.nvmrc`, a Dockerfile, a deploy script

## Acceptance

- In a clone of each repo, mise with nothing configured names Node 26.15.0 and doesn't ask for trust.
- `git grep` finds no `.nvmrc` without a `mise.toml` beside it in any active repo.
- Each repo's own conventions check accepts the file. A repo whose check can't run without an install is named.

## Outcome (2026-12-31)

A `mise.toml` with `node = "26.15.0"` stands beside each `.nvmrc` in 21 repos, 22 files, one local commit in each:
3D-sandbox, Satchel, almanac, atrium, comercial-website, educational-platform, gatehouse, just-a-bot, lantern,
newspapper, orangery, presentation-sites (the root and `churchix/`), shelfmark, ward-auth, wicket, uni-master
(`sem2/DWH/dwh-finance-project/`), libs, the-board, imbatranim-apps, game-engine and oriel. This repo had its own from
task 173. **ImbatranimOS is not part of this run:** another builder was working in it, and the controller adds its file.
Nothing was pushed.

- **postern** has no `.nvmrc` and is unchanged. It was retired on 2026-12-10 and its README still asks for Node 24.
- **prism-rust** pins Rust in `rust-toolchain.toml` and is unchanged.
- **READMEs:** none tells people to run nvm. The one `nvm install` line is in 3D-sandbox's `docs/getting-started.md`,
  which now says `mise install` too.
- **mise:** with nothing configured, `mise ls --current` named 26.15.0 from the new file in all 22 folders and asked for
  no trust.
- **The file travels nowhere:** each Dockerfile copies named files and folders, none the root, and the `files` lists
  are in workspace packages below the root. The deploy scripts of vps-deploy were not read: the repo can't be cloned
  from this session.
- **Conventions checks:** run in libs and the-board, both green. **Not run** in the other 19, which have no
  `node_modules` here, and no install was asked for: 3D-sandbox, Satchel, almanac, atrium, comercial-website,
  educational-platform, gatehouse, just-a-bot, lantern, newspapper, orangery, presentation-sites, shelfmark, ward-auth,
  wicket, uni-master, imbatranim-apps, game-engine and oriel.
- **Corpus lint:** green everywhere but comercial-website and gatehouse, where it fails the same way without this change,
  on a link to the empty `briefs/todo/`, which a fresh clone doesn't have.
- **Commits:** the subject in the other repos names no brief number, so that it isn't read as one of their own. libs has
  no corpus and got no log line. gatehouse's commit has no `Co-Authored-By` line, as its rules ask.


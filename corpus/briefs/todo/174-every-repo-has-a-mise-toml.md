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

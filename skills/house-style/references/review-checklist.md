# House-style review checklist

What a reviewer checks by reading, because lint can't. These are the house
style's rules 20-25 (SKILL.md). `plan-split-dispatch`'s review gate points its finders here.

**Skip style the tools enforce.** Formatting, quotes, `any`, `!`, enums,
`TODO`s, `console`, default exports, unawaited promises and every other rule
1-19 are the linter's and the formatter's. A finding about them is noise. A
reviewer asked to find problems will always find something; report only what
a reader would want changed, each with its file, line and reason.
A finding about structure names the move, not only the problem: a typed model or
a dispatcher for a chain of conditionals, one flow for duplicate branches, the
pass-through wrapper deleted, the existing helper reused instead of a near-copy,
the feature's logic moved to the module that owns it. Prefer the move that
removes moving parts over one that spreads them around.

## Comments

Rule 24 since 2026-12-01: no comments. Run `/no-comments` (Comment Sicko) on
the diff; this list is what it holds a comment to.

- [ ] **No narration.** No comment says what the code does or why it is shaped
      this way. A name, a type, a smaller function or a test says it instead;
      when only prose could explain a surprise in our own code, the code
      changes, not the comment.
- [ ] **Only the kept kinds**: a licence header; a directive (`prettier-ignore`,
      an `eslint-disable` or `@ts-expect-error` with its reason, a tool
      pragma); a doc comment on the API of a package other repos or a docs
      site read; a short note on behaviour forced by a browser, platform,
      vendor or protocol the repo can't change, with its issue or RFC link
      when there is one.
- [ ] **No commented-out code.** Git has the history.
- [ ] **No brief numbers or dates in code.** The history belongs in the corpus
      log; a "for now" belongs in a corpus todo.

## Shapes

- [ ] **Factories, not classes.** A store or service is a function that takes
      its dependencies and returns an `interface`:
      `createCalendarStore(db): CalendarStore`. Classes are for `Error`
      subclasses. A new class needs a reason a factory can't meet.
- [ ] **The interface is the contract.** Callers and tests depend on the
      interface, never on the factory's internals; a test's fake is a plain
      object that satisfies it.
- [ ] **`interface` for object shapes, `type` for unions** and mapped or
      computed types.
- [ ] **A component's file is PascalCase** (`QueueView.tsx`); every other
      module is lowercase or kebab-case.
- [ ] **Named exports.** A new default export is a framework's or a runtime
      contract's, and the lint config's `defaultExports` glob names it.

## Tests

- [ ] **Beside the source**, as `name.test.ts`, on the repo's runner (vitest;
      atrium uses `node:test` under `test/`).
- [ ] **The test proves the behaviour**, not the implementation: it asserts on
      what a caller sees (a return value, a response body, rendered text), not
      on private state or class names.
- [ ] A test that only passes against a built sibling package has a `pretest`
      that builds it.
- [ ] **Each new test catches a named break**, and its expected values were
      worked out by hand, not computed the way the code computes them.
- [ ] **No test that doesn't count**: an assert on source text, a bare
      no-throw check, a snapshot alone, a check that a mock was called instead
      of the result, a test that pins the implementation's shape.
- [ ] **A crash or rollback test uses the real boundary** (a killed process, a
      real transaction), and no export, flag or hook exists only for a test.

## Dependencies

- [ ] **Exact pins.** A new dependency is pinned exactly (`.npmrc` has
      `save-exact=true`), and a new devDependency for the harness matches the
      version the house-style README lists.
- [ ] Nothing imports from `vendor/house-style/` except the root configs and
      `package.json`'s scripts, and nothing in it was edited by hand
      (`npm run house-style:sync -- --check`).

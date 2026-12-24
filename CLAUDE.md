# my-personal-skills

A Claude Code plugin (skills, agents, hooks), the house-style harness other
repos vendor, and this repo's own wiki and briefs in `corpus/`.

- Run `npm run check` before you finish. It fails on every mechanical rule and
  its message names the fix. It needs the Node in `.nvmrc` and, once, three
  installs: `npm ci` at the root, `npm ci --prefix house-style` and
  `npm ci --prefix test/skill-code`.
- A change in `mods/` has its own gate as well: `npm run check` in that folder.
  `mods/session-panel/CLAUDE.md` has its rules, and its version is its own.
- Choose a release's size yourself: a patch for a fix, a minor for a new rule
  or skill. The check says which places carry the version.
- A vendored file (`ATTRIBUTION.md` lists them) changes only by moving its pin
  or with its edited line recorded there.
- Commit locally; the owner pushes.
- Never start a brief in `corpus/briefs/blocked/`; the owner says when it moves.
- `evals/README.md` ("When to run") says which minor releases need the paid
  evals first. Never run them for a patch.
- Run `brief-board guide` before you start or resume a brief, and follow it.
  Until the owner's first sync puts this repo on the board, skip the board and
  say so in the hand-back.

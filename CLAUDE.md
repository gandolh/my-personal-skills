# my-personal-skills

A Claude Code plugin (skills, agents, hooks), the house-style harness other
repos vendor, and this repo's own wiki and briefs in `corpus/`.

- Run `npm run check` before you finish. It fails on every mechanical rule and
  its message names the fix. It needs the Node in `.nvmrc` and, once,
  `npm ci --prefix house-style` and `npm ci --prefix test/skill-code`.
- Choose a release's size yourself: a patch for a fix, a minor for a new rule
  or skill. The check says which places carry the version.
- A vendored file (`ATTRIBUTION.md` lists them) changes only by moving its pin
  or with its edited line recorded there.
- Commit locally; the owner pushes.

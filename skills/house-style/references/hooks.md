# The hooks

This plugin ships them in `hooks/hooks.json`; a repo opts in by having the
files they look for, and nothing is committed to `.claude/settings.json`.

- **After `Edit` or `Write`:** if the repo has a Prettier config and an
  installed Prettier, the saved file is formatted with that Prettier, from the
  config's folder (the nearest one up from the file, which may be the root's),
  so that folder's `.prettierignore` applies. A formatter error never fails
  the edit.
- **At `Stop`:** for each code file this session saved, the nearest
  `package.json` with a `check:fast` script, from the file's folder up to the
  repo root, is run (each distinct one once), but only for a package where
  this session saved a code file since its last green run. Only when no saved
  file leads to one does it fall back to the session's folder, as it always did. On a failure the
  tail of the output goes back to Claude, which keeps working. It blocks again
  only while the failure changes, at most four times a turn; then the turn
  ends with a note to the user. It never runs a `check:fast` whose scripts run
  tests.

So `check:fast` must stay a typecheck and a lint: just-a-bot's tests read its
production `.env`. A repo with no `check:fast` and no Prettier config costs
nothing.

# Task 87: The deploy template takes a bad snippet back

**Depends on:** none.

**Builder:** Sonnet: one shell chain and one if.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by an improvements sweep over the estate's repos. The code was read again before filing. Line numbers
are from that day.

## Context

`skills/bootstrap-vps-deploy/references/deploy.ts` is a template that projects copy. It installs one project's Caddy
snippet beside others on a shared server.

Lines 267-273 copy the snippet into place, validate, and reload. When validation fails, the reload is skipped but the
bad file stays, so the next reload or restart by anybody fails for every project there. Lines 439-443 join `pm2
describe && pm2 reload || pm2 start`, so a reload that fails starts a second copy.

## Decisions

All settled. None is open.

- **Keep the old snippet, install the new one, validate, and put the old one back when it fails.** If there was none,
  the new one is removed. The command then ends with an error.
- **pm2 gets `if describe; then reload; else start; fi`.**
- **Projects that already copied the template don't change.** The skill's text says what to take over.

## Files you OWN

- `skills/bootstrap-vps-deploy/references/deploy.ts`, the skill's text where it describes the step

## Files you must NOT touch

- Other skills

## What to do

1. Run the shell text under `sh` with stubs for `caddy` and `pm2` that fail.
2. Repair both.

## Acceptance

- After a failed validation the old snippet is back and the exit code isn't 0. After a failed reload no second process
  is started.
- The repo's tests exit 0.

## Outcome (2026-12-22)

Built as decided. `test/deploy-template.test.mjs` runs the template itself: a stand-in `ssh` runs the remote command under
`sh`, and `caddy` and `pm2` fail on demand. Four of its six tests fail on the old template.

- **The command it prints for a sudo with a password does the same.** That is the default path, and it nests the shell text
  in two quotings, so the new text uses no shell variable.
- The old snippet is kept as `.<name>.previous` beside the new one: neither `import sites/*.caddy` nor `import sites/*`
  takes it in.
- The skill's "Failure modes" says which two parts an older copy takes over.

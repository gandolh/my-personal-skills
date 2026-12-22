# Task 100: One script checks a built image

**Depends on:** 90 (it says when the check is due).

**Builder:** Sonnet: moving a script that works, with settled options.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [a read of the session transcripts](../../wiki/transcript-review-2026-12-22.md), which says how each
number was counted. Line numbers are from that day.

## Context

A builder can't build a container image: its fence blocks that. The controller does it after the hand-back: build the image
at the last commit, start it with the settings from `.env.example`, wait until it is healthy, print the Node and npm
versions, remove it. That ran 39 times on five days since 2026-12-14, from ten hand-made scripts in seven run folders. Four
of the ten are copies of one general script, each with its run's name and folder written in it. The later copies gained a
probe, a faster health check and a fresh data folder; nothing carries that to the next run but another copy.

## Decisions

All settled. None is open.

- **`scripts/check-image.mjs <repo>`,** beside `verify-brief.mjs`. Node only, no dependency.
- **What it does, in order,** stopping at the first failure: build at HEAD, run, wait for healthy, print the versions, run
  the probes, remove the container and the image.
- **Options:** `--file` (default `infrastructure/Dockerfile`, else `Dockerfile`), `--env-file` (default the repo's
  `.env.example`), `--data <folder in the container>`, `--probe <url>`, `--probe-js <file>`, `--wait <seconds>` (default
  90), `--keep`, and everything after `--` goes to `docker run`.
- **It refuses an env file named `.env`,** or `.env.` with any ending but `example`. A real setting never enters a check.
- **It refuses a dirty tree,** because the image would not be the commit it names.
- **Names are its own:** a random suffix on the container and the image, and it removes only those two. The data folder is
  a new temporary one.
- **It cleans up on every way out,** Ctrl-C included.
- **Logs go to a temporary folder;** the output is ten lines at most, and the last 25 log lines on a failure. A value from
  the env file is never printed.
- **`ship-brief.mjs` says when it is due:** the range touches a Dockerfile, a lockfile or `.nvmrc`, in a repo that has a
  Dockerfile. It says so and doesn't stop.
- **Checks that belong to one app stay with that app.** This script starts an image; it doesn't know what the app does.

## Files you OWN

- `scripts/check-image.mjs`, `scripts/check-image.test.mjs`
- `scripts/ship-brief.mjs` and its test (the one line), `README.md` (the script's row)

## Files you must NOT touch

- `hooks/`, `agent-sources/`, `scripts/verify-brief.mjs`

## What to do

1. The session gives you the newest hand-made script. List what each line does and where it goes.
2. Build it against a stand-in `docker` program on the PATH that records its arguments: a good image, a failed build, an
   exit at start, unhealthy, a time-out, a probe that fails, Ctrl-C while it waits. Your fence blocks the real one.

## Acceptance

- [x] In every case of step 2 the stand-in saw the container and the image removed, and nothing else.
- [x] `--env-file .env` exits 2 before any docker call.
- [ ] The session runs it for real on two repos, one with a `--probe`. Quote both outputs.
- [x] `npm run check` exits 0.

## Outcome (2026-12-22)

- `scripts/check-image.mjs <repo>` builds the last commit's image, starts it, waits for its health check, prints the
  versions, runs the probes and removes the container and the image, on every way out. The hand-made scripts were not on
  the machine that built this, so it follows the Decisions and there is no line-by-line list (step 1).
- Settled while building: it asks the health check every 2 seconds and gives the app the whole `--wait` before a failure
  counts, so an image with a 30-second interval is healthy in seconds. An image with no health check passes when it still
  runs after 5 seconds, and the line says so. `--probe-js` runs the file with the container's own Node. The last log lines
  show `[NAME]` where a value from the settings file stood. A link to a `.env` is refused like the file.
- The tests put a stand-in `docker` on the PATH and cover the cases of step 2; in each one the only removals are the two
  names the script made.
- **For real**, on a Docker 29 daemon, with two small apps made for it (the estate's repos were not there):

  ```
  check-image web-app at bfc1b73 (infrastructure/Dockerfile)
     0  build     1 s
     0  healthy   after 5 s
     0  versions  node v26.15.1, npm 11.21.3
     0  probe     http://127.0.0.1:18080/health answered 200
     0  probe-js  probe.mjs
     0  removed   the container and the image
  PASS

  check-image worker at e3d2715 (Dockerfile)
     0  build     0 s
  skip  healthy   the image has no HEALTHCHECK; it is still running after 5 s
     0  versions  node v26.15.1, npm 11.21.3
     0  removed   the container and the image
  PASS
  ```

  A third run whose app exits at start failed with its last log line, and a Ctrl-C in the middle ended with exit 130. The
  daemon had no container, image or volume of theirs afterwards.
- **Not done:** a run on two of the estate's own repos. That is the third acceptance line as written, so it stays open for
  the owner's next image check.

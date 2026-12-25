import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const SLOT = join(dirname(fileURLToPath(import.meta.url)), "slot.sh");
const made = [];
const children = [];
after(() => {
  children.forEach((c) => c.kill());
  made.forEach((d) => rmSync(d, { recursive: true, force: true }));
});

function folder() {
  const dir = mkdtempSync(join(tmpdir(), "sweep-slot-"));
  made.push(dir);
  return dir;
}

/** A command that writes its start, tells the test, then waits for a file the test makes. */
const HELD = 'echo "$1 start" >> "$2"; echo started; until [ -e "$3" ]; do sleep 0.05; done; echo "$1 end" >> "$2"';
const QUICK = 'echo "$1 start" >> "$2"; echo "$1 end" >> "$2"';

/** Starts slot.sh. `started` settles when the command says so or ends, `waiting` when slot.sh says every slot is taken. */
function start(slots, seconds, ...command) {
  const child = spawn("bash", [SLOT, slots, String(seconds), ...command], { stdio: ["ignore", "pipe", "pipe"] });
  children.push(child);
  const seen = (stream, words, value) =>
    new Promise((resolve) => {
      let text = "";
      stream.on("data", (d) => {
        text += d;
        if (text.includes(words)) resolve(value);
      });
    });
  const done = new Promise((resolve) => child.on("exit", (code) => resolve(code)));
  return {
    started: Promise.race([seen(child.stdout, "started", "started"), done]),
    waiting: seen(child.stderr, "waiting for a free slot", "waiting"),
    done,
  };
}

const lines = (file) => readFileSync(file, "utf8").trimEnd().split("\n");

test("with one slot a second command starts only after the first has ended", { timeout: 30_000 }, async () => {
  const slots = folder();
  const log = join(slots, "log");
  const a = start(slots, 30, "bash", "-c", HELD, "_", "A", log, join(slots, "go"));
  assert.equal(await a.started, "started");

  const b = start(slots, 30, "bash", "-c", QUICK, "_", "B", log);

  try {
    assert.equal(await Promise.race([b.waiting, b.done]), "waiting");
    assert.deepEqual(lines(log), ["A start"]);
  } finally {
    writeFileSync(join(slots, "go"), "");
  }
  assert.deepEqual([await a.done, await b.done], [0, 0]);
  assert.deepEqual(lines(log), ["A start", "A end", "B start", "B end"]);
});

test("a waiter keeps its turn: a command that comes once the slot is free runs after it", { timeout: 60_000 }, async () => {
  // Without the turn lock the wrong order is only very likely, so there are three rounds.
  for (const round of [1, 2, 3]) {
    const slots = folder();
    const log = join(slots, "log");
    const a = start(slots, 30, "bash", "-c", HELD, "_", "A", log, join(slots, "go"));
    assert.equal(await a.started, "started");
    const b = start(slots, 30, "bash", "-c", QUICK, "_", "B", log);
    try {
      assert.equal(await Promise.race([b.waiting, b.done]), "waiting");
    } finally {
      writeFileSync(join(slots, "go"), "");
    }
    assert.equal(await a.done, 0);

    const c = start(slots, 30, "bash", "-c", QUICK, "_", "C", log);

    assert.deepEqual([await b.done, await c.done], [0, 0]);
    assert.deepEqual(lines(log), ["A start", "A end", "B start", "B end", "C start", "C end"], `round ${round}`);
  }
});

test("the file count says how many run at a time", { timeout: 30_000 }, async () => {
  const slots = folder();
  const log = join(slots, "log");
  writeFileSync(join(slots, "count"), "2\n");
  const a = start(slots, 30, "bash", "-c", HELD, "_", "A", log, join(slots, "go"));
  assert.equal(await a.started, "started");

  const b = start(slots, 30, "bash", "-c", QUICK, "_", "B", log);

  try {
    assert.equal(await Promise.race([b.waiting, b.done]), 0);
    assert.deepEqual(lines(log), ["A start", "B start", "B end"]);
  } finally {
    writeFileSync(join(slots, "go"), "");
  }
  assert.equal(await a.done, 0);
});

test("a process the command leaves behind does not keep the slot", { timeout: 30_000 }, async () => {
  const slots = folder();
  const pidFile = join(slots, "pid");
  const a = start(slots, 30, "bash", "-c", 'sleep 30 > /dev/null 2>&1 & echo $! > "$1"', "_", pidFile);
  try {
    assert.equal(await a.done, 0);

    const b = start(slots, 30, "true");

    assert.equal(await Promise.race([b.waiting, b.done]), 0);
  } finally {
    process.kill(Number(readFileSync(pidFile, "utf8")));
  }
});

test("the command's exit code comes back, and 124 when it ran past its seconds", { timeout: 30_000 }, async () => {
  const slots = folder();

  assert.equal(await start(slots, 30, "bash", "-c", "exit 7").done, 7);
  assert.equal(await start(slots, 1, "sleep", "8").done, 124);
});

test("the command runs ten steps nicer than the caller", { timeout: 30_000 }, async () => {
  const slots = folder();
  const out = join(slots, "nice");
  const mine = Number(spawnSync("nice", { encoding: "utf8" }).stdout);

  assert.equal(await start(slots, 30, "bash", "-c", 'nice > "$1"', "_", out).done, 0);

  assert.equal(Number(readFileSync(out, "utf8")), Math.min(19, mine + 10));
});

test("no folder for the slots, or a count that is no number, runs nothing", { timeout: 30_000 }, async () => {
  const slots = folder();
  const ran = join(slots, "ran");

  assert.equal(await start(join(slots, "missing"), 30, "bash", "-c", 'touch "$1"', "_", ran).done, 2);
  writeFileSync(join(slots, "count"), "0\n");
  assert.equal(await start(slots, 30, "bash", "-c", 'touch "$1"', "_", ran).done, 2);

  assert.equal(existsSync(ran), false);
});

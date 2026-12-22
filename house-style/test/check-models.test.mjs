import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";

const SCRIPT = join(import.meta.dirname, "..", "bin", "check-models.mjs");
const SKILL = ".claude/skills/verify-queue";
const RECORD = { covers: ["src/queue.ts"], runs: { "Queue.today.cfg": "NoJobIsLost", "Queue.fix.cfg": "holds" } };

describe("bin/check-models.mjs", () => {
  let dir;
  const git = (...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8", stdio: "pipe" });
  const write = (path, text) => {
    mkdirSync(join(dir, path, ".."), { recursive: true });
    writeFileSync(join(dir, path), text);
  };
  const record = (value) => write(`${SKILL}/model.json`, JSON.stringify(value));
  const run = (...args) => {
    const env = { ...process.env, JAVA: join(dir, "java"), TLA2TOOLS: "tla2tools.jar" };
    const result = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: dir, encoding: "utf8", env });
    return { status: result.status, out: result.stdout + result.stderr };
  };
  const tlcSays = (byConfig) => {
    const cases = Object.entries(byConfig).map(
      ([config, [code, text]]) => `*${config}*) echo "${text}"; exit ${code};;`,
    );
    write("java", `#!/bin/sh\ncase "$*" in\n${cases.join("\n")}\nesac\nexit 75\n`);
    chmodSync(join(dir, "java"), 0o755);
  };

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "house-style-check-models-"));
    git("init", "-q");
    git("config", "user.email", "t@example.com");
    git("config", "user.name", "t");
    write("src/queue.ts", "export const queue = [];\n");
    write(`${SKILL}/Queue.tla`, "---- MODULE Queue ----\n====\n");
    write(`${SKILL}/Queue.today.cfg`, "INVARIANT NoJobIsLost\n");
    write(`${SKILL}/Queue.fix.cfg`, "INVARIANT NoJobIsLost\n");
    record(RECORD);
    tlcSays({
      "Queue.today.cfg": [12, "Error: Invariant NoJobIsLost is violated."],
      "Queue.fix.cfg": [0, "Model checking completed. No error has been found."],
    });
    git("add", ".");
    git("commit", "-qm", "base");
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("passes a repo with no models", () => {
    rmSync(join(dir, ".claude"), { recursive: true });
    const result = run();
    assert.equal(result.status, 0);
    assert.match(result.out, /nothing to check/);
  });

  it("fails until the models are confirmed, then passes without Java and names the open finding", () => {
    assert.equal(run().status, 1);
    assert.equal(run("sync", "verify-queue").status, 0);
    rmSync(join(dir, "java"));
    const result = run();
    assert.equal(result.status, 0);
    assert.match(result.out, /open finding: the code breaks NoJobIsLost \(Queue\.today\.cfg\)/);
  });

  it("gives each TLC run a temporary folder of its own", () => {
    const seen = join(dir, "seen");
    mkdirSync(seen);
    // The stand-in fails unless its tmpdir is a folder it can write, and notes which one it got.
    write(
      "java",
      `#!/bin/sh\ntmp=\${1#-Djava.io.tmpdir=}\n[ "$tmp" != "$1" ] && : > "$tmp/w" || exit 75\n` +
        `echo "$tmp" >> "${seen}/all"\ncase "$*" in *today*) echo "Error: Invariant NoJobIsLost is violated."; exit 12;; esac\n`,
    );
    chmodSync(join(dir, "java"), 0o755);
    const result = run("run");
    assert.equal(result.status, 0, result.out);
    const folders = readFileSync(join(seen, "all"), "utf8").trim().split("\n");
    assert.equal(folders.length, 2);
    assert.equal(new Set(folders).size, 2);
  });

  it("fails when covered code changes, and names the commit to diff from", () => {
    run("sync", "verify-queue");
    const base = git("log", "-1", "--format=%h").trim();
    write("src/queue.ts", "export const queue = [1];\n");
    git("commit", "-qam", "change");
    const result = run();
    assert.equal(result.status, 1);
    assert.ok(result.out.includes(`src/queue.ts changed: git diff ${base} -- src/queue.ts`), result.out);
  });

  it("reads CRLF and LF files as the same code", () => {
    run("sync", "verify-queue");
    write("src/queue.ts", "export const queue = [];\r\n");
    assert.equal(run().status, 0);
  });

  it("fails when a model, a config or an expected result changes", () => {
    run("sync", "verify-queue");
    write(`${SKILL}/Queue.fix.cfg`, "INVARIANT TypeOK\n");
    const result = run();
    assert.equal(result.status, 1);
    assert.match(result.out, /the model or its expected results changed/);
  });

  it("refuses to confirm when a run does not give its recorded result", () => {
    tlcSays({
      "Queue.today.cfg": [0, "Model checking completed. No error has been found."],
      "Queue.fix.cfg": [12, "Error: Invariant TypeOK is violated by the initial state:"],
    });
    const result = run("sync", "verify-queue");
    assert.equal(result.status, 1);
    assert.match(result.out, /FAIL {2}Queue\.today\.cfg holds \(recorded: breaks NoJobIsLost\)/);
    assert.match(result.out, /FAIL {2}Queue\.fix\.cfg breaks TypeOK \(recorded: holds\)/);
    assert.equal(JSON.parse(readFileSync(join(dir, SKILL, "model.json"), "utf8")).confirmed, undefined);
  });

  it("does not read a TLC crash as a broken rule", () => {
    tlcSays({ "Queue.today.cfg": [75, "Error: TLC threw an unexpected exception."], "Queue.fix.cfg": [0, "ok"] });
    const result = run("run");
    assert.equal(result.status, 1);
    assert.match(result.out, /Queue\.today\.cfg did not finish/);
  });

  it("refuses a model with no run of today's code, or none that can fail", () => {
    record({ ...RECORD, runs: { "Queue.fix.cfg": "holds" } });
    const result = run();
    assert.equal(result.status, 1);
    assert.match(result.out, /no run of Queue\.tla describes the code as it is/);
    assert.match(result.out, /no run of Queue\.tla breaks a rule/);
  });

  it("fails when a covered file is gone", () => {
    run("sync", "verify-queue");
    rmSync(join(dir, "src/queue.ts"));
    const result = run();
    assert.equal(result.status, 1);
    assert.match(result.out, /src\/queue\.ts is gone/);
  });

  it("says what to do when Java is missing", () => {
    rmSync(join(dir, "java"));
    const result = run("run");
    assert.equal(result.status, 2);
    assert.match(result.out, /could not start Java 11 or later/);
  });

  it("exits 2 on an unknown skill, a bad flag and a sync without a name", () => {
    assert.equal(run("run", "verify-nothing").status, 2);
    assert.equal(run("--all").status, 2);
    assert.equal(run("sync").status, 2);
    assert.ok(existsSync(join(dir, SKILL)));
  });

  it("writes model.json the way Prettier leaves it", () => {
    run("sync", "verify-queue");
    assert.match(readFileSync(join(dir, SKILL, "model.json"), "utf8"), /^ {2}"covers": \["src\/queue\.ts"\],$/m);
  });
});

/**
 * bin/check-fast.mjs in a scratch git repo. `npx eslint` resolves to a stub in the scratch node_modules/.bin that
 * records the arguments it gets and exits with the code the test sets, so no ESLint install is needed.
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, beforeEach, describe, it } from "node:test";

const SCRIPT = join(import.meta.dirname, "..", "bin", "check-fast.mjs");

describe("bin/check-fast.mjs", () => {
  let dir;
  const git = (...args) => execFileSync("git", args, { cwd: dir, stdio: "pipe" });
  const write = (path, text = "x\n") => {
    mkdirSync(join(dir, path, ".."), { recursive: true });
    writeFileSync(join(dir, path), text);
  };
  const run = (cwd = dir, env = {}) =>
    spawnSync(process.execPath, [SCRIPT], { cwd, encoding: "utf8", env: { ...process.env, ...env } });
  const calls = () => (existsSync(join(dir, "calls.log")) ? readFileSync(join(dir, "calls.log"), "utf8") : "");

  before(() => {
    dir = mkdtempSync(join(tmpdir(), "house-style-check-fast-"));
    git("init", "-q");
    git("config", "user.email", "t@example.com");
    git("config", "user.name", "t");
    const stub = join(dir, "node_modules", ".bin", "eslint");
    write("node_modules/.bin/eslint", `#!/bin/sh\necho "$@" >> "${join(dir, "calls.log")}"\nexit "\${STUB_EXIT:-0}"\n`);
    execFileSync("chmod", ["+x", stub]);
    write(".gitignore", "node_modules\ncalls.log\n");
    write("a.ts", "a\n");
    write("gone.js", "g\n");
    write("README.md", "r\n");
    write("sub/inner.ts", "i\n");
    write("sub/other.ts", "o\n");
    git("add", ".");
    git("commit", "-qm", "base");
  });

  beforeEach(() => {
    rmSync(join(dir, "calls.log"), { force: true });
    git("reset", "-q", "--hard");
    git("clean", "-qfd", "-e", "node_modules", "-e", "calls.log");
  });

  after(() => rmSync(dir, { recursive: true, force: true }));

  it("lints the changed and the untracked code files, not a deleted file or a .md", () => {
    write("a.ts", "changed\n");
    write("new.mjs", "n\n");
    write("README.md", "changed\n");
    rmSync(join(dir, "gone.js"));
    const result = run();
    assert.equal(result.status, 0);
    const args = calls().trim().split(/\s+/).sort();
    assert.deepEqual(args, ["--no-warn-ignored", "a.ts", "new.mjs"]);
  });

  it("exits 0 without starting ESLint when no code file changed", () => {
    write("README.md", "changed\n");
    rmSync(join(dir, "gone.js"));
    const result = run();
    assert.equal(result.status, 0);
    assert.equal(calls(), "");
  });

  it("passes ESLint's exit code on", () => {
    write("a.ts", "changed\n");
    assert.equal(run(dir, { STUB_EXIT: "1" }).status, 1);
  });

  it("run from a sub-folder, lints that folder's files by its own paths", () => {
    write("a.ts", "changed\n");
    write("sub/inner.ts", "changed\n");
    write("sub/fresh.ts", "f\n");
    const result = run(join(dir, "sub"));
    assert.equal(result.status, 0);
    const args = calls().trim().split(/\s+/).sort();
    assert.deepEqual(args, ["--no-warn-ignored", "fresh.ts", "inner.ts"]);
  });
});

// Compiles the TypeScript blocks of the base-ui and code-structure references and runs the server tests.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { extract } from "./extract.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const installed = existsSync(path.join(here, "node_modules", ".bin", "tsc"));
const skip = installed ? false : "test/skill-code/node_modules is missing: run `npm ci` in test/skill-code to enable";
// SKILL_CODE_SKILLS points the run at another copy of skills/, to try a broken block without editing a reference.
const skillsDir = process.env.SKILL_CODE_SKILLS ?? path.resolve(here, "../../skills");

/**
 * Compiler errors accepted for now, each a design question and not a typo: { tree, file, reason }.
 * `file` is a path as tsc prints it, relative to the build tree. A listed file that compiles again
 * fails the test, so an entry cannot outlive its cause. Empty: every block compiles.
 */
const KNOWN_FAILURES = [];

const bin = (name) => path.join(here, "node_modules", ".bin", name);
const run = (cmd, args) => spawnSync(bin(cmd), args, { cwd: here, encoding: "utf8" });

test("extract: every block has a path and no two share one", { skip }, () => {
  const written = extract({ skillsDir });
  for (const [skill, files] of Object.entries(written)) assert.ok(files.length > 0, `${skill}: no blocks extracted`);
});

for (const tree of ["base-ui", "shared", "server", "web"]) {
  test(`tsc --noEmit: ${tree} blocks compile under the house flags`, { skip }, () => {
    extract({ skillsDir });
    const r = run("tsc", ["--noEmit", "--pretty", "false", "-p", `tsconfig.${tree}.json`]);
    const known = KNOWN_FAILURES.filter((k) => k.tree === tree);
    const lines = (r.stdout + r.stderr).split("\n").filter((l) => /error TS\d+/.test(l));
    const unexpected = lines.filter((l) => !known.some((k) => l.includes(k.file)));
    for (const k of known) {
      assert.ok(lines.some((l) => l.includes(k.file)), `known failure ${k.file} now compiles: remove it from KNOWN_FAILURES`);
    }
    assert.equal(unexpected.length, 0, `${tree}: tsc found errors in the reference blocks:\n${r.stdout}${r.stderr}`);
    assert.equal(r.error, undefined, String(r.error));
  });
}

test("vitest: the server's test blocks (*.test.ts, written as *.vitest.ts) pass", { skip }, () => {
  extract({ skillsDir });
  const r = run("vitest", ["run", "-c", "vitest.config.mjs"]);
  assert.equal(r.status, 0, `vitest failed:\n${r.stdout}${r.stderr}`);
});

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const COPY = join(dirname(fileURLToPath(import.meta.url)), "copy.sh");
const made = [];
after(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })));

function put(root, rel, text) {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), text);
}

/** A made-up repo with one commit: a source file, dependencies at two depths and the caches tools rewrite. */
function repo() {
  const base = mkdtempSync(join(tmpdir(), "sweep-copy-"));
  made.push(base);
  const dir = join(base, "kettle");
  put(dir, "src/boil.js", "export const boil = 1;\n");
  put(dir, ".gitignore", "node_modules\n");
  put(dir, "node_modules/teapot/index.js", "module.exports = 1;\n");
  put(dir, "node_modules/teapot/tsconfig.tsbuildinfo", "{}\n");
  put(dir, "node_modules/.vite/deps.js", "cache\n");
  put(dir, "node_modules/.cache/tool/state.json", "{}\n");
  put(dir, "packages/lid/node_modules/hinge/index.js", "module.exports = 2;\n");
  for (const args of [["init", "-q"], ["add", "."], ["commit", "-q", "-m", "first"]]) {
    const who = ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false"];
    const r = spawnSync("git", ["-C", dir, ...who, ...args], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
  }
  return { base, dir };
}

const run = (...args) => spawnSync("bash", [COPY, ...args], { encoding: "utf8" });

test("a copy holds the files of the last commit and no .git", () => {
  const { base, dir } = repo();
  writeFileSync(join(dir, "src/boil.js"), "export const boil = 2;\n");
  put(dir, "scratch.txt", "never committed\n");
  const copy = join(base, "work", "kettle");

  const r = run(dir, copy);

  assert.equal(r.status, 0, r.stderr);
  assert.equal(existsSync(join(copy, ".git")), false);
  assert.equal(readFileSync(join(copy, "src/boil.js"), "utf8"), "export const boil = 1;\n");
  assert.equal(existsSync(join(copy, "scratch.txt")), false);
});

test("the dependencies of a copy are hard links to the repo's, at every depth", () => {
  const { base, dir } = repo();
  const copy = join(base, "work");

  assert.equal(run(dir, copy).status, 0);

  for (const rel of ["node_modules/teapot/index.js", "packages/lid/node_modules/hinge/index.js"]) {
    assert.equal(statSync(join(copy, rel)).ino, statSync(join(dir, rel)).ino, rel);
  }
});

test("the caches that tools rewrite are left out of the copy and stay in the repo", () => {
  const { base, dir } = repo();
  const copy = join(base, "work");

  assert.equal(run(dir, copy).status, 0);

  for (const rel of ["node_modules/.vite", "node_modules/.cache", "node_modules/teapot/tsconfig.tsbuildinfo"]) {
    assert.equal(existsSync(join(copy, rel)), false, rel);
    assert.equal(existsSync(join(dir, rel)), true, rel);
  }
});

test("a folder that exists is not written over", () => {
  const { base, dir } = repo();
  const copy = join(base, "taken");
  put(copy, "mine.txt", "keep\n");

  const r = run(dir, copy);

  assert.equal(r.status, 1);
  assert.deepEqual(readdirSync(copy), ["mine.txt"]);
});

test("a copy inside the repo is refused, and nothing is made there", () => {
  const { dir } = repo();

  const r = run(dir, join(dir, "work", "kettle"));

  assert.equal(r.status, 1);
  assert.equal(existsSync(join(dir, "work")), false);
});

import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const script = join(dirname(fileURLToPath(import.meta.url)), "list-install-scripts.mjs");
const scratch = mkdtempSync(join(tmpdir(), "list-install-scripts-test-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

function lockfile(name, packages, lockfileVersion = 3) {
  const file = join(scratch, name);
  writeFileSync(file, JSON.stringify({ name: "app", lockfileVersion, requires: true, packages }, null, 2));
  return file;
}

function run(...args) {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  return { code: r.status, out: r.stdout.trim(), err: r.stderr };
}

const none = lockfile("none.json", {
  "": { name: "app", dependencies: { react: "19.0.0" } },
  "node_modules/react": { version: "19.0.0" },
  "node_modules/left-pad": { version: "1.3.0", hasInstallScript: false },
});

const several = lockfile("several.json", {
  "": {
    name: "app",
    dependencies: { "better-sqlite3": "12.11.1" },
    devDependencies: { esbuild: "0.28.2", vite: "7.1.0" },
  },
  "node_modules/fsevents": { version: "2.3.3", dev: true, optional: true, os: ["darwin"], hasInstallScript: true },
  "node_modules/esbuild": { version: "0.28.2", dev: true, hasInstallScript: true },
  "node_modules/core-js": { version: "3.51.0", hasInstallScript: true },
  "node_modules/better-sqlite3": { version: "12.11.1", hasInstallScript: true },
  "node_modules/vite": { version: "7.1.0", dev: true },
  "node_modules/@swc/core": { version: "1.16.18", dev: true, hasInstallScript: true },
});

describe("list-install-scripts", () => {
  it("prints nothing and exits 0 for a lockfile with no install scripts", () => {
    const r = run(none);
    assert.equal(r.code, 0);
    assert.equal(r.out, "");
  });

  it("lists several packages sorted by name, with version, direct or transitive, and flags", () => {
    const r = run(several);
    assert.equal(r.code, 0);
    assert.deepEqual(r.out.split("\n"), [
      `${several} @swc/core 1.16.18 transitive dev`,
      `${several} better-sqlite3 12.11.1 direct`,
      `${several} core-js 3.51.0 transitive`,
      `${several} esbuild 0.28.2 direct dev`,
      `${several} fsevents 2.3.3 transitive dev optional os:darwin`,
    ]);
  });

  it("names a nested package by its own name and resolves a workspace's dependency to its own copy", () => {
    const nested = lockfile("nested.json", {
      "": { name: "app", workspaces: ["server"], devDependencies: { vite: "7.1.0" } },
      server: { name: "server", dependencies: { "better-sqlite3": "12.11.1" } },
      "node_modules/server": { resolved: "server", link: true },
      "server/node_modules/better-sqlite3": { version: "12.11.1", hasInstallScript: true },
      "node_modules/better-sqlite3": { version: "11.10.0", hasInstallScript: true },
      "node_modules/vite": { version: "7.1.0", dev: true },
      "node_modules/vite/node_modules/esbuild": { version: "0.25.12", dev: true, hasInstallScript: true },
      "node_modules/esbuild": { version: "0.28.2", dev: true, hasInstallScript: true },
    });
    const r = run(nested);
    assert.equal(r.code, 0);
    assert.deepEqual(r.out.split("\n"), [
      `${nested} better-sqlite3 11.10.0 transitive`,
      `${nested} better-sqlite3 12.11.1 direct`,
      `${nested} esbuild 0.25.12 transitive dev`,
      `${nested} esbuild 0.28.2 transitive dev`,
    ]);
  });

  it("exits 1 on a file that isn't JSON and still lists the files after it", () => {
    const broken = join(scratch, "broken.json");
    writeFileSync(broken, "<<<<<<< HEAD\n{");
    const r = run(broken, several);
    assert.equal(r.code, 1);
    assert.match(r.err, new RegExp(`ERROR {2}${broken.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}: `));
    assert.equal(r.out.split("\n").length, 5);
    assert.ok(r.out.startsWith(`${several} @swc/core 1.16.18`));
  });

  it("exits 1 on a v1 lockfile and on a missing file", () => {
    const v1 = lockfile("v1.json", undefined, 1);
    assert.equal(run(v1).code, 1);
    assert.match(run(v1).err, /no "packages" map \(lockfileVersion 1/);
    assert.match(run(join(scratch, "absent.json")).err, /absent\.json: no such file/);
    assert.equal(run(join(scratch, "absent.json")).code, 1);
  });

  it("prints the usage and exits 2 with no arguments", () => {
    const r = run();
    assert.equal(r.code, 2);
    assert.match(r.err, /^usage: node scripts\/list-install-scripts\.mjs <package-lock\.json>\.\.\./);
    assert.equal(r.out, "");
  });
});

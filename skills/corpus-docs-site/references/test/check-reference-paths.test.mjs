import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { showsPath } from "../check-reference-paths.mjs";

const references = join(dirname(fileURLToPath(import.meta.url)), "..");
const scratch = realpathSync(mkdtempSync(join(tmpdir(), "check-reference-paths-test-")));
after(() => rmSync(scratch, { recursive: true, force: true }));

const HOME = "/made-up/homes/somebody";
const CLEAN = "<td>src/modules/prefs/prefs.service.ts:31</td>";

function put(root, files) {
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
}

/** A repository with a docs site scaffolded from the template, as far as these scripts go. */
function repo(name = "repo") {
  const root = join(mkdtempSync(join(scratch, "in-")), name);
  const site = join(root, "apps/docs");
  put(root, { "corpus/index.md": "# Index\n", "apps/docs/scripts/.keep": "" });
  copyFileSync(join(references, "check-reference-paths.mjs"), join(site, "scripts/check-reference-paths.mjs"));
  return { root, site };
}

function run(cwd, home, command, ...args) {
  const env = { ...process.env, HOME: home, npm_config_cache: join(scratch, "npm"), npm_config_update_notifier: "false" };
  const r = spawnSync(command, args, { cwd, env, encoding: "utf8" });
  return { status: r.status, out: `${r.stdout}${r.stderr}` };
}

const SCRIPT = "scripts/check-reference-paths.mjs";
const check = (site, ...args) => run(site, HOME, process.execPath, SCRIPT, ...args);
const checkAtHome = (site, home) => run(site, home, process.execPath, SCRIPT);

describe("showsPath", () => {
  const shows = [
    ["between tags", ">/app/apps/backend/src/x.ts<", "/app"],
    ["in quotes", '"/app/src/x.ts"', "/app"],
    ["at the start of the text", "/app/src/x.ts", "/app"],
    ["at the start of a line", "File\n/app/src/x.ts", "/app"],
    ["after a line break escaped in JSON", '{"body":"File\\n/app/src/x.ts"}', "/app"],
    ["at the very end", "built in /app", "/app"],
    ["before a quote", '{"root":"/app"}', "/app"],
    ["before a tag", "<td>/app</td>", "/app"],
    ["before a space", "from /app to", "/app"],
    ["before a colon", "/app:12", "/app"],
    ["after a name that only looks like it", "src/app.module.ts in /app/src", "/app"],
    ["with two folders", "Defined in /srv/site/src/x.ts:31", "/srv/site"],
    ["in a file address", "file:///srv/site/src/x.ts", "/srv/site"],
    ["at the end of the last sentence", "built in /srv/site.", "/srv/site"],
    ["at the end of a sentence", "built in /srv/site. Then", "/srv/site"],
    ["before a full stop and a quote", '{"body":"built in /srv/site."}', "/srv/site"],
    ["before a full stop and a tag", "<p>built in /srv/site.</p>", "/srv/site"],
  ];
  for (const [where, text, path] of shows) it(`sees ${path} ${where}`, () => assert.equal(showsPath(text, path), true));

  const hides = [
    ["a file of that name", "src/app.module.ts", "/app"],
    ["a folder of that name", "src/app/x.ts", "/app"],
    ["a folder of that name at the end", "docs/app/", "/app"],
    ["a folder under one that ends in a dot", "../app/x.ts", "/app"],
    ["a folder under the home sign", "~/app/x.ts", "/app"],
    ["a second slash", "docs//app/x.ts", "/app"],
    ["a folder under one with an accent", "caf\u00e9/app/x.ts", "/app"],
    ["a longer name", "/application/x.ts", "/app"],
    ["a longer name with a dash", "/srv/site-old/x.ts", "/srv/site"],
    ["the same two folders further down", "backup/srv/site/x.ts", "/srv/site"],
    ["a longer name with an ending", "/srv/site.old/x.ts", "/srv/site"],
    ["a file beside it", "/app.module.ts", "/app"],
    ["a folder whose name ends in a full stop", "/srv/site./x.ts", "/srv/site"],
    ["a server of that name", "https://app/x.ts", "/app"],
  ];
  for (const [what, text, path] of hides) it(`takes ${what} for no ${path}`, () => assert.equal(showsPath(text, path), false));
});

describe("check-reference-paths", () => {
  it("passes with one line when the site has no backend reference", () => {
    const r = check(repo().site);
    assert.equal(r.status, 0);
    assert.match(r.out, /^[^\n]*no static\/reference\/backend[^\n]*\n$/);
  });

  for (const folder of ["static/reference/backend", "static/reference/backend/classes"]) {
    it(`fails with one line when there is nothing in ${folder}`, () => {
      const { site } = repo();
      mkdirSync(join(site, folder), { recursive: true });
      const r = check(site);
      assert.equal(r.status, 1);
      assert.match(r.out, /^[^\n]*static\/reference\/backend [^\n]*Compodoc[^\n]*\?\n$/);
    });
  }

  it("passes pages whose paths start in the backend's folder", () => {
    const { site } = repo();
    put(site, { "static/reference/backend/injectables/PrefsService.html": CLEAN });
    assert.equal(check(site).status, 0);
  });

  it("fails on a page that holds the repository's path, and names it", () => {
    const { root, site } = repo();
    put(site, {
      "static/reference/backend/index.html": CLEAN,
      "static/reference/backend/injectables/PrefsService.html": `<td>${root}/apps/backend/src/prefs.service.ts:31</td>`,
    });
    const r = check(site);
    assert.equal(r.status, 1);
    assert.match(r.out, /\b1 file\(s\)/);
    assert.match(r.out, /^ {2}injectables\/PrefsService\.html$/m);
    assert.doesNotMatch(r.out, /index\.html/);
  });

  it("fails on a page that holds the home folder of whoever runs it", () => {
    const { site } = repo();
    put(site, { "static/reference/backend/coverage.html": `<td>${HOME}/elsewhere/shared.ts</td>` });
    const r = check(site);
    assert.equal(r.status, 1);
    assert.match(r.out, /^ {2}coverage\.html$/m);
  });

  it("reads the files that are no pages too", () => {
    const { root, site } = repo();
    put(site, {
      "static/reference/backend/llms.txt": `Defined in ${root}/apps/backend/src/prefs.service.ts`,
      "static/reference/backend/js/search/search_index.js": `var store = {"body":"File\\n${root}/apps/backend/src/a.ts"}`,
    });
    const r = check(site);
    assert.equal(r.status, 1);
    assert.match(r.out, /^ {2}llms\.txt$/m);
    assert.match(r.out, /^ {2}js\/search\/search_index\.js$/m);
  });

  it("names five files at most and counts them all", () => {
    const { root, site } = repo();
    for (const n of [1, 2, 3, 4, 5, 6, 7]) put(site, { [`static/reference/backend/classes/Dto${n}.html`]: root });
    const r = check(site);
    assert.equal(r.status, 1);
    assert.match(r.out, /\b7 file\(s\)/);
    assert.equal(r.out.match(/Dto\d\.html/g).length, 5);
  });

  it("passes pages with files named like the repository's folder and the home folder", () => {
    const { root, site } = repo("app");
    const page = "static/reference/backend/modules/AppModule.html";
    put(site, { [page]: "<td>src/app.module.ts</td><td>src/app/x.ts</td>" });
    assert.equal(checkAtHome(site, "/app").status, 0);
    put(site, { [page]: `<td>${root}/apps/backend/src/app.module.ts</td>` });
    assert.equal(checkAtHome(site, "/app").status, 1);
  });

  for (const home of ["/", ""]) {
    it(`says that it skips a home folder of "${home}" and still looks for the repository`, () => {
      const { root, site } = repo();
      const page = "static/reference/backend/index.html";
      put(site, { [page]: "<a href='/docs/'>src/modules/a.ts</a>" });
      const clean = checkAtHome(site, home);
      assert.equal(clean.status, 0);
      assert.equal(clean.out.split("\n").filter((line) => line.includes(`home folder is "${home}"`)).length, 1);
      put(site, { [page]: `<td>${root}/apps/backend/src/a.ts</td>` });
      assert.equal(checkAtHome(site, home).status, 1);
    });
  }

  it("fails when no folder above it holds a corpus", () => {
    const { root, site } = repo();
    put(site, { "static/reference/backend/index.html": CLEAN });
    rmSync(join(root, "corpus"), { recursive: true });
    const r = check(site);
    assert.equal(r.status, 1);
    assert.match(r.out, /no corpus\/ above this script/);
  });

  it("reads the folder it is given in place of the default one", () => {
    const { root, site } = repo();
    put(site, { "static/reference/backend/index.html": CLEAN, "static/reference/api/index.html": root });
    assert.equal(check(site).status, 0);
    assert.equal(check(site, "static/reference/api").status, 1);
  });
});

// Compodoc's own rule for a path: relative to the folder it is started in, absolute for a file outside it. Like
// Compodoc, it stops before it writes a page when it is asked for the coverage test.
const COMPODOC = `#!/usr/bin/env node
const { mkdirSync, readFileSync, writeFileSync } = require("node:fs");
const { dirname, join, relative, resolve } = require("node:path");
const option = (name) => process.argv[process.argv.indexOf(name) + 1];
const { files } = JSON.parse(readFileSync(option("-p"), "utf8"));
if (process.argv.includes("--coverageTest")) process.exit(0);
const paths = files.map((f) => resolve(dirname(option("-p")), f)).map((f) => {
  const short = relative(process.cwd(), f);
  return short.startsWith("..") ? f : short;
});
mkdirSync(option("-d"), { recursive: true });
writeFileSync(join(option("-d"), "index.html"), paths.join("\\n"));
`;

describe("the template's ref:backend", () => {
  function refBackend(file, before = {}) {
    const { root, site } = repo();
    const scripts = JSON.parse(readFileSync(join(references, "package-scripts.json"), "utf8"));
    put(root, {
      "apps/backend/tsconfig.json": JSON.stringify({ files: [file] }),
      "apps/docs/package.json": JSON.stringify({ name: "docs-site", private: true, scripts }),
      "apps/docs/node_modules/.bin/compodoc": COMPODOC,
    });
    chmodSync(join(site, "node_modules/.bin/compodoc"), 0o755);
    const reference = join(site, "static/reference/backend");
    put(reference, before);
    const r = run(site, HOME, "npm", "run", "ref:backend");
    return { ...r, page: readFileSync(join(reference, "index.html"), "utf8"), left: readdirSync(reference) };
  }

  it("writes the reference into the site with paths from the backend's folder", () => {
    const r = refBackend("src/prefs.service.ts");
    assert.equal(r.page, "src/prefs.service.ts");
    assert.equal(r.status, 0, r.out);
  });

  it("leaves no page of a class that is gone", () => {
    const r = refBackend("src/prefs.service.ts", { "classes/GoneDto.html": CLEAN });
    assert.deepEqual(r.left, ["index.html"]);
    assert.equal(r.status, 0, r.out);
  });

  it("fails when a page still shows a path from the machine", () => {
    const r = refBackend("../shared/src/prefs.ts");
    assert.notEqual(r.status, 0);
    assert.match(r.out, /\b1 file\(s\)/);
  });
});

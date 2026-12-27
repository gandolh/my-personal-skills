import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "file-drafts.mjs");
const BLOCKED_BY = "**Blocked by:** the owner's yes to its drawing on the design board";
const made = [];
after(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })));

/** A made-up repo with a corpus. `briefs` maps "done/07-a-lid.md" to the file's text. */
function repo(briefs = {}) {
  const dir = mkdtempSync(join(tmpdir(), "sweep-file-"));
  made.push(dir);
  mkdirSync(join(dir, "corpus/briefs/todo"), { recursive: true });
  writeFileSync(join(dir, "corpus/log.md"), "# Log\n");
  for (const [rel, text] of Object.entries(briefs)) {
    mkdirSync(dirname(join(dir, "corpus/briefs", rel)), { recursive: true });
    writeFileSync(join(dir, "corpus/briefs", rel), text);
  }
  return dir;
}

function draft(over = {}) {
  const d = {
    slug: "kettle-keeps-its-count",
    title: "The kettle keeps its count",
    dep: "none.",
    builder: "Sonnet: one condition and its test.",
    log: "a restart keeps the count.",
    draw: "no",
    context: "The kettle counts its boils in memory, and a restart sets the count to 0.",
    ...over,
  };
  const head = ["slug", "title", "dep", "builder", "log", "draw"].filter((k) => d[k] !== null).map((k) => `${k}: ${d[k]}`);
  const body = ["## Context", "", d.context, "", "## Decisions", "", "- The count is written to `data/count.json` after each boil.", ""];
  return [...head, ...body, "## Acceptance", "", "- After a restart the count is the one before it.", ""].join("\n");
}

const BAR = { slug: "a-bar-for-the-name", title: "A bar for the name", log: "the name shows on every page.", draw: "yes" };

/** Runs the script on drafts kept outside the repo, as a sweep keeps them. */
function file(dir, drafts, ...args) {
  const folder = mkdtempSync(join(tmpdir(), "sweep-drafts-"));
  made.push(folder);
  writeFileSync(join(folder, "drafts.md"), drafts.join("=====\n"));
  return spawnSync(process.execPath, [SCRIPT, join(folder, "drafts.md"), "--repo", dir, "--date", "2026-03-04", ...args], { encoding: "utf8" });
}

const tree = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => `${join(e.parentPath, e.name)}\n${readFileSync(join(e.parentPath, e.name), "utf8")}`).sort();
const read = (dir, rel) => readFileSync(join(dir, "corpus", rel), "utf8");
const said = (r) => r.stdout + r.stderr;

test("the next number follows the highest one, also when that one sits in superseded/", () => {
  const dir = repo({ "todo/03-a-lid.md": "# Task 03: A lid\n", "blocked/05-a-cup.md": "# Task 05: A cup\n", "done/07-a-tap.md": "# Task 07: A tap\n", "superseded/12-a-tray.md": "# Task 12: A tray\n" });

  const r = file(dir, [draft()], "--write");

  assert.equal(r.status, 0, said(r));
  const head = read(dir, "briefs/todo/13-kettle-keeps-its-count.md").split("\n## Context")[0];
  assert.equal(head, "# Task 13: The kettle keeps its count\n\n**Depends on:** none.\n\n**Builder:** Sonnet: one condition and its test.\n");
});

test("drafts of one file get numbers in a row, and {{slug}} becomes the other draft's number", () => {
  const dir = repo({ "done/07-a-tap.md": "# Task 07: A tap\n" });

  const r = file(dir, [draft(), draft({ slug: "the-spout-pours", title: "The spout pours", dep: "task {{kettle-keeps-its-count}}." })], "--write");

  assert.equal(r.status, 0, said(r));
  assert.deepEqual(readdirSync(join(dir, "corpus/briefs/todo")), ["08-kettle-keeps-its-count.md", "09-the-spout-pours.md"]);
  assert.match(read(dir, "briefs/todo/09-the-spout-pours.md"), /^\*\*Depends on:\*\* task 08\.$/m);
});

test("a draw: yes draft lands in blocked/ with the line draw-first asks for under its title", () => {
  const dir = repo({ "done/07-a-tap.md": "# Task 07: A tap\n" });

  const r = file(dir, [draft(BAR), draft()], "--write");

  assert.equal(r.status, 0, said(r));
  assert.deepEqual(read(dir, "briefs/blocked/08-a-bar-for-the-name.md").split("\n").slice(0, 5), ["# Task 08: A bar for the name", "", BLOCKED_BY, "", "**Depends on:** none."]);
  assert.deepEqual(readdirSync(join(dir, "corpus/briefs/todo")), ["09-kettle-keeps-its-count.md"]);
  assert.equal(read(dir, "briefs/todo/09-kettle-keeps-its-count.md").includes("Blocked by"), false);
});

test("the log gets one entry that links each brief where it landed", () => {
  const dir = repo({ "superseded/12-a-tray.md": "# Task 12: A tray\n" });

  const r = file(dir, [draft(), draft(BAR)], "--write", "--source", "a sweep of three repos", "--intro", "Each fault was run again before filing.");

  assert.equal(r.status, 0, said(r));
  assert.equal(
    read(dir, "log.md"),
    [
      "# Log",
      "",
      "## [2026-03-04] todo | Tasks 13 and 14 filed: a sweep of three repos",
      "",
      "Each fault was run again before filing.",
      "",
      "- [Task 13](briefs/todo/13-kettle-keeps-its-count.md), The kettle keeps its count: a restart keeps the count.",
      "- [Task 14](briefs/blocked/14-a-bar-for-the-name.md), waits for its drawing, A bar for the name: the name shows on",
      "  every page.",
      "",
    ].join("\n"),
  );
});

test("a draft with a home path is refused, and no draft of the file is filed", () => {
  const home = ["", "home", "ana"].join("/");
  for (const path of [`${home}/work/kettle`, ["", "Users", "ana", "kettle"].join("/"), ["~", "work", "kettle"].join("/"), `${"$"}HOME/kettle`]) {
    const dir = repo();
    const before = tree(dir);

    const r = file(dir, [draft(), draft({ slug: "the-spout-pours", context: `The spout's data is in \`${path}\`.` })], "--write");

    assert.equal(r.status, 1, path);
    assert.match(said(r), /the-spout-pours: a home path/, path);
    assert.deepEqual(tree(dir), before, path);
  }
});

test("a home path behind a flag, a file address or a mounted drive is refused too", () => {
  const home = ["", "home", "ana"].join("/");
  const windows = ["", "Users", "ana"].join("/");
  for (const path of [`file://${home}/kettle`, `file://localhost${home}/kettle`, `-C${home}/kettle`, `/mnt/c${windows}/kettle`, `/c${windows}/kettle`, `file:///mnt/c${windows}/kettle`, `/Volumes/disk${windows}/kettle`]) {
    const dir = repo();
    const r = file(dir, [draft({ context: `Seen in \`${path}\` on the second boil.` })], "--write");
    assert.equal(r.status, 1, path);
    assert.match(said(r), /a home path/, path);
  }
});

test("a home path in another address, on another system's drive or behind a long flag is refused too", () => {
  const home = ["", "home", "ana"].join("/");
  const windows = ["", "Users", "ana"].join("/");
  const paths = [
    `sftp://pi@shelf.example:22${home}/kettle`,
    `ssh://shelf.example${home}/kettle`,
    `vscode-remote://wsl+quince${home}/kettle`,
    `/var${home}/kettle`,
    ["", "run", "media", "ana", "stick", "kettle"].join("/"),
    `-isystem${home}/kettle`,
    ["C:", "Users", "ana", "kettle"].join("\\\\"),
    ["C:", "Users", "ana", "kettle"].join("\\"),
    `/mnt/c${home}/kettle`,
    `/cygdrive/c${windows}/kettle`,
    `file:///var${home}/kettle`,
    `${"$"}{HOME}/kettle`,
  ];
  const filed = paths.filter((path) => {
    const r = file(repo(), [draft({ context: `Seen in \`${path}\` on the second boil.` })], "--write");
    return r.status !== 1 || !/a home path/.test(said(r));
  });
  assert.deepEqual(filed, []);
});

test("a folder called home inside the repo is no home path", () => {
  const dir = repo();

  const feed = ["web", "src", "home", "Feed.tsx"].join("/");
  const list = ["web", "Users", "list.ts"].join("/");

  const address = ["https://shop.example", "home", "today"].join("/");
  const hyphen = ["web-c", "home", "Feed.tsx"].join("/");

  const r = file(dir, [draft({ context: `The feed at ${address} is drawn by \`${feed}\`, \`${hyphen}\` and \`${list}\`.` })], "--write");

  assert.equal(r.status, 0, said(r));
  assert.equal(existsSync(join(dir, "corpus/briefs/todo/01-kettle-keeps-its-count.md")), true);
});

test("a folder called home under a short folder or deeper on a mounted drive is no home path", () => {
  const paths = [
    ["", "a", "home", "kettle"].join("/"),
    ["", "mnt", "app", "src", "home", "Feed.tsx"].join("/"),
    ["", "media", "stick", "kettle"].join("/"),
    ["", "media", "stick", "home", "kettle"].join("/"),
    ["https://shop.example", "a", "Users", "list"].join("/"),
    `${"$"}HOMEPAGE/kettle`,
  ];
  const refused = paths.filter((path) => file(repo(), [draft({ context: `Seen in \`${path}\` on the second boil.` })], "--write").status !== 0);
  assert.deepEqual(refused, []);
});

test("a draft that holds a name from the --names file is refused, a word that only contains it is not", () => {
  const names = join(mkdtempSync(join(tmpdir(), "sweep-names-")), "names.txt");
  made.push(dirname(names));
  writeFileSync(names, "# people and places\nAna\n\nquince.example\n");
  const refused = repo();
  const filed = repo();
  const before = tree(refused);

  const byPerson = file(refused, [draft({ context: "It failed on ana's phone." })], "--write", "--names", names);
  const byPlace = file(refused, [draft({ dep: "none. See quince.example for the data." })], "--write", "--names", names);
  const analysis = file(filed, [draft({ context: "The analysis of a banana ran twice." })], "--write", "--names", names);

  assert.equal(byPerson.status, 1);
  assert.match(said(byPerson), /kettle-keeps-its-count: a name from the names file/);
  assert.equal(byPlace.status, 1);
  assert.deepEqual(tree(refused), before);
  assert.equal(analysis.status, 0, said(analysis));
});

test("a dry run names what it would file and writes nothing", () => {
  const dir = repo({ "done/07-a-tap.md": "# Task 07: A tap\n" });
  const before = tree(dir);

  const r = file(dir, [draft(), draft(BAR)]);

  assert.equal(r.status, 0, said(r));
  assert.match(r.stdout, /corpus\/briefs\/todo\/08-kettle-keeps-its-count\.md/);
  assert.match(r.stdout, /corpus\/briefs\/blocked\/09-a-bar-for-the-name\.md/);
  assert.deepEqual(tree(dir), before);
});

test("a second run files nothing twice", () => {
  const dir = repo();
  assert.equal(file(dir, [draft()], "--write").status, 0);
  const before = tree(dir);

  const again = file(dir, [draft(), draft({ slug: "the-spout-pours", title: "The spout pours", dep: "task {{kettle-keeps-its-count}}." })], "--write");

  assert.equal(again.status, 0, said(again));
  assert.deepEqual(readdirSync(join(dir, "corpus/briefs/todo")), ["01-kettle-keeps-its-count.md", "02-the-spout-pours.md"]);
  assert.match(read(dir, "briefs/todo/02-the-spout-pours.md"), /^\*\*Depends on:\*\* task 01\.$/m);
  assert.equal(read(dir, "log.md").split("\n## [").length - 1, 2);
  assert.equal(read(dir, "log.md").includes("Task 02 filed"), true);
  assert.equal(before.every((f) => tree(dir).includes(f) || f.includes("log.md")), true);
});

test("long lines are wrapped at 118 columns, a list item under its text, and code, tables and headings stay whole", () => {
  const dir = repo();
  const words = Array.from({ length: 60 }, (_, i) => `word${i}`).join(" ");
  const code = `const row = [${Array.from({ length: 40 }, (_, i) => i).join(", ")}];`;
  const table = `| ${"cell | ".repeat(30)}`.trim();
  const context = [words, "", `- ${words}`, "", "```js", code, "```", "", table].join("\n");

  const r = file(dir, [draft({ context, title: "The kettle keeps its count ".repeat(6).trim() })], "--write");

  assert.equal(r.status, 0, said(r));
  const out = read(dir, "briefs/todo/01-kettle-keeps-its-count.md").split("\n");
  const long = out.filter((l) => l.length > 118);
  assert.deepEqual(long, [out[0], code, table]);
  const para = out.slice(out.indexOf("## Context") + 2, out.indexOf("", out.indexOf("## Context") + 2));
  assert.equal(para.length, 4);
  assert.equal(para.join(" "), words);
  const item = out.slice(out.findIndex((l) => l.startsWith("- word0")), out.indexOf("```js") - 1);
  assert.equal(item.length, 4);
  assert.equal(item.slice(1).every((l) => l.startsWith("  word")), true);
});

test("the header lines given with --header stand between the builder and the context, in their order", () => {
  const dir = repo();

  const r = file(dir, [draft()], "--write", "--header", "**Before you start:** read the tracker's guide.", "--header", "Filed 2026-03-04 by a sweep.");

  assert.equal(r.status, 0, said(r));
  assert.equal(
    read(dir, "briefs/todo/01-kettle-keeps-its-count.md").split("**Builder:** Sonnet: one condition and its test.\n")[1].split("## Context")[0],
    "\n**Before you start:** read the tracker's guide.\n\nFiled 2026-03-04 by a sweep.\n\n",
  );
});

test("a repo whose briefs are called Brief gets a Brief", () => {
  const dir = repo({ "done/01-a-tap.md": "# Brief 01: A tap\n", "done/02-a-lid.md": "# Brief 02: A lid\n", "todo/03-a-cup.md": "# Brief 03: A cup\n" });

  const r = file(dir, [draft()], "--write");

  assert.equal(r.status, 0, said(r));
  assert.equal(read(dir, "briefs/todo/04-kettle-keeps-its-count.md").split("\n")[0], "# Brief 04: The kettle keeps its count");
  assert.match(read(dir, "log.md"), /^## \[2026-03-04\] todo \| Brief 04 filed: a sweep over several repos$/m);
});

test("a draft without one of its header lines, or with a reference to no draft, is refused", () => {
  const dir = repo();
  const before = tree(dir);

  const noDep = file(dir, [draft({ dep: null })], "--write");
  const noSuch = file(dir, [draft({ dep: "task {{a-draft-nobody-wrote}}." })], "--write");

  assert.equal(noDep.status, 1);
  assert.match(said(noDep), /kettle-keeps-its-count: no dep: line/);
  assert.equal(noSuch.status, 1);
  assert.match(said(noSuch), /kettle-keeps-its-count: \{\{a-draft-nobody-wrote\}\} names no draft/);
  assert.deepEqual(tree(dir), before);
});

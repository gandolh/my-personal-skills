import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { parseDrafts } from "../skills/improve/scripts/drafts.mjs";

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "file-drafts.mjs");
const HOME = ["", "home", "ana"].join("/");
const TASK_12 = { "done/12-a-lid.md": "# Task 12: A lid\n" };
const made = [];
after(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })));

function temporary(name) {
  const dir = mkdtempSync(join(tmpdir(), `file-drafts-${name}-`));
  made.push(dir);
  return dir;
}

function put(root, files) {
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), text);
  }
}

/** An invented repo. `briefs` maps "done/07-a-lid.md" to a text, `files` any other path of the repo. */
function repo(briefs = {}, files = {}) {
  const dir = temporary("repo");
  put(dir, { "corpus/log.md": "# Log\n", "src/count.js": "let count = 0;\n", ...files });
  put(join(dir, "corpus/briefs"), briefs);
  return dir;
}

function draft(over = {}) {
  const d = {
    slug: "the-count-survives-a-restart",
    title: "The count survives a restart",
    dep: "none",
    builder: "Sonnet: one condition and its test",
    log: "a restart no longer sets the count to 0",
    draw: "no",
    todo: null,
    context: "The kettle keeps its count in memory (`src/count.js:14-22`).",
    decisions: "- **The count is written after each boil.**",
    ...over,
  };
  const head = ["slug", "title", "dep", "builder", "log", "draw", "todo"].filter((k) => d[k] !== null).map((k) => `${k}: ${d[k]}`);
  return [...head, "", "## Context", "", d.context, "", "## Decisions", "", d.decisions, "", "## Acceptance", "", "- The count is kept.", ""].join("\n");
}

const PAGE = { slug: "the-page-shows-the-time", title: "The page shows the time", log: "the page says when it counted", draw: "yes" };

/** A drafts folder: `files` maps a repo's name to its drafts. */
function folder(files) {
  const dir = temporary("drafts");
  put(dir, { ".brief-writer-out": "" });
  for (const [name, drafts] of Object.entries(files)) writeFileSync(join(dir, `${name}.md`), drafts.join("=====\n"));
  return dir;
}

function run(dir, repos, ...args) {
  const named = Object.entries(repos).flatMap(([name, path]) => ["--repo", `${name}=${path}`]);
  const r = spawnSync(process.execPath, [SCRIPT, dir, ...named, ...args], { encoding: "utf8" });
  return { status: r.status, said: r.stdout + r.stderr };
}

/** Files one draft into a new repo, with no --write, and hands back what was said. */
const look = (over, ...args) => run(folder({ kettle: [draft(over)] }), { kettle: repo() }, ...args);

const tree = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => `${join(e.parentPath, e.name)}\n${readFileSync(join(e.parentPath, e.name), "utf8")}`)
    .sort();
const read = (dir, rel) => readFileSync(join(dir, rel), "utf8");
const undated = (text) => text.replace(/\[\d{4}-\d{2}-\d{2}\]/g, "[day]");

test("a drafts file is read as header lines and a body, one draft between two lines of =====", () => {
  const [first, second, ...more] = parseDrafts(
    "slug: a-lid\ntitle: A lid: the red one\n\n## Context\n\nIt boils.\n=====\ntitle: A cup\n\n## Context\n\nslug: not a header here\n=====",
  );

  assert.deepEqual(more, []);
  assert.deepEqual([first.slug, first.title, first.body, first.label], ["a-lid", "A lid: the red one", "## Context\n\nIt boils.", "a-lid"]);
  assert.deepEqual([second.slug, second.title, second.body, second.label], [undefined, "A cup", "## Context\n\nslug: not a header here", "draft 2"]);
});

test("two repos get their briefs with the right number, word, reference and place, and each log one entry", () => {
  const kettle = repo(TASK_12, { "corpus/todos/the-count-is-lost.md": "---\ntitle: The count is lost\nstatus: open\ntags: [data]\n---\n\nstatus: open\n" });
  const teapot = repo({ "done/01-a.md": "# Brief 01: A\n", "done/02-b.md": "# Brief 02: B\n", "todo/03-c.md": "# Brief 03: C\n" });
  const drafts = folder({
    kettle: [draft({ todo: "the-count-is-lost" }), draft({ ...PAGE, dep: "{{the-count-survives-a-restart}}", context: "It shows the count of task {{the-count-survives-a-restart}}." })],
    teapot: [draft({ slug: "the-pot-pours", title: "The pot pours", log: "the pot pours", dep: "brief 02" })],
  });

  const r = run(drafts, { kettle, teapot }, "--write");

  assert.equal(r.status, 0, r.said);
  assert.equal(
    read(kettle, "corpus/briefs/todo/13-the-count-survives-a-restart.md"),
    [
      "# Task 13: The count survives a restart",
      "**Depends on:** none.",
      "**Builder:** Sonnet: one condition and its test.",
      "## Context",
      "The kettle keeps its count in memory (`src/count.js:14-22`).",
      "## Decisions",
      "All settled. None is open.",
      "- **The count is written after each boil.**",
      "## Acceptance",
      "- The count is kept.\n",
    ].join("\n\n"),
  );
  assert.equal(
    read(kettle, "corpus/briefs/blocked/14-the-page-shows-the-time.md").split("\n\n## Decisions")[0],
    [
      "# Task 14: The page shows the time",
      "**Blocked by:** the owner's yes to its drawing on the design board",
      "**Depends on:** task 13.",
      "**Builder:** Sonnet: one condition and its test.",
      "## Context",
      "It shows the count of task 13.",
    ].join("\n\n"),
  );
  assert.equal(read(teapot, "corpus/briefs/todo/04-the-pot-pours.md").split("\n\n**Builder")[0], "# Brief 04: The pot pours\n\n**Depends on:** brief 02.");
  assert.equal(
    undated(read(kettle, "corpus/log.md")),
    [
      "# Log",
      "",
      "## [day] todo | Tasks 13 and 14 filed from a batch of drafts",
      "",
      "- [Task 13](briefs/todo/13-the-count-survives-a-restart.md), The count survives a restart: a restart no longer sets",
      "  the count to 0.",
      "- [Task 14](briefs/blocked/14-the-page-shows-the-time.md), waits for its drawing, The page shows the time: the page",
      "  says when it counted.",
      "",
    ].join("\n"),
  );
  assert.equal(
    undated(read(teapot, "corpus/log.md")),
    "# Log\n\n## [day] todo | Brief 04 filed from a batch of drafts\n\n- [Brief 04](briefs/todo/04-the-pot-pours.md), The pot pours: the pot pours.\n",
  );
  assert.equal(read(kettle, "corpus/todos/the-count-is-lost.md"), "---\ntitle: The count is lost\nstatus: promoted\ntags: [data]\n---\n\nstatus: open\n");
  assert.deepEqual(JSON.parse(read(drafts, "numbers.json")), {
    kettle: { "the-count-survives-a-restart": 13, "the-page-shows-the-time": 14 },
    teapot: { "the-pot-pours": 4 },
  });
});

test("a second run changes no file in a repo, and a draft added later is the only one filed", () => {
  const kettle = repo(TASK_12, { "corpus/todos/the-count-is-lost.md": "---\nstatus: open\n---\n" });
  const teapot = repo();
  const first = draft({ todo: "the-count-is-lost" });
  const drafts = folder({ kettle: [first, draft(PAGE)], teapot: [draft()] });
  assert.equal(run(drafts, { kettle, teapot }, "--write").status, 0);
  rmSync(join(kettle, "corpus/todos/the-count-is-lost.md"));
  const before = [tree(kettle), tree(teapot)];

  const again = run(drafts, { kettle, teapot }, "--write");

  assert.equal(again.status, 0, again.said);
  assert.deepEqual([tree(kettle), tree(teapot)], before);

  const later = draft({ slug: "a-lid-for-the-pot", title: "A lid", dep: "{{the-count-survives-a-restart}}" });
  writeFileSync(join(drafts, "kettle.md"), [first, draft(PAGE), later].join("=====\n"));
  assert.equal(run(drafts, { kettle, teapot }, "--write").status, 0);

  assert.match(read(kettle, "corpus/briefs/todo/15-a-lid-for-the-pot.md"), /^\*\*Depends on:\*\* task 13\.$/m);
  assert.deepEqual(readdirSync(join(kettle, "corpus/briefs/todo")), ["13-the-count-survives-a-restart.md", "15-a-lid-for-the-pot.md"]);
  assert.equal(read(kettle, "corpus/log.md").match(/^- \[Task/gm).length, 3);
  assert.deepEqual(tree(teapot), before[1]);
});

test("a filed draft whose brief has left the repo keeps its number, and no new draft takes it", () => {
  const kettle = repo(TASK_12);
  const drafts = folder({ kettle: [draft()] });
  assert.equal(run(drafts, { kettle }, "--write").status, 0);
  rmSync(join(kettle, "corpus/briefs/todo/13-the-count-survives-a-restart.md"));
  writeFileSync(join(drafts, "kettle.md"), [draft(), draft({ slug: "a-lid-for-the-pot", dep: "{{the-count-survives-a-restart}}" })].join("=====\n"));

  const r = run(drafts, { kettle }, "--write");

  assert.equal(r.status, 0, r.said);
  assert.match(r.said, /the-count-survives-a-restart.*numbers\.json/);
  assert.deepEqual(readdirSync(join(kettle, "corpus/briefs/todo")), ["14-a-lid-for-the-pot.md"]);
  assert.match(read(kettle, "corpus/briefs/todo/14-a-lid-for-the-pot.md"), /^\*\*Depends on:\*\* task 13\.$/m);
});

test("without --write both repos stay as they were, and the folder's out/ holds this run's briefs only", () => {
  const kettle = repo(TASK_12);
  const teapot = repo();
  const drafts = folder({ kettle: [draft(), draft(PAGE)], teapot: [draft()] });
  put(drafts, { "out/kettle/13-an-older-name.md": "from a run before\n" });
  const before = [tree(kettle), tree(teapot)];

  const r = run(drafts, { kettle, teapot });

  assert.equal(r.status, 0, r.said);
  assert.deepEqual([tree(kettle), tree(teapot)], before);
  assert.deepEqual(readdirSync(join(drafts, "out/kettle")).sort(), ["13-the-count-survives-a-restart.md", "14-the-page-shows-the-time.md"]);
  assert.equal(read(drafts, "out/teapot/01-the-count-survives-a-restart.md").split("\n")[0], "# Task 01: The count survives a restart");
  assert.equal(existsSync(join(drafts, "numbers.json")), false);
});

test("the number is one more than the highest of the four folders, or than --reserve when that is higher", () => {
  const all = { "todo/03-a.md": "# Task 03: A\n", "blocked/05-b.md": "# Task 05: B\n", "done/07-c.md": "# Task 07: C\n", "superseded/09-d.md": "# Task 09: D\n" };
  const filed = (briefs, ...args) => {
    const kettle = repo(briefs);
    const r = run(folder({ kettle: [draft()] }), { kettle }, "--write", ...args);
    assert.equal(r.status, 0, r.said);
    return readdirSync(join(kettle, "corpus/briefs/todo")).filter((f) => f.includes("restart")).map((f) => f.split("-")[0]);
  };

  assert.deepEqual(filed(all), ["10"]);
  assert.deepEqual(filed(all, "--reserve", "kettle=14"), ["15"]);
  assert.deepEqual(filed(all, "--reserve", "kettle=8"), ["10"]);
  assert.deepEqual(filed({ "blocked/120-b.md": "# Task 120: B\n" }), ["121"]);
  assert.deepEqual(filed({}), ["01"]);
});

test("the word is the one that three of the five newest briefs open with, whatever the older ones say", () => {
  const called = (...words) => {
    const kettle = repo(Object.fromEntries(words.map((w, i) => [`done/0${i + 1}-a.md`, `# ${w} 0${i + 1}: A\n`])));
    const r = run(folder({ kettle: [draft()] }), { kettle }, "--write");
    assert.equal(r.status, 0, r.said);
    return read(kettle, `corpus/briefs/todo/0${words.length + 1}-the-count-survives-a-restart.md`).split(" ")[1];
  };

  assert.equal(called("Task", "Task", "Task", "Brief", "Task", "Brief", "Task", "Brief"), "Brief");
  assert.equal(called("Brief", "Brief", "Brief", "Brief", "Task", "Brief", "Task", "Task"), "Task");
});

test("a reference to another repo's draft becomes that draft's number, and a dependency names two briefs with a comma", () => {
  const kettle = repo(TASK_12);
  const teapot = repo({ "done/01-a.md": "# Brief 01: A\n", "done/02-b.md": "# Brief 02: B\n", "todo/03-c.md": "# Brief 03: C\n" });
  const pour = draft({ slug: "the-pot-pours", dep: "{{kettle:the-count-survives-a-restart}}, brief 02" });
  const lid = draft({ slug: "a-lid-for-the-pot", dep: "{{the-count-survives-a-restart}}, brief {{teapot:the-pot-pours}}", context: "The pot's brief {{teapot:the-pot-pours}} comes first." });

  const r = run(folder({ kettle: [draft(), lid], teapot: [pour] }), { kettle, teapot }, "--write");

  assert.equal(r.status, 0, r.said);
  assert.match(read(teapot, "corpus/briefs/todo/04-the-pot-pours.md"), /^\*\*Depends on:\*\* task 13 of kettle, brief 02\.$/m);
  const text = read(kettle, "corpus/briefs/todo/14-a-lid-for-the-pot.md");
  assert.match(text, /^\*\*Depends on:\*\* task 13, brief 04 of teapot\.$/m);
  assert.match(text, /^The pot's brief 04 comes first\.$/m);
});

test("a reference that names no draft, or that is written another way, stops the run", () => {
  for (const reference of ["{{a-draft-nobody-wrote}}", "{{teapot:the-count-survives-a-restart}}", "{{ the-count-survives-a-restart }}", "{{the-count-survives-a-restart}"]) {
    const inText = look({ context: `See task ${reference}.` });
    assert.equal(inText.status, 1, reference);
    assert.match(inText.said, /kettle\/the-count-survives-a-restart: a reference that names no draft/, reference);
  }
  assert.equal(look({ dep: "{{a-draft-nobody-wrote}}" }).status, 1);
});

test("one draft with a home folder's path stops the run, and nothing is written in any repo or in the folder", () => {
  const kettle = repo(TASK_12);
  const teapot = repo();
  const drafts = folder({ kettle: [draft()], teapot: [draft(), draft({ slug: "the-pot-pours", context: `The data is in \`${HOME}/pot\`.` })] });
  const before = [tree(kettle), tree(teapot), tree(drafts)];

  for (const args of [["--write"], []]) {
    const r = run(drafts, { kettle, teapot }, ...args);
    assert.equal(r.status, 1, r.said);
    assert.match(r.said, /teapot\/the-pot-pours: a home folder's path/);
    assert.deepEqual([tree(kettle), tree(teapot), tree(drafts)], before);
  }
  assert.equal(look({ builder: `Sonnet: ${HOME}/pot is small` }).status, 1);
});

test("an em dash and an en dash are refused, in a header line and in the text", () => {
  for (const over of [{ context: "The count \u2014 a number." }, { decisions: "- Lines 14\u201322." }, { title: "The count \u2014 kept" }]) {
    const r = look(over);
    assert.equal(r.status, 1, JSON.stringify(over));
    assert.match(r.said, /the-count-survives-a-restart: an em or en dash/);
  }
});

test("a path in backticks that no named repo has is refused, unless a draft marks it (new)", () => {
  const kettle = repo(TASK_12);
  const teapot = repo({}, { "lib/pour.js": "\n" });
  const status = (context, ...more) => run(folder({ kettle: [draft({ context }), ...more] }), { kettle, teapot });

  for (const path of ["src/gone.js", "src/gone.js:14", "src/gone", "src/gone/", `../${basename(kettle)}/src/count.js`]) {
    const r = status(`It is in \`${path}\`.`);
    assert.equal(r.status, 1, path);
    assert.match(r.said, /the-count-survives-a-restart: a path that no named repo has, `/, path);
  }
  const marked = draft({ slug: "a-lid", context: "It makes `src/lid.js`\n(new)." });
  for (const [context, ...more] of [
    ["In `src/count.js`, `src/count.js:14-22`, `src/count.js#L3` and `corpus/briefs/`."],
    ["The pot's `lib/pour.js`."],
    ["It makes `src/heat.js` (new). Then `src/heat.js:1` holds the heat."],
    ["It reads `src/lid.js` of task {{a-lid}}.", marked],
    ["It makes `src/lids/` (new) with `src/lids/red.js`."],
  ]) {
    const r = status(context, ...more);
    assert.equal(r.status, 0, `${context}\n${r.said}`);
  }
});

test("a command, an address, a package, a media type, a pattern, a bare name and a fenced block are no paths", () => {
  const spans = ["npm run check -- src/gone.js", "https://shop.example/a/b.html", "@shop/ui/gone.css", "text/html", "src/**/gone.js", "src/<name>/gone.js", "gone.js", "/api/gone.json", "and/or"];
  const r = look({ context: `${spans.map((s) => `\`${s}\``).join(", ")}.\n\n\`\`\`sh\necho \`src/gone.js\`\n\`\`\`` });

  assert.equal(r.status, 0, r.said);
});

test("a word given with --deny is refused in any case, and not inside another word", () => {
  const byPerson = look({ context: "It failed on ana's phone." }, "--deny", "Ana", "--deny", "quince.example");
  const byPlace = look({ log: "quince.example counts again" }, "--deny", "Ana", "--deny", "quince.example");

  assert.equal(byPerson.status, 1);
  assert.match(byPerson.said, /the-count-survives-a-restart: the denied word "Ana"/);
  assert.equal(byPlace.status, 1);
  assert.equal(look({ context: "It failed for Ana\nQuince." }, "--deny", "ana quince").status, 1);
  assert.equal(look({ context: "The analysis of a banana." }, "--deny", "Ana").status, 0);
});

test("every finding of every draft is printed in one run", () => {
  const kettle = [draft({ slug: null }), draft({ slug: "a-lid", dep: null, context: `In \`src/gone.js\` \u2014 and ${HOME}/pot.` }), draft({ slug: "A Cup" })];
  const teapot = [draft({ slug: "a-pot", todo: "no-such-card" }), draft({ slug: "a-spout" }).replace("## Decisions", "## Notes"), draft({ slug: "a-spout" })];

  const r = run(folder({ kettle, teapot }), { kettle: repo(), teapot: repo() }, "--write");

  assert.equal(r.status, 1);
  for (const finding of [
    /kettle\/draft 1: no slug: line/,
    /kettle\/a-lid: no dep: line/,
    /kettle\/a-lid: an em or en dash/,
    /kettle\/a-lid: a home folder's path/,
    /kettle\/a-lid: a path that no named repo has, `src\/gone\.js`/,
    /kettle\/A Cup: the slug is lower-case words/,
    /teapot\/a-pot: no todo card corpus\/todos\/no-such-card\.md/,
    /teapot\/a-spout: no ## Decisions section/,
    /teapot\/a-spout: two drafts have this slug/,
  ]) assert.match(r.said, finding);
});

test("lines are wrapped at 118 characters, and a table row, a heading and a fenced block stay whole", () => {
  const kettle = repo();
  const words = Array.from({ length: 60 }, (_, i) => `word${i}`).join(" ");
  const code = `const row = [${Array.from({ length: 40 }, (_, i) => i).join(", ")}];`;
  const table = `| ${"cell | ".repeat(30)}`.trim();
  const row = `  ${table}`;
  const heading = `### ${"The count ".repeat(14).trim()}`;

  const r = run(folder({ kettle: [draft({ context: [words, "", heading, "", "````md", "```js", code, "```", code, "````", "", table, "", "- A list:", row].join("\n") })] }), { kettle }, "--write");

  assert.equal(r.status, 0, r.said);
  const lines = read(kettle, "corpus/briefs/todo/01-the-count-survives-a-restart.md").split("\n");
  assert.deepEqual(lines.filter((l) => l.length > 118), [heading, code, code, table, row]);
  const paragraph = lines.slice(lines.indexOf("## Context") + 2, lines.indexOf(heading) - 1);
  assert.equal(paragraph.join(" "), words);
  assert.equal(paragraph.length, 4);
});

test("the line that opens the decisions is written once, also when the draft has it", () => {
  const drafts = folder({ kettle: [draft({ decisions: "All settled. None is open.\n\n- It counts." })] });

  assert.equal(run(drafts, { kettle: repo() }).status, 0);

  assert.match(read(drafts, "out/kettle/01-the-count-survives-a-restart.md"), /## Decisions\n\nAll settled\. None is open\.\n\n- It counts\.\n/);
});

test("a todo card without a status gets one, and a card without frontmatter stops the run", () => {
  const card = (text) => {
    const kettle = repo({}, { "corpus/todos/the-count-is-lost.md": text });
    const r = run(folder({ kettle: [draft({ todo: "the-count-is-lost" })] }), { kettle }, "--write");
    return [r.status, read(kettle, "corpus/todos/the-count-is-lost.md")];
  };

  assert.deepEqual(card("---\ntitle: Lost\n---\n\nText.\n"), [0, "---\ntitle: Lost\nstatus: promoted\n---\n\nText.\n"]);
  assert.deepEqual(card("# Lost\n"), [1, "# Lost\n"]);
});

test("wrong use exits 2 and writes nothing, and a drafts file without its --repo is named", () => {
  const kettle = repo();
  const drafts = folder({ kettle: [draft()], teapot: [draft()], cards: ["card: the-count-is-lost\nstate: promoted\n"] });
  const before = [tree(kettle), tree(drafts)];
  const noCorpus = temporary("bare");

  for (const [repos, ...args] of [
    [{}],
    [{ kettle: noCorpus }],
    [{ pan: kettle }],
    [{ kettle, teapot: kettle }],
    [{ kettle }, "--reserve", "teapot=4"],
    [{ kettle }, "--reserve", "kettle=four"],
    [{ kettle }, "--commit"],
    [{ kettle }, "--deny", ""],
  ]) {
    const r = run(drafts, repos, "--write", ...args);
    assert.equal(r.status, 2, `${JSON.stringify(repos)} ${args} ${r.said}`);
  }
  assert.deepEqual([tree(kettle), tree(drafts)], before);

  const r = run(drafts, { kettle, pan: repo() });
  assert.equal(r.status, 0, r.said);
  assert.match(r.said, /teapot\.md: no --repo names it/);
  assert.match(r.said, /pan: no pan\.md/);
  assert.doesNotMatch(r.said, /cards\.md/);
});

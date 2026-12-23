import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { acceptanceOf, beyondFlaky, blankCode, countTests, failingTestFiles, gateScan, globToRegExp, isTestFile, ranZeroTests } from "./verify-brief.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "verify-brief.mjs");
const scratch = mkdtempSync(join(tmpdir(), "verify-brief-test-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

const git = (cwd, ...args) =>
  spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args], {
    cwd,
    encoding: "utf8",
  });

function repo(files = {}) {
  const dir = mkdtempSync(join(scratch, "repo-"));
  git(dir, "init", "-q", "-b", "main");
  writeFileSync(join(dir, "README.md"), "base\n");
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "base");
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "work");
  return dir;
}

function change(before, after) {
  const dir = mkdtempSync(join(scratch, "repo-"));
  git(dir, "init", "-q", "-b", "main");
  const write = (files) => {
    for (const [name, text] of Object.entries(files)) {
      if (text === null) rmSync(join(dir, name));
      else {
        mkdirSync(dirname(join(dir, name)), { recursive: true });
        writeFileSync(join(dir, name), text);
      }
    }
  };
  write({ "README.md": "base\n", ...before });
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "base");
  write(after);
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "work");
  return dir;
}

const twoCases = [
  'import { expect, it } from "vitest";',
  'it("adds", () => {',
  "  expect(1 + 1).toBe(2);",
  "});",
  'it("subtracts", () => {',
  "  expect(2 - 1).toBe(1);",
  "});",
  "",
].join("\n");

const verify = (dir, args = [], env = {}) => {
  const r = spawnSync(process.execPath, [script, dir, "HEAD~1", "--no-audit", "--log", join(dir, "..", `log-${Math.random()}`), ...args], {
    encoding: "utf8",
    env: { ...process.env, VERIFY_BRIEF_DENY: "", ...env },
  });
  return { code: r.status, out: r.stdout + r.stderr };
};
const lineOf = (out, name) => out.split("\n").find((l) => l.slice(6).startsWith(name)) ?? "";

describe("verify-brief", () => {
  it("passes a clean brief and prints one line per check", () => {
    const r = verify(repo({ "src/a.ts": "export const a = 1;\n" }), ["--gate", "true"]);
    assert.equal(r.code, 0, r.out);
    assert.match(lineOf(r.out, "gate"), /^\s+0\s/);
    assert.match(lineOf(r.out, "git status"), /clean/);
    assert.match(r.out, /^PASS/m);
    assert.ok(r.out.split("\n").length <= 16, r.out);
  });

  it("fails a failing gate and a missing gate is a skip", () => {
    assert.equal(verify(repo({ "a.txt": "x\n" }), ["--gate", "exit 3"]).code, 1);
    const r = verify(repo({ "a.txt": "x\n" }));
    assert.equal(r.code, 0, r.out);
    assert.match(lineOf(r.out, "gate"), /skip/);
  });

  it("reads the gate from package.json: check, else typecheck then test", () => {
    const pkg = (scripts) => JSON.stringify({ name: "x", private: true, scripts });
    const r = verify(repo({ "package.json": pkg({ typecheck: "node -e 0", test: "exit 4" }) }));
    assert.equal(r.code, 1);
    assert.match(lineOf(r.out, "typecheck"), /^\s+0\s/);
    assert.match(lineOf(r.out, "test"), /^\s+4\s/);
    const c = verify(repo({ "package.json": pkg({ check: "node -e 0", test: "exit 4" }) }));
    assert.equal(c.code, 0, c.out);
    assert.match(lineOf(c.out, "check"), /npm run check/);
  });

  it("fails a dirty tree", () => {
    const dir = repo({ "a.txt": "x\n" });
    writeFileSync(join(dir, "stray.txt"), "left behind\n");
    const r = verify(dir, ["--gate", "true"]);
    assert.equal(r.code, 1);
    assert.match(lineOf(r.out, "git status"), /stray\.txt/);
  });

  it("fails a tracked .env or node_modules, and passes .env.example", () => {
    assert.equal(verify(repo({ ".env.example": "PORT=\n" }), ["--gate", "true"]).code, 0);
    assert.match(lineOf(verify(repo({ "server/.env": "X=1\n" }), ["--gate", "true"]).out, "tracked"), /server\/\.env/);
    assert.equal(verify(repo({ "node_modules/x/index.js": "\n" }), ["--gate", "true"]).code, 1);
  });

  it("fails a machine path or a denied word the diff adds", () => {
    const homePath = ["", "home", "someone", "projects", "x"].join("/");
    const home = verify(repo({ "doc.md": `see ${homePath}\n` }), ["--gate", "true"]);
    assert.equal(home.code, 1);
    assert.match(lineOf(home.out, "diff grep"), /doc\.md:1/);
    const word = verify(repo({ "doc.md": "line one\nhosted at example-estate.test\n" }), ["--gate", "true"], {
      VERIFY_BRIEF_DENY: "example-estate.test",
    });
    assert.match(lineOf(word.out, "diff grep"), /doc\.md:2 \(denied word\)/);
    assert.equal(verify(repo({ "doc.md": "process.env and import.meta.env\n" }), ["--gate", "true"]).code, 0);
  });

  it("fails a changed path an --untouched glob names", () => {
    const dir = repo({ "agents/design-critic.md": "x\n", "src/a.ts": "\n" });
    const r = verify(dir, ["--gate", "true", "--untouched", "agents/design-*.md"]);
    assert.equal(r.code, 1);
    assert.match(lineOf(r.out, "untouched"), /design-critic/);
    assert.equal(verify(dir, ["--gate", "true", "--untouched", "corpus/todos/**"]).code, 0);
  });

  describe("the flaky list", () => {
    const LISTED = "# load-sensitive\nsrc/slow.test.ts :: true\n";
    const slow = "echo ' FAIL  src/slow.test.ts > renders'; exit 1";
    const runner = join(dirname(script), "..", "house-style", "bin", "check.mjs");
    /** A repo whose `npm run check` is house-style's own runner over these steps. */
    const checked = (steps, flaky = LISTED) => {
      const scripts = { check: `node "$CHECK_RUNNER" ${Object.keys(steps).join("+")}`, ...steps };
      const pkg = JSON.stringify({ name: "x", private: true, scripts });
      return repo({ ".flaky-tests": flaky, ".gitignore": "node_modules\n*.count\n", "package.json": pkg });
    };
    const check = (dir) => {
      const r = verify(dir, [], { CHECK_RUNNER: runner });
      return { code: r.code, line: lineOf(r.out, "check"), out: r.out };
    };

    it("passes a flaky test alone, when the second run passes", () => {
      const r = check(checked({ lint: "node -e 0", test: `test -f once.count && exit 0; touch once.count; ${slow}` }));
      assert.equal(r.code, 0, r.out);
      assert.match(r.line, /flaky, passed alone: src\/slow\.test\.ts; the second run passed/);
    });

    it("passes a flaky test alone, when it is all that fails in the second run", () => {
      const r = check(checked({ lint: "node -e 0", typecheck: "node -e 0", test: slow }));
      assert.equal(r.code, 0, r.out);
      assert.match(r.line, /the second run failed only there/);
    });

    for (const step of ["lint", "typecheck"]) {
      it(`fails a flaky test beside a failed ${step}`, () => {
        const r = check(checked({ [step]: "echo 'src/a.ts 1:1 error'; exit 1", test: slow }));
        assert.equal(r.code, 1, r.out);
        assert.match(r.line, new RegExp(`the second run failed too: ${step} failed`));
      });
    }

    it("fails a flaky test beside one that isn't listed", () => {
      const both = check(checked({ test: `echo ' FAIL  src/other.test.ts'; ${slow}` }));
      assert.equal(both.code, 1);
      assert.match(both.line, /failing: .*other\.test\.ts/);
      const far = check(checked({ test: `echo ' FAIL  src/other.test.ts'; seq 60; ${slow}` }));
      assert.equal(far.code, 1, "the runner prints 40 lines; its log has the rest");
      assert.match(far.line, /the second run failed too: failing: src\/other\.test\.ts/);
    });

    it("fails when the test doesn't pass alone, or the steps can't be read", () => {
      assert.equal(check(checked({ test: slow }, "src/slow.test.ts :: exit 1\n")).code, 1);
      const plain = verify(repo({ ".flaky-tests": LISTED }), ["--gate", slow]);
      assert.equal(plain.code, 1);
      assert.match(lineOf(plain.out, "gate"), /its steps can't be read/);
    });

    it("reads a step nobody reported, and a failure beside the tests, as a failure", () => {
      const listed = (f) => f === "src/slow.test.ts";
      const head = "check: lint, then test. Full output: node_modules/.cache/check/last.log";
      const tail = "--- test failed with exit 1. Its last lines:\n FAIL  src/slow.test.ts > renders";
      assert.equal(beyondFlaky(`${head}\nok   lint (0.1 s)\nFAIL test (2.0 s)\n\n${tail}\n`, listed), null);
      assert.equal(beyondFlaky(`${head}\nFAIL test (2.0 s)\n\n${tail}\n`, listed), "lint was not reported");
      assert.equal(beyondFlaky(`${head}\nok   lint (0.1 s)\nFAIL test (2.0 s)\n\n${tail}\nUnhandled Errors\n`, listed), "test failed");
    });
  });

  describe("test net", () => {
    const net = (before, after) => {
      const r = verify(change(before, after), ["--gate", "true"]);
      return { code: r.code, line: lineOf(r.out, "test net"), out: r.out };
    };

    it("fails a deleted test file", () => {
      const r = net({ "src/a.test.ts": twoCases }, { "src/a.test.ts": null });
      assert.equal(r.code, 1, r.out);
      assert.match(r.line, /^\s+1\s+test net\s+lost: src\/a\.test\.ts deleted/);
    });

    it("fails a test case removed", () => {
      const r = net({ "src/a.test.ts": twoCases }, { "src/a.test.ts": twoCases.split("it(\"subtracts\"")[0] });
      assert.equal(r.code, 1, r.out);
      assert.match(r.line, /src\/a\.test\.ts cases 2 -> 1/);
    });

    it("fails an assertion removed", () => {
      const r = net({ "src/a.test.ts": twoCases }, { "src/a.test.ts": twoCases.replace("  expect(2 - 1).toBe(1);\n", "") });
      assert.equal(r.code, 1, r.out);
      assert.match(r.line, /assertions 2 -> 1/);
      assert.doesNotMatch(r.line, /cases/);
    });

    it("fails an added skip", () => {
      const r = net({ "src/a.test.ts": twoCases }, { "src/a.test.ts": twoCases.replace('it("adds"', 'it.skip("adds"') });
      assert.equal(r.code, 1, r.out);
      assert.match(r.line, /\+1 skip/);
    });

    it("fails an added early exit", () => {
      const r = net({ "test/run.mjs": twoCases }, { "test/run.mjs": `process.exit(0);\n${twoCases}` });
      assert.equal(r.code, 1, r.out);
      assert.match(r.line, /test\/run\.mjs \+1 early exit/);
    });

    it("holds a renamed test file with the same cases", () => {
      const r = net({ "src/a.test.ts": twoCases }, { "src/a.test.ts": null, "src/sum.test.ts": twoCases });
      assert.equal(r.code, 0, r.out);
      assert.match(r.line, /held: 1 file; cases 2 -> 2, assertions 2 -> 2/);
    });

    it("holds a test file that grew", () => {
      const grown = `${twoCases}it("multiplies", () => {\n  expect(2 * 3).toBe(6);\n});\n`;
      const r = net({ "src/a.test.ts": twoCases }, { "src/a.test.ts": grown });
      assert.equal(r.code, 0, r.out);
      assert.match(r.line, /cases 2 -> 3, assertions 2 -> 3/);
    });

    it("skips when no test file changed", () => {
      const r = net({ "src/a.test.ts": twoCases, "src/a.ts": "export const a = 1;\n" }, { "src/a.ts": "export const a = 2;\n" });
      assert.equal(r.code, 0, r.out);
      assert.match(r.line, /skip\s+test net\s+no test file changed/);
    });

    it("does not count an expect( inside a string", () => {
      const swapped = twoCases.replace("  expect(2 - 1).toBe(1);", '  const note = "expect(2 - 1).toBe(1)";');
      const r = net({ "src/a.test.ts": twoCases }, { "src/a.test.ts": swapped });
      assert.equal(r.code, 1, r.out);
      assert.match(r.line, /assertions 2 -> 1/);
    });
  });

  it("refuses an unknown base", () => {
    const r = spawnSync(process.execPath, [script, repo(), "no-such-ref"], { encoding: "utf8" });
    assert.equal(r.status, 2);
  });
});

describe("npm audit", () => {
  // A stand-in npm: it prints the report.json of the folder it runs in, and a warning on stderr.
  const bin = join(scratch, "stand-in-bin");
  mkdirSync(bin);
  writeFileSync(
    join(bin, "npm"),
    '#!/bin/sh\necho "npm warn config {old}" >&2\n[ -f report.json ] || exit 1\ncat report.json\n',
  );
  chmodSync(join(bin, "npm"), 0o755);

  const report = (high) => JSON.stringify({ metadata: { vulnerabilities: { high, critical: 0 } } });
  const audit = (files) => {
    const dir = repo(files);
    const r = spawnSync(process.execPath, [script, dir, "HEAD~1", "--gate", "true", "--log", join(scratch, `log-${Math.random()}`)], {
      encoding: "utf8",
      env: { ...process.env, VERIFY_BRIEF_DENY: "", PATH: `${bin}:${process.env.PATH}` },
    });
    return { code: r.status, line: lineOf(r.stdout, "npm audit").trim() };
  };

  it("adds up every tracked lockfile and names the folders that fail", () => {
    const r = audit({
      "package-lock.json": "{}",
      "report.json": report(0),
      "server/package-lock.json": "{}",
      "server/report.json": report(2),
      "web/package-lock.json": "{}",
      "web/report.json": report(1),
      "test/fixtures/app/package-lock.json": "{}",
      "test/fixtures/app/report.json": report(7),
    });
    assert.equal(r.code, 1);
    assert.match(r.line, /^1  npm audit +3 high or critical \(--omit=dev\) in server, web$/);
  });

  it("skips, naming the lockfile that gave no report, unless another one already fails", () => {
    const silent = { "package-lock.json": "{}", "report.json": report(0), "server/package-lock.json": "{}" };
    const skipped = audit(silent);
    assert.equal(skipped.code, 0);
    assert.match(skipped.line, /^skip  npm audit +no report for server \(exit 1; offline\?\)$/);
    const failed = audit({ ...silent, "report.json": report(1) });
    assert.equal(failed.code, 1);
    assert.match(failed.line, /1 high or critical \(--omit=dev\) in the root; no report for server/);
  });

  it("prints what it printed before for one lockfile or none", () => {
    assert.match(
      audit({ "package-lock.json": "{}", "report.json": report(2) }).line,
      /^1  npm audit +2 high or critical \(--omit=dev\)$/,
    );
    assert.match(
      audit({ "package-lock.json": "{}", "report.json": report(0) }).line,
      /^0  npm audit +0 high or critical \(--omit=dev\)$/,
    );
    assert.match(audit({ "package-lock.json": "{}" }).line, /^skip  npm audit +no report \(exit 1; offline\?\)$/);
    assert.match(audit({ "a.txt": "a\n" }).line, /^skip  npm audit +no package-lock\.json$/);
  });
});

describe("--untouched", () => {
  it("fails a change under a bare folder name", () => {
    const r = verify(repo({ "hooks/stop.mjs": "export {};\n" }), ["--gate", "true", "--untouched", "hooks"]);
    assert.equal(r.code, 1, r.out);
    assert.match(lineOf(r.out, "untouched"), /touched: hooks\/stop\.mjs/);
  });

  it("refuses a brace and says to pass two patterns", () => {
    const r = verify(repo({ "a.txt": "a\n" }), ["--gate", "true", "--untouched", "{hooks,mods}"]);
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /pass two patterns/);
  });
});

describe("helpers", () => {
  it("globToRegExp", () => {
    assert.ok(globToRegExp("agents/design-*.md").test("agents/design-judge.md"));
    assert.ok(!globToRegExp("agents/design-*.md").test("agents/sub/design-judge.md"));
    assert.ok(globToRegExp("corpus/**").test("corpus/todos/a.md"));
    assert.ok(globToRegExp("**/package.json").test("package.json"));
    assert.ok(globToRegExp("**/package.json").test("a/b/package.json"));
    assert.ok(globToRegExp("skills/").test("skills/x/SKILL.md"));
    assert.ok(globToRegExp("hooks").test("hooks/stop.mjs"));
    assert.ok(globToRegExp("hooks").test("hooks"));
    assert.ok(!globToRegExp("hooks").test("hooks.md"));
    assert.ok(!globToRegExp("hooks").test("a/hooks/stop.mjs"));
  });

  it("isTestFile", () => {
    for (const p of ["a.test.ts", "web/b.spec.tsx", "e2e/flow-spec.js", "tests/helper.ts", "src/test/a.mjs", "__tests__/c.jsx"]) {
      assert.ok(isTestFile(p), p);
    }
    for (const p of ["src/latest.ts", "tests/data.json", "src/testing.ts", "docs/test.md"]) assert.ok(!isTestFile(p), p);
  });

  it("blankCode keeps the layout and blanks strings and comments", () => {
    const text = 'a("x") // expect(\n/* it( */ `t ${b}` \'y\'';
    const blank = blankCode(text);
    assert.equal(blank.length, text.length);
    assert.equal(blank.split("\n").length, 2);
    assert.doesNotMatch(blank, /expect|it\(|x|y/);
    assert.match(blank, /^a\(/);
  });

  it("blankCode keeps its place through nested templates and regular expressions", () => {
    const kept = (text) => blankCode(text).replace(/\s+/g, " ").trim();
    assert.equal(kept("a(`x ${b(`y ${c}`, { d: '}' })} z`); e()"), "a( b( c , { d: }) ); e()");
    assert.equal(kept('a(/["`\'/]+/g, 1); e("x")'), "a( , 1); e( )");
    assert.equal(kept("f = () => /'/.test(s); return /`/; e()"), "f = () => .test(s); return ; e()");
    assert.equal(kept("half = (a) / 2 + b / c; e('x')"), "half = (a) / 2 + b / c; e( )");
    assert.equal(kept("<p>it's {n}</p>; e('x')"), "<p>it's {n}</p>; e( )");
    assert.equal(kept("<b>x</b> {expect(1)}<br />"), "<b>x</b> {expect(1)}<br />");
  });

  it("countTests counts cases, assertions, skips and early exits", () => {
    const text = [
      'it("a", () => { expect(1).toBe(1); assert.strict.equal(1, 1); assert(true); });',
      'test.only("b", () => {});',
      'it.skip("c"); xit("d"); describe.skip("e"); test.todo("f");',
      'test("g", { skip: true }, () => {}); test("h", { skip: false }, () => {});',
      'const s = "expect(x)"; // assert(y)',
      "process.exit(0); process.exit(); process.exit(1); latest(); t.test();",
    ].join("\n");
    assert.deepEqual(countTests(text), { cases: 4, assertions: 3, skips: 5, exits: 2 });
  });

  it("countTests takes test.fail() and test.fail(condition) as notes on a test, not as cases", () => {
    const text = [
      'test("a", () => { test.fail(); });',
      'test("b", ({ browserName }) => { test.fail(browserName === "webkit", "why"); });',
      'test.fail(({ browserName }) => browserName === "webkit", "why");',
      'test.fail("c", async () => {}); it.fail(`d ${1}`, () => {}); test.fail(title, async () => {});',
    ].join("\n");
    assert.equal(countTests(text).cases, 5);
  });

  it("countTests counts .skip and .todo only on a test function or a test's context", () => {
    const tests = [
      'it.skip("a"); test.describe.skip("b", () => {}); suite.todo("c"); describe.concurrent.skip("d");',
      'test("e", (t) => { t.skip(); }); test("f", (ctx) => { ctx.skip(); }); test("g", function () { this.skip(); });',
      'context.skip("h"); test.extend({}).skip("i", () => {}); myTest.skip("j", () => {}); fixtures[0].skip();',
    ].join("\n");
    assert.equal(countTests(tests).skips, 11);
    const others = "rows.skip(3); db.users.find({}).skip(10); this.query.skip(1); page?.skip(n); list.todo(item);";
    assert.equal(countTests(others).skips, 0);
  });

  it("failingTestFiles reads vitest, jest and node --test output", () => {
    const out = [
      " FAIL  src/a.test.ts > suite > case",
      " ❯ web/src/b.test.tsx (3 tests | 1 failed)",
      "not ok 2 - hooks/hooks.test.mjs",
      "not ok 3 - does a thing",
      " ✓ src/ok.test.ts",
    ].join("\n");
    assert.deepEqual(failingTestFiles(out).sort(), ["hooks/hooks.test.mjs", "src/a.test.ts", "web/src/b.test.tsx"]);
  });
});

describe("gate scan", () => {
  const diff = (file, removed, added, start = 1) =>
    [`diff --git a/${file} b/${file}`, `--- a/${file}`, `+++ b/${file}`, `@@ -${start} +${start} @@`, ...removed.map((l) => `-${l}`), ...added.map((l) => `+${l}`)].join("\n");
  const scan = (d, entries = [], show = () => "") => gateScan(d, entries, show);

  it("names each kind of added line a builder uses to get past a check", () => {
    const d = [
      diff("src/a.ts", [], ["// eslint-disable-next-line no-console", "try { f(); } catch {}", 'throw new Error("not implemented");']),
      diff("src/b.ts", [], ['if (process.env.NODE_ENV === "test") return;', "/* istanbul ignore next */"], 10),
    ].join("\n");
    assert.deepEqual(scan(d), ["src/a.ts:1 suppression", "src/a.ts:2 empty catch", "src/a.ts:3 placeholder", "src/b.ts:10 env sniffing", "src/b.ts:11 suppression"]);
  });

  it("leaves markdown, test-file env reads and config files alone", () => {
    const d = [
      diff("corpus/todos/x.md", [], ["TODO: write this up", "eslint-disable is banned"]),
      diff("src/a.test.ts", [], ["process.env.CI = '1';"]),
      diff("playwright.config.ts", [], ["retries: process.env.CI ? 2 : 0,"]),
    ].join("\n");
    assert.deepEqual(scan(d), []);
  });

  it("flags a strict assertion swapped for a loose one, and a raised timeout", () => {
    const d = [
      diff("src/a.test.ts", ["  expect(total).toBe(3);"], ["  expect(total).toBeGreaterThan(0);"], 5),
      diff("vitest.config.ts", ["  testTimeout: 5_000,"], ["  testTimeout: 60_000,"], 7),
    ].join("\n");
    assert.deepEqual(scan(d), ["src/a.test.ts:5 looser assertion", "vitest.config.ts:7 timeout raised"]);
    assert.deepEqual(scan(diff("src/a.test.ts", ["  expect(a).toBe(1);"], ["  expect(a).toBe(2);"])), []);
  });

  it("flags a snapshot changed without its test, and an edited Acceptance", () => {
    assert.deepEqual(scan("", ["M\tsrc/__snapshots__/view.test.ts.snap"]), ["src/__snapshots__/view.test.ts.snap snapshot changed, src/view.test.ts not"]);
    assert.deepEqual(scan("", ["M\tsrc/__snapshots__/view.test.ts.snap", "M\tsrc/view.test.ts"]), []);
    const brief = (acc) => `# 07 A brief\n\n## Acceptance\n\n${acc}\n\n## Outcome\n\ndone\n`;
    const show = (side) => (side === "base" ? brief("- [ ] the page loads in 1 s") : brief("- [x] the page loads in 3 s"));
    assert.deepEqual(scan("", ["R100\tcorpus/briefs/todo/07-a.md\tcorpus/briefs/done/07-a.md"], show), ["corpus/briefs/done/07-a.md Acceptance edited"]);
    const ticked = (side) => (side === "base" ? brief("- [ ] the page loads in 1 s") : brief("- [x] the page loads in 1 s"));
    assert.deepEqual(scan("", ["R100\tcorpus/briefs/todo/07-a.md\tcorpus/briefs/done/07-a.md"], ticked), []);
  });

  it("reads the Acceptance section up to the next heading", () => {
    assert.equal(acceptanceOf("## Acceptance\n\n- a\n- b\n\n### detail\n\nc\n## Next\n\nz\n"), "- a - b ### detail c");
    assert.equal(acceptanceOf("# No section\n"), "");
  });

  it("spots a green run that ran no tests", () => {
    assert.ok(ranZeroTests("No test files found, exiting with code 0"));
    assert.ok(ranZeroTests("# tests 0\n# pass 0"));
    assert.ok(ranZeroTests("Tests:       0 total"));
    assert.ok(!ranZeroTests("# tests 12\n# pass 12"));
    assert.ok(!ranZeroTests(" Tests  10 passed (10)"));
  });

  it("prints a note line that does not fail the run", () => {
    const r = verify(repo({ "src/a.ts": "// eslint-disable-next-line\nexport const a = 1;\n" }), ["--gate", "true"]);
    assert.equal(r.code, 0, r.out);
    assert.match(lineOf(r.out, "gate scan"), /^note\s+gate scan\s+1 to read: src\/a\.ts:1 suppression/);
    const clean = verify(repo({ "src/a.ts": "export const a = 1;\n" }), ["--gate", "true"]);
    assert.match(lineOf(clean.out, "gate scan"), /nothing to read/);
    const zero = verify(repo({ "a.txt": "x\n" }), ["--gate", "echo '# tests 0'"]);
    assert.equal(zero.code, 0, zero.out);
    assert.match(lineOf(zero.out, "gate scan"), /gate passed with zero tests run/);
  });
});

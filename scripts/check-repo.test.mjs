import { strict as assert } from "node:assert";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { checkHygiene, checkRepo, git } from "./check-repo.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "check-repo.mjs");
const scratch = mkdtempSync(join(tmpdir(), "check-repo-test-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

const wiki = (summary, updated = "2026-12-01") => `---\nsummary: ${summary}\nupdated: ${updated}\n---\n\n# Page\n`;
const BASE = {
  ".claude-plugin/plugin.json": JSON.stringify({ name: "personal-skills", version: "1.0.0" }),
  "README.md": "# Lib\n\n**Status:** Personal library. Version 1.0.0, 2 skills.\n",
  "skills/alpha/SKILL.md": "---\nname: alpha\ndescription: Does alpha.\n---\n\n# Alpha\n\nSee [the guide](references/guide.md) and `references/guide.md`.\n",
  "skills/alpha/references/guide.md": "# Guide\n",
  "skills/upstream/SKILL.md": "---\nname: upstream\ndescription: Vendored.\n---\n\n# Upstream\n",
  "ATTRIBUTION.md": "# Attribution\n\n## Vendored, with upstream pins\n\n| Skill(s) | Upstream |\n|---|---|\n| `upstream` | x |\n\n## Influences\n",
  "house-style/package.json": JSON.stringify({ name: "house-style", version: "1.0.0", files: ["bin/", "eslint.config.js", "CHANGELOG.md"] }),
  "house-style/CHANGELOG.md": "# Changelog\n\n## 1.0.0 (2026-12-01)\n\nFirst.\n",
  "house-style/bin/check.mjs": "export {};\n",
  "house-style/eslint.config.js": "export default [];\n",
  "house-style/test/a.test.mjs": "export {};\n",
  "corpus/index.md": "# Index\n\n<!-- BEGIN CATALOG -->\n\n- [wiki/a.md](wiki/a.md) - What a is.\n\n<!-- END CATALOG -->\n",
  "corpus/wiki/a.md": wiki("What a is."),
  "corpus/briefs/done/01-first.md": "# 01\n\n## Outcome (2026-12-01)\n\nDone.\n",
  "corpus/briefs/superseded/02-second.md": "# 02\n\n> Superseded on 2026-12-01 by 03.\n",
  "corpus/briefs/todo/03-third.md": "# 03\n",
  "docs/README.md": "# Docs\n\n| [rules.md](rules.md) | rules |\n",
  "docs/rules.md": "# Rules\n\nRun `scripts/x.mjs`.\n",
  "scripts/x.mjs": "export {};\n",
  "evals/README.md": "# Evals\n\n| Eval | Q | Cases | Folder |\n|---|---|---|---|\n| numbering | q | 2 | [numbering](numbering/README.md) |\n",
  "evals/numbering/cases.json": JSON.stringify({ cases: [{ id: "a" }, { id: "b" }] }),
  "evals/numbering/README.md": "# n\n",
};

function repo(files = BASE) {
  const dir = mkdtempSync(join(scratch, "repo-"));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  const g = (...a) => execFileSync("git", a, { cwd: dir, stdio: "ignore" });
  g("init", "-q", "-b", "main");
  g("add", "-A");
  g("-c", "user.name=t", "-c", "user.email=t@example.org", "commit", "-q", "-m", "base");
  return dir;
}
const put = (dir, name, text) => {
  mkdirSync(dirname(join(dir, name)), { recursive: true });
  writeFileSync(join(dir, name), text);
};
const run = (dir) => checkRepo(dir, { env: {}, today: "2026-12-21" });
const problems = (r) => r.sections.flatMap(([name, p]) => p.map((x) => `${name}: ${x}`));
function fails(dir, re) {
  const r = run(dir);
  assert.equal(r.code, 1, "expected a finding");
  assert.ok(problems(r).some((p) => re.test(p)), `no finding matched ${re}:\n${problems(r).join("\n")}`);
}

describe("check-repo", () => {
  it("passes on a clean tree", () => {
    const r = run(repo());
    assert.deepEqual(problems(r), []);
    assert.equal(r.code, 0);
  });

  describe("versions", () => {
    it("fails a skill change without a plugin bump, and passes once bumped", () => {
      const dir = repo();
      put(dir, "skills/alpha/SKILL.md", BASE["skills/alpha/SKILL.md"] + "\nOne more rule.\n");
      fails(dir, /versions: .*skills\/alpha\/SKILL\.md changed.*still 1\.0\.0/);
      put(dir, ".claude-plugin/plugin.json", JSON.stringify({ name: "personal-skills", version: "1.1.0" }));
      assert.deepEqual(problems(run(dir)).filter((p) => p.startsWith("versions")), []);
    });

    it("fails a new untracked hook without a bump", () => {
      const dir = repo();
      put(dir, "hooks/new.mjs", "export {};\n");
      fails(dir, /versions: hooks\/new\.mjs changed/);
    });

    it("fails a shipped house-style change without a house-style bump, but not a test change", () => {
      const dir = repo();
      put(dir, "house-style/test/a.test.mjs", "export const x = 1;\n");
      assert.equal(run(dir).code, 0);
      put(dir, "house-style/bin/check.mjs", "export const y = 2;\n");
      fails(dir, /versions: house-style\/bin\/check\.mjs ships to every repo.*still 1\.0\.0/);
    });

    it("fails when the changelog's newest section is not the package version", () => {
      const dir = repo();
      put(dir, "house-style/package.json", JSON.stringify({ name: "house-style", version: "1.1.0", files: ["bin/"] }));
      fails(dir, /CHANGELOG\.md: the newest section is "## 1\.0\.0/);
    });
  });

  describe("corpus", () => {
    it("fails a third frontmatter key, a bad date and a future date", () => {
      const dir = repo();
      put(dir, "corpus/wiki/a.md", "---\nsummary: What a is.\nupdated: 2026-12-01\ntags: x\n---\n");
      fails(dir, /exactly summary and updated/);
      put(dir, "corpus/wiki/a.md", wiki("What a is.", "Dec 1"));
      fails(dir, /not a YYYY-MM-DD date/);
      put(dir, "corpus/wiki/a.md", wiki("What a is.", "2027-01-01"));
      fails(dir, /after today/);
    });

    it("fails a catalog that no longer matches the summaries", () => {
      const dir = repo();
      put(dir, "corpus/wiki/a.md", wiki("What a is now."));
      fails(dir, /corpus\/index\.md: the catalog differs.*lint\.sh --index/);
    });

    it("fails an edited done brief and a moved one", () => {
      const dir = repo();
      put(dir, "corpus/briefs/done/01-first.md", BASE["corpus/briefs/done/01-first.md"] + "A later note.\n");
      fails(dir, /done\/01-first\.md: changed since .*is final/);
      const moved = repo();
      renameSync(join(moved, "corpus/briefs/done/01-first.md"), join(moved, "corpus/briefs/todo/01-first.md"));
      fails(moved, /done\/01-first\.md: a done brief stays where it is/);
    });

    it("fails a skipped or reused brief number and a bad name, and passes the next one", () => {
      const dir = repo();
      put(dir, "corpus/briefs/todo/04-fourth.md", "# 04\n");
      assert.deepEqual(problems(run(dir)), []);
      put(dir, "corpus/briefs/todo/06-sixth.md", "# 06\n");
      fails(dir, /new brief number 06, but the next is 05/);
      const named = repo();
      put(named, "corpus/briefs/todo/04_Fourth.md", "# 04\n");
      fails(named, /NN-lowercase-slug\.md/);
    });

    it("passes a brief moved from todo to done with its outcome, and fails one without", () => {
      const dir = repo();
      renameSync(join(dir, "corpus/briefs/todo/03-third.md"), join(dir, "corpus/briefs/done/03-third.md"));
      fails(dir, /done\/03-third\.md: a done brief carries its "## Outcome/);
      put(dir, "corpus/briefs/done/03-third.md", "# 03\n\n## Outcome (2026-12-21)\n\nDone.\n");
      assert.deepEqual(problems(run(dir)), []);
    });

    it("fails a superseded brief without its note, and a wikilink", () => {
      const dir = repo();
      put(dir, "corpus/briefs/superseded/02-second.md", "# 02\n\nNo note.\n");
      fails(dir, /opens with a "> Superseded/);
      const wl = repo();
      put(wl, "corpus/log.md", "# Log\n\nSee [[overview]].\n");
      fails(wl, /corpus\/log\.md:3: a wikilink/);
    });
  });

  describe("hygiene", () => {
    it("reads a diff over 1 MiB", () => {
      const dir = repo();
      const path = ["", "home", "someone", "app"].join("/") + "/x";
      put(dir, "big.txt", `${"a line of padding\n".repeat(70_000)}${path}\n`);
      git(dir, ["add", "big.txt"]);
      fails(dir, /^hygiene: big\.txt:70001: adds a home path/);
    });

    it("fails when the diff can't be read", () => {
      const out = checkHygiene(repo(), "no-such-ref", [], {});
      assert.match(out.join("\n"), /the diff since no-such-ref can't be read/);
    });

    it("fails a secret anywhere, even committed at the base", () => {
      const dir = repo({ ...BASE, "notes.txt": `token ghp_${"a".repeat(36)}\n` });
      fails(dir, /notes\.txt:1: looks like a GitHub token/);
    });

    it("fails a machine path or a denied word added since the base, not one already there", () => {
      const dir = repo({ ...BASE, "docs/rules.md": "# Rules\n\nNot `~/projects/x` like this.\n" });
      assert.equal(run(dir).code, 0);
      put(dir, "skills/alpha/references/guide.md", "# Guide\n\nOpen /home/someone/work/repo.\n");
      put(dir, ".claude-plugin/plugin.json", JSON.stringify({ name: "personal-skills", version: "1.0.1" }));
      fails(dir, /guide\.md:3: adds a home path/);
      const word = repo();
      put(word, "docs/rules.md", "# Rules\n\nAsk Zebulon.\n");
      const r = checkRepo(word, { env: { VERIFY_BRIEF_DENY: "zebulon" }, today: "2026-12-21" });
      assert.ok(problems(r).some((p) => /docs\/rules\.md:3: adds a denied word/.test(p)), problems(r).join("\n"));
    });
  });

  describe("links", () => {
    it("fails a dead relative link, a missing reference and a missing repo path", () => {
      const dir = repo();
      put(dir, "skills/alpha/SKILL.md", BASE["skills/alpha/SKILL.md"] + "\nAlso [gone](references/gone.md) and `references/lost.md`.\n");
      put(dir, ".claude-plugin/plugin.json", JSON.stringify({ name: "personal-skills", version: "1.0.1" }));
      fails(dir, /links: skills\/alpha\/SKILL\.md:\d+: the link references\/gone\.md leads nowhere/);
      fails(dir, /points at references\/lost\.md/);
      const path = repo();
      put(path, "docs/rules.md", "# Rules\n\nRun `scripts/missing.mjs`.\n");
      fails(path, /docs\/rules\.md:3: names scripts\/missing\.mjs/);
    });

    it("accepts a reference of another skill named on the line, and links inside code", () => {
      const dir = repo({
        ...BASE,
        "skills/beta/SKILL.md": "---\nname: beta\ndescription: b\n---\n\nThe alpha skill's `references/guide.md`.\n\n```md\n[x](nowhere.md)\n```\n",
        "README.md": "# Lib\n\n**Status:** Personal library. Version 1.0.0, 3 skills.\n",
      });
      assert.deepEqual(problems(run(dir)), []);
    });
  });

  describe("drift", () => {
    it("fails a wrong skill count, a wrong eval count and an unindexed docs page", () => {
      const dir = repo();
      put(dir, "README.md", "# Lib\n\n**Status:** Personal library. Version 1.0.0, 3 skills.\n");
      fails(dir, /Status line says 3 skills; skills\/ has 2/);
      const ev = repo();
      put(ev, "evals/numbering/cases.json", JSON.stringify({ cases: [{ id: "a" }] }));
      fails(ev, /numbering row says 2 cases; .* has 1/);
      const docs = repo();
      put(docs, "docs/extra.md", "# Extra\n");
      fails(docs, /docs\/extra\.md is not in the index table/);
    });
  });

  it("fails a vendored file edited without ATTRIBUTION.md, and passes with it", () => {
    const dir = repo();
    put(dir, "skills/upstream/SKILL.md", BASE["skills/upstream/SKILL.md"] + "A local line.\n");
    put(dir, ".claude-plugin/plugin.json", JSON.stringify({ name: "personal-skills", version: "1.0.1" }));
    fails(dir, /vendored: skills\/upstream\/SKILL\.md: vendored, and changed without ATTRIBUTION\.md/);
    put(dir, "ATTRIBUTION.md", BASE["ATTRIBUTION.md"] + "\nLocal line in upstream/SKILL.md: why.\n");
    assert.deepEqual(problems(run(dir)), []);
  });

  it("fails a CI workflow", () => {
    const dir = repo();
    put(dir, ".github/workflows/ci.yml", "on: push\n");
    fails(dir, /policy: \.github\/workflows\/: this repo has no CI/);
  });

  it("the CLI exits 1 with FAIL lines, and 2 on a bad --base", () => {
    const dir = repo();
    put(dir, "README.md", "# Lib\n\n**Status:** Personal library. Version 1.0.0, 9 skills.\n");
    const r = spawnSync(process.execPath, [script, dir], { encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /^FAIL {2}drift: README\.md/m);
    assert.equal(spawnSync(process.execPath, [script, "--base", "nope", dir], { encoding: "utf8" }).status, 2);
  });
});

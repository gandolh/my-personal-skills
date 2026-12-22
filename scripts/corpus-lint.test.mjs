import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

test("a finished brief's link may outlive its file; a typo or another page's dead link still fails", () => {
  const root = mkdtempSync(join(tmpdir(), "corpus-lint-"));
  try {
    const put = (p, text) => {
      mkdirSync(dirname(join(root, p)), { recursive: true });
      writeFileSync(join(root, p), text);
    };
    const git = (...args) => {
      const r = spawnSync("git", ["-C", root, "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args], { encoding: "utf8" });
      assert.equal(r.status, 0, r.stderr);
    };
    const link = "[rules](../../../docs/rules.md) and [typo](../../../docs/rulez.md)\n";
    put("docs/rules.md", "# Rules\n");
    put("corpus/briefs/done/01-a.md", link);
    put("corpus/briefs/superseded/02-b.md", link);
    put("corpus/briefs/todo/03-c.md", link);
    put("corpus/index.md", "[rules](../docs/rules.md)\n");
    copyFileSync(resolve(here, "..", "corpus", "lint.sh"), join(root, "corpus", "lint.sh"));
    git("init", "-q");
    git("add", "-A");
    git("commit", "-qm", "base");
    rmSync(join(root, "docs/rules.md"));

    const out = spawnSync("bash", [join(root, "corpus", "lint.sh")], { encoding: "utf8" }).stdout;
    const broken = out.split("\n").flatMap((l) => l.match(/FAIL {2}corpus\/(\S+): broken link -> \S*\/(\S+)$/)?.slice(1).join(" ") ?? []);
    assert.deepEqual(broken.sort(), [
      "briefs/done/01-a.md rulez.md",
      "briefs/superseded/02-b.md rulez.md",
      "briefs/todo/03-c.md rules.md",
      "briefs/todo/03-c.md rulez.md",
      "index.md rules.md",
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

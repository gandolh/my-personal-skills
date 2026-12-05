import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { checkVersions } from "./check-version.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "check-version.mjs");
const scratch = mkdtempSync(join(tmpdir(), "check-version-test-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

function tree({ plugin = "1.2.0", meta = plugin, entry = plugin, readme = plugin, history = plugin, omit = [] } = {}) {
  const dir = mkdtempSync(join(scratch, "repo-"));
  const files = {
    ".claude-plugin/plugin.json": JSON.stringify({ name: "personal-skills", version: plugin }),
    ".claude-plugin/marketplace.json": JSON.stringify({
      name: "personal-skills-marketplace",
      metadata: { version: meta },
      plugins: [{ name: "personal-skills", source: "./", version: entry }],
    }),
    "README.md": `# Title\n\n**Status:** Personal library. Version ${readme}, 34 skills.\n`,
    "docs/history.md": `# History\n\nv1.0.0 the first.\n\nv${history} the latest.\n`,
  };
  for (const [name, text] of Object.entries(files)) {
    if (omit.includes(name)) continue;
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return dir;
}

describe("checkVersions", () => {
  it("passes when all five places agree", () => {
    const r = checkVersions(tree());
    assert.equal(r.code, 0);
    assert.match(r.lines.join("\n"), /version 1\.2\.0 in all five places/);
  });

  it("fails when the README is behind", () => {
    const r = checkVersions(tree({ readme: "1.1.0" }));
    assert.equal(r.code, 1);
    assert.deepEqual(r.lines, ["DIFFERS  README.md Status line is 1.1.0; .claude-plugin/plugin.json is 1.2.0"]);
  });

  it("fails when one of the two marketplace versions is behind", () => {
    const r = checkVersions(tree({ entry: "1.1.0" }));
    assert.equal(r.code, 1);
    assert.equal(r.lines.length, 1);
    assert.match(r.lines[0], /plugins\[personal-skills\]\.version is 1\.1\.0/);
  });

  it("fails when the history has no paragraph for the version", () => {
    const r = checkVersions(tree({ history: "1.1.0" }));
    assert.equal(r.code, 1);
    assert.deepEqual(r.lines, ['DIFFERS  docs/history.md has no paragraph starting "v1.2.0 "']);
  });

  it("passes on a patch version that agrees", () => {
    const r = checkVersions(tree({ plugin: "1.2.1" }));
    assert.equal(r.code, 0);
    assert.match(r.lines[0], /version 1\.2\.1/);
  });

  it("exits 2 when marketplace.json is missing", () => {
    const r = checkVersions(tree({ omit: [".claude-plugin/marketplace.json"] }));
    assert.equal(r.code, 2);
    assert.deepEqual(r.lines, ["MISSING  .claude-plugin/marketplace.json: the file is missing"]);
  });

  it("exits 2 from the command line too, and prints the line", () => {
    const r = spawnSync(process.execPath, [script, tree({ omit: [".claude-plugin/marketplace.json"] })], {
      encoding: "utf8",
    });
    assert.equal(r.status, 2);
    assert.match(r.stdout, /MISSING {2}\.claude-plugin\/marketplace\.json/);
  });
});

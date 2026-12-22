import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const script = join(dirname(fileURLToPath(import.meta.url)), "check-skills.mjs");
const scratch = mkdtempSync(join(tmpdir(), "check-skills-test-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

function skills(bodyLines, { vendored = false } = {}) {
  const dir = mkdtempSync(join(scratch, "skills-"));
  mkdirSync(join(dir, "big"));
  const body = Array.from({ length: bodyLines }, (_, i) => `line ${i}`).join("\n");
  writeFileSync(join(dir, "big", "SKILL.md"), `---\nname: big\ndescription: A skill for the line limit.\n---\n${body}\n`);
  const attribution = join(dir, "ATTRIBUTION.md");
  writeFileSync(attribution, vendored ? "## Vendored, with upstream pins\n\n| Skill(s) | Upstream |\n|---|---|\n| `big` | x |\n" : "# none\n");
  return spawnSync(process.execPath, [script, dir, attribution], { encoding: "utf8" });
}

describe("check-skills line limit", () => {
  it("passes a first-party SKILL.md of 300 lines", () => {
    assert.equal(skills(295).status, 0);
  });

  it("fails a first-party SKILL.md past 300 lines and names the fix", () => {
    const r = skills(301);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /SKILL\.md is 30\d lines, the limit is 300: move templates/);
  });

  it("only warns on a vendored one", () => {
    const r = skills(400, { vendored: true });
    assert.equal(r.status, 0);
    assert.match(r.stdout, /WARN {2}big \(vendored/);
  });
});

import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { nodeProblem, nodeStep, testFiles } from "./check.mjs";

describe("check", () => {
  it("accepts the pinned Node and a later one on the same major", () => {
    assert.equal(nodeProblem("26.15.0", "26.15.0"), null);
    assert.equal(nodeProblem("26.16.1", "26.15.0\n"), null);
    assert.equal(nodeProblem("26.15.3", "v26.15.0"), null);
  });

  it("names the fix for an older Node or another major", () => {
    assert.match(nodeProblem("22.23.5", "26.15.0"), /Node 22\.23\.5 runs here; \.nvmrc pins 26\.15\.0.*nvm use/);
    assert.match(nodeProblem("26.14.9", "26.15.0"), /pins 26\.15\.0/);
    assert.match(nodeProblem("27.0.0", "26.15.0"), /pins 26\.15\.0/);
  });

  it("fails the full check on another Node, and only warns in the fast one, which runs no tests", () => {
    assert.equal(nodeStep("22.23.5", "26.15.0", false).ok, false);
    const fast = nodeStep("22.23.5", "26.15.0", true);
    assert.equal(fast.ok, true);
    assert.equal(fast.warn, true);
    assert.match(fast.out, /pins 26\.15\.0/);
    assert.deepEqual(nodeStep("26.15.0", "26.15.0", true), { ok: true, out: "" });
  });

  it("runs every first-party test file, and none that is vendored, house-style's or a fixture", () => {
    const files = testFiles(process.cwd(), [
      "scripts/a.test.mjs",
      "hooks/hooks.test.mjs",
      "skills/stocktake/scripts/measure.test.mjs",
      "skills/hallmark/scripts/theme.test.mjs",
      "house-style/test/rules.test.mjs",
      "skills/hallmark/scripts/fixtures/imagegen/imagegen.test.mjs",
      "test/skill-code/skill-code.test.mjs",
      "skills/corpus-docs-site/references/domutils-compat/test/compat.test.js",
      "skills/hallmark/scripts/theme.test.js",
      "mods/session-panel/hooks/common/format.test.ts",
      "scripts/check.mjs",
    ]);
    assert.deepEqual(files, [
      "scripts/a.test.mjs",
      "hooks/hooks.test.mjs",
      "skills/stocktake/scripts/measure.test.mjs",
      "test/skill-code/skill-code.test.mjs",
      "skills/corpus-docs-site/references/domutils-compat/test/compat.test.js",
    ]);
  });
});

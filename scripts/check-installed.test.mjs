import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), "check-installed-test-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

/** A library at 0.107.2: the script as it is, beside a plugin.json of its own. */
const library = join(scratch, "library");
mkdirSync(join(library, "scripts"), { recursive: true });
mkdirSync(join(library, ".claude-plugin"));
copyFileSync(join(here, "check-installed.mjs"), join(library, "scripts", "check-installed.mjs"));
writeFileSync(join(library, ".claude-plugin", "plugin.json"), JSON.stringify({ name: "personal-skills", version: "0.107.2" }));

/** Runs the check against a Claude Code folder that holds `record`, or no record at all. */
function check(record) {
  const config = mkdtempSync(join(scratch, "config-"));
  if (record !== undefined) {
    mkdirSync(join(config, "plugins"));
    writeFileSync(join(config, "plugins", "installed_plugins.json"), typeof record === "string" ? record : JSON.stringify(record));
  }
  const r = spawnSync(process.execPath, [join(library, "scripts", "check-installed.mjs")], {
    encoding: "utf8",
    env: { ...process.env, CLAUDE_CONFIG_DIR: config, HOME: join(scratch, "no-home") },
  });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

const installed = (...versions) => ({
  version: 2,
  plugins: {
    "another@some-marketplace": [{ scope: "user", version: "0.1.0" }],
    "personal-skills@some-marketplace": versions.map((version) => ({ scope: "user", version })),
  },
});

describe("check-installed", () => {
  it("prints both versions and exits 1 when the installed plugin is older", () => {
    const r = check(installed("0.100.2"));
    assert.equal(r.out, "personal-skills: 0.100.2 installed, 0.107.2 in the library\n");
    assert.equal(r.code, 1, r.err);
  });

  it("compares numbers, not text: 0.99.0 is older than 0.107.2, and 0.107.10 is not", () => {
    assert.equal(check(installed("0.99.0")).code, 1);
    assert.equal(check(installed("0.107.10")).code, 0);
  });

  it("exits 0 when the two are level", () => {
    const r = check(installed("0.107.2"));
    assert.equal(r.out, "personal-skills: 0.107.2 installed, 0.107.2 in the library\n");
    assert.equal(r.code, 0);
  });

  it("goes by the oldest when the plugin is installed for more than one scope", () => {
    const r = check(installed("0.107.2", "0.100.2"));
    assert.match(r.out, /^personal-skills: 0\.100\.2 installed/);
    assert.equal(r.code, 1);
  });

  it("exits 0 and says so when no record names the plugin, whatever else is installed", () => {
    assert.equal(check(installed()).code, 0);
    const r = check({ version: 2, plugins: { "personal-skills-extra@some-marketplace": [{ version: "0.1.0" }] } });
    assert.match(r.out, /^personal-skills: not installed from a marketplace/);
    assert.equal(r.code, 0);
  });

  it("exits 2 when the record is missing, isn't JSON, or has a shape or a version it doesn't know", () => {
    for (const record of [undefined, "{ half a rec", { version: 9 }, installed("unknown")]) {
      const r = check(record);
      assert.equal(r.code, 2, JSON.stringify(record));
      assert.equal(r.out, "");
      assert.match(r.err, /^personal-skills: can't read the record of installed plugins/);
      assert.equal(r.err.trimEnd().split("\n").length, 1);
    }
  });
});

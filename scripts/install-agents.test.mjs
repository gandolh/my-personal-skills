import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { WORKFLOW_AGENTS } from "./install-agents.mjs";

const pluginDir = join(dirname(fileURLToPath(import.meta.url)), "..");

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, "install-agents.mjs");
const scratch = mkdtempSync(join(tmpdir(), "install-agents-test-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

const install = (...args) => {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
};

describe("install-agents", () => {
  it("reads the sources from agent-sources/, which the plugin does not register", () => {
    const registered = JSON.parse(readFileSync(join(pluginDir, ".claude-plugin", "plugin.json"), "utf8")).agents;
    for (const name of WORKFLOW_AGENTS) {
      assert.ok(existsSync(join(pluginDir, "agent-sources", `${name}.md`)), name);
      assert.ok(!existsSync(join(pluginDir, "agents", `${name}.md`)), `${name} is also in agents/`);
      assert.ok(!registered.some((p) => p.endsWith(`/${name}.md`)), `${name} is registered`);
    }
  });

  it("writes nothing on --dry-run", () => {
    const target = mkdtempSync(join(scratch, "dry-"));
    const r = install("--dry-run", "--target", target);
    assert.equal(r.code, 0, r.out);
    assert.equal(r.out.match(/^dry-run write/gm).length, WORKFLOW_AGENTS.length + 1);
    assert.deepEqual(readdirSync(target), []);
  });

  it("--check exits 1 and names an older agent, a missing one and one it didn't write, and changes nothing", () => {
    const target = mkdtempSync(join(scratch, "check-"));
    assert.equal(install("--target", target).code, 0);
    const files = () => Object.fromEntries(readdirSync(target, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
      .map((e) => [join(e.parentPath, e.name), readFileSync(join(e.parentPath, e.name), "utf8")]));
    const level = files();
    const same = install("--check", "--target", target);
    assert.equal(same.code, 0, same.out);
    assert.deepEqual(files(), level);

    const builder = join(target, "agents", "brief-builder.md");
    writeFileSync(builder, level[builder].replace("# Brief builder", "# An older builder"));
    const older = files();
    const r = install("--check", "--target", target);
    assert.equal(r.code, 1);
    assert.match(r.out, /update .*brief-builder\.md/);
    assert.equal(r.out.match(/ same /g).length, WORKFLOW_AGENTS.length);
    assert.equal(r.out, install("--dry-run", "--target", target).out);
    assert.deepEqual(files(), older);

    writeFileSync(builder, "---\nname: brief-builder\n---\nmine\n");
    const foreign = install("--check", "--target", target);
    assert.equal(foreign.code, 1);
    assert.match(foreign.out, /keep .*brief-builder\.md/);

    rmSync(builder);
    const missing = install("--check", "--target", target);
    assert.equal(missing.code, 1);
    assert.match(missing.out, /write .*brief-builder\.md/);
    assert.ok(!existsSync(builder));
  });

  it("installs the agents with the guard's absolute path, and a second run changes nothing", () => {
    const target = mkdtempSync(join(scratch, "real-"));
    assert.equal(install("--target", target).code, 0);
    const guard = join(target, "hooks", "personal-skills", "agent-guard.mjs");
    assert.equal(readFileSync(guard, "utf8"), readFileSync(join(here, "..", "hooks", "agent-guard.mjs"), "utf8"));
    const first = {};
    for (const name of WORKFLOW_AGENTS) {
      const text = readFileSync(join(target, "agents", `${name}.md`), "utf8");
      first[name] = text;
      assert.ok(text.startsWith("---\n# Installed by personal-skills"), name);
      assert.ok(!text.includes("CLAUDE_PLUGIN_ROOT"), name);
      assert.ok(text.includes(`command: 'node "${guard}" `), name);
      assert.match(text, new RegExp(`^name: ${name}$`, "m"));
    }
    const again = install("--target", target);
    assert.equal(again.code, 0);
    assert.equal(again.out.match(/^same /gm).length, WORKFLOW_AGENTS.length + 1);
    for (const name of WORKFLOW_AGENTS) assert.equal(readFileSync(join(target, "agents", `${name}.md`), "utf8"), first[name]);
  });

  it("the installed guard blocks a push from the installed path", () => {
    const target = mkdtempSync(join(scratch, "e2e-"));
    install("--target", target);
    const text = readFileSync(join(target, "agents", "brief-builder.md"), "utf8");
    const hookCommand = /^ {10}command: '(.*)'$/m.exec(text)[1];
    const run = (command) =>
      spawnSync("bash", ["-c", hookCommand], {
        input: JSON.stringify({ agent_id: "t", cwd: scratch, tool_name: "Bash", tool_input: { command } }),
        encoding: "utf8",
        env: { ...process.env, AGENT_GUARD_STATE: join(scratch, "state") },
      }).status;
    assert.equal(run("git push"), 2);
    assert.equal(run("git status"), 0);
  });

  it("the installed builder says where the library's skills are, and can read one from outside its repo", () => {
    const target = mkdtempSync(join(scratch, "skills-"));
    install("--target", target);
    const text = readFileSync(join(target, "agents", "brief-builder.md"), "utf8");
    const skills = /`([^`]+)\/<name>\/SKILL\.md`/.exec(text)?.[1];
    assert.equal(skills, join(pluginDir, "skills"));
    const skill = join(skills, "unslop", "SKILL.md");
    assert.ok(existsSync(skill));

    const hookCommand = /^ {10}command: '(.*)'$/m.exec(text)[1];
    const repo = mkdtempSync(join(scratch, "repo-"));
    mkdirSync(join(repo, ".git"));
    const run = (tool_name, tool_input) =>
      spawnSync("bash", ["-c", hookCommand], {
        input: JSON.stringify({ agent_id: "t", cwd: repo, tool_name, tool_input }),
        encoding: "utf8",
        env: { ...process.env, AGENT_GUARD_STATE: join(scratch, "state") },
      }).status;
    assert.equal(run("Read", { file_path: skill }), 0);
    assert.equal(run("Bash", { command: `sed -n 1,80p ${skill}` }), 0);
    assert.equal(run("Read", { file_path: join(target, "brief-run.md") }), 0);
    assert.equal(run("Read", { file_path: join(target, ".env") }), 2);
  });

  it("the installed brief-writer can write a brief and nothing beside corpus/", () => {
    const target = mkdtempSync(join(scratch, "writer-"));
    install("--target", target);
    const text = readFileSync(join(target, "agents", "brief-writer.md"), "utf8");
    const hookCommand = /^ {10}command: '(.*)'$/m.exec(text)[1];
    const repo = mkdtempSync(join(scratch, "repo-"));
    mkdirSync(join(repo, ".git"));
    const write = (file_path) =>
      spawnSync("bash", ["-c", hookCommand], {
        input: JSON.stringify({ agent_id: "t", cwd: repo, tool_name: "Write", tool_input: { file_path, content: "x" } }),
        encoding: "utf8",
        env: { ...process.env, AGENT_GUARD_STATE: join(scratch, "state") },
      }).status;
    assert.equal(write("corpus/briefs/todo/07-x.md"), 0);
    assert.equal(write("src/a.ts"), 2);
  });

  it("the installed code-finder can read the repo and can change nothing in it", () => {
    const target = mkdtempSync(join(scratch, "finder-"));
    install("--target", target);
    const text = readFileSync(join(target, "agents", "code-finder.md"), "utf8");
    const hookCommand = /^ {10}command: '(.*)'$/m.exec(text)[1];
    const run = (tool_name, tool_input) =>
      spawnSync("bash", ["-c", hookCommand], {
        input: JSON.stringify({ agent_id: "t", cwd: scratch, tool_name, tool_input }),
        encoding: "utf8",
        env: { ...process.env, AGENT_GUARD_STATE: join(scratch, "state") },
      }).status;
    assert.equal(run("Bash", { command: "git log --oneline -5" }), 0);
    assert.equal(run("Edit", { file_path: "src/a.ts" }), 2);
    assert.equal(run("Bash", { command: "echo x > src/a.ts" }), 2);
    assert.equal(run("Bash", { command: "git commit -am x" }), 2);
  });

  it("the installed proposal-drawer can sketch in a marked scratch folder, and can change or commit nothing in a checkout", () => {
    const target = mkdtempSync(join(scratch, "drawer-"));
    install("--target", target);
    const text = readFileSync(join(target, "agents", "proposal-drawer.md"), "utf8");
    const matcher = new RegExp(`^(?:${/^ {4}- matcher: "(.*)"$/m.exec(text)[1]})$`);
    const hookCommand = /^ {10}command: '(.*)'$/m.exec(text)[1];
    const copy = join(mkdtempSync(join(scratch, "marked-")), "bakery-12", "new");
    mkdirSync(copy, { recursive: true });
    writeFileSync(join(copy, "..", "..", ".screen-capturer-out"), "");
    const repo = mkdtempSync(join(scratch, "repo-"));
    mkdirSync(join(repo, ".git"));
    // Claude Code runs the hook only for a tool that the matcher names.
    const run = (cwd, tool_name, tool_input) => {
      if (!matcher.test(tool_name)) return { status: 0, stderr: "" };
      return spawnSync("bash", ["-c", hookCommand], {
        input: JSON.stringify({ agent_id: "t", cwd, tool_name, tool_input }),
        encoding: "utf8",
        env: { ...process.env, AGENT_GUARD_STATE: join(scratch, "state") },
      });
    };
    for (const tool of ["Write", "Edit"]) {
      assert.equal(run(copy, tool, { file_path: join(copy, "src", "a.css") }).status, 0, tool);
      const refused = run(repo, tool, { file_path: join(repo, "src", "a.css") });
      assert.equal(refused.status, 2, tool);
      assert.match(refused.stderr, /git checkout/, tool);
    }
    const commit = run(repo, "Bash", { command: "git commit -am x" });
    assert.equal(commit.status, 2);
    assert.match(commit.stderr, /git commit changes a checkout/);
  });

  it("keeps an agent file it didn't write unless --force", () => {
    const target = mkdtempSync(join(scratch, "foreign-"));
    mkdirSync(join(target, "agents"));
    writeFileSync(join(target, "agents", "owner-steps.md"), "---\nname: owner-steps\n---\nmine\n");
    const r = install("--target", target);
    assert.equal(r.code, 1);
    assert.match(r.out, /keep .*owner-steps\.md/);
    assert.equal(readFileSync(join(target, "agents", "owner-steps.md"), "utf8"), "---\nname: owner-steps\n---\nmine\n");
    assert.ok(existsSync(join(target, "agents", "brief-builder.md")));
    assert.equal(install("--target", target, "--force").code, 0);
    assert.match(readFileSync(join(target, "agents", "owner-steps.md"), "utf8"), /# Installed by/);
  });
});

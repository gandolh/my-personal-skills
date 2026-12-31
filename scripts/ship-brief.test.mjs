import { strict as assert } from "node:assert";
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { auditorReasons, imageReason, readAudit } from "./ship-brief.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "ship-brief.mjs");
const scratch = mkdtempSync(join(tmpdir(), "ship-brief-test-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

const HOME_PATH = ["", "home", "someone", "app"].join("/");
const TOKEN = `ghp_${"a1B2".repeat(9)}`;
const OLD_TEST =
  'it("adds", () => {\n  expect(1 + 1).toBe(2);\n});\nit("takes", () => {\n  expect(2 - 1).toBe(1);\n});\n';

const PASSED = "pass; push: ok; deploy: ok. The bakery's order list does what the brief says.";
const HELD = "gaps; push: hold; deploy: ok. A token is in the diff.";

const git = (cwd, ...args) => {
  const who = ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false"];
  const r = spawnSync("git", [...who, ...args], { cwd, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};

function commit(dir, files, message = "work") {
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    if (text === null) rmSync(join(dir, name));
    else writeFileSync(join(dir, name), text);
  }
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "--allow-empty", "-m", message);
}

function checkout() {
  const root = mkdtempSync(join(scratch, "case-"));
  const bare = join(root, "up.git");
  const dir = join(root, "app");
  git(root, "init", "-q", "--bare", "-b", "main", bare);
  git(root, "clone", "-q", bare, dir);
  git(dir, "checkout", "-q", "-b", "main");
  commit(dir, { "README.md": "base\n", "src/old.test.ts": OLD_TEST }, "base");
  git(dir, "push", "-q", "-u", "origin", "main");
  return { root, bare, dir, tip: () => git(bare, "rev-parse", "main") };
}

function ship(dir, args = [], env = {}, base = "HEAD~1") {
  const child = spawn(process.execPath, [script, dir, base, "--no-audit", "--gate", "true", ...args], {
    env: { ...process.env, VERIFY_BRIEF_DENY: "", SHIP_GIT: "", ...env },
  });
  let out = "";
  for (const stream of [child.stdout, child.stderr]) stream.on("data", (chunk) => (out += chunk));
  return new Promise((done) => child.on("close", (code) => done({ code, out })));
}

async function stops(c, args, reason, env, base) {
  const before = c.tip();
  const r = await ship(c.dir, ["--push", ...args], env, base);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, reason);
  assert.match(r.out, /^Nothing was pushed\.$/m);
  assert.equal(c.tip(), before, "the upstream is unchanged");
  return r;
}

describe("ship-brief", { concurrency: 4 }, () => {
  it("says a clean brief is ready, and pushes it only with --push", async () => {
    const c = checkout();
    const before = c.tip();
    commit(c.dir, { "src/a.ts": "export const a = 1;\n" });
    git(c.dir, "tag", "-a", "v1", "-m", "v1");
    git(c.dir, "config", "push.followTags", "true");
    const ready = await ship(c.dir);
    assert.equal(ready.code, 0, ready.out);
    assert.match(ready.out, /^ {3}0 {2}auditor +not due$/m);
    assert.match(ready.out, /Ready: 1 commit\(s\) for origin\/main\. Push with --push\.$/m);
    assert.equal(c.tip(), before);
    const pushed = await ship(c.dir, ["--push"]);
    assert.equal(pushed.code, 0, pushed.out);
    assert.equal(c.tip(), git(c.dir, "rev-parse", "HEAD"));
    assert.equal(git(c.bare, "tag"), "", "no tag goes out");
    assert.match((await ship(c.dir, ["--push"])).out, /Nothing to push/);
  });

  it("stops at a failing gate before it fetches", async () => {
    const c = checkout();
    commit(c.dir, { "src/a.ts": "export const a = 1;\n" });
    const r = await stops(c, ["--gate", "exit 3"], /STOP {2}verify-brief +gate2/);
    assert.doesNotMatch(r.out, /fetch/);
  });

  it("stops when the branch is behind its upstream", async () => {
    const c = checkout();
    const other = join(c.root, "other");
    git(c.root, "clone", "-q", c.bare, other);
    commit(other, { "b.txt": "b\n" });
    git(other, "push", "-q", "origin", "main");
    commit(c.dir, { "a.txt": "a\n" });
    await stops(c, [], /STOP {2}fetch +main is 1 behind origin\/main/);
  });

  it("scans every outgoing commit, not only the brief's", async () => {
    const c = checkout();
    commit(c.dir, { "notes.md": `one\nsee ${HOME_PATH}/x\n` }, "older");
    commit(c.dir, { "notes.md": "one\n" }, "taken out again");
    commit(c.dir, { "a.txt": "a\n" });
    const r = await stops(c, [], /STOP {2}scan +1 hit\(s\) in 3 outgoing commit\(s\)/);
    assert.match(r.out, /notes\.md:2 \(home path\)/);
    await stops(c, ["--reviewed", "2"], /1 hit\(s\).*not the 2 you reviewed/);
    const reviewed = await ship(c.dir, ["--push", "--reviewed", "1"]);
    assert.equal(reviewed.code, 0, reviewed.out);
    assert.equal(c.tip(), git(c.dir, "rev-parse", "HEAD"));
  });

  it("finds a secret in a message, in a line and in a merge, and never prints it", async () => {
    const c = checkout();
    commit(c.dir, { "a.txt": "a\n" }, `work\n\ndiff --git a/x b/x\nuse ${TOKEN}`);
    const message = await stops(c, [], /message:4 \(GitHub token\)/);
    assert.ok(!message.out.includes(TOKEN));

    const d = checkout();
    git(d.dir, "checkout", "-q", "-b", "side");
    commit(d.dir, { "m.txt": "side\n" });
    git(d.dir, "checkout", "-q", "main");
    commit(d.dir, { "m.txt": "main\n" });
    spawnSync("git", ["merge", "side"], { cwd: d.dir });
    commit(d.dir, { "m.txt": `both\n-----BEGIN RSA ${"PRIVATE"} KEY-----\n` }, "merge");
    await stops(d, [], /m\.txt:2 \(private key\)/);
  });

  it("does not let a reviewed hit through that is already out", async () => {
    const c = checkout();
    commit(c.dir, { "notes.md": `see ${HOME_PATH}/x\n` });
    git(c.dir, "push", "-q", "origin", "main");
    commit(c.dir, { "a.txt": "a\n" });
    await stops(c, ["--reviewed", "1"], /diff grep, on a commit that is already out/, {}, "HEAD~2");
  });

  it("says so and ends well without an upstream", async () => {
    const c = checkout();
    git(c.dir, "checkout", "-q", "-b", "local");
    commit(c.dir, { "a.txt": "a\n" });
    const r = await ship(c.dir, ["--push"]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /local has no upstream/);
    assert.match(r.out, /nothing to push to/);
    commit(c.dir, { "b.txt": `${HOME_PATH}/\n` });
    assert.equal((await ship(c.dir, ["--push"])).code, 1);
  });

  it("holds the push until the auditor's first line is there", async () => {
    const c = checkout();
    commit(c.dir, { "server/src/auth/login.ts": "export const a = 1;\n" });
    const ready = await ship(c.dir);
    assert.equal(ready.code, 0, ready.out);
    assert.match(ready.out, /^ due {2}auditor +sign-in \(server\/src\/auth\/login\.ts\)$/m);
    await stops(c, [], /STOP {2}auditor +send brief-auditor first/);
    const r = await ship(c.dir, ["--push", "--audited", PASSED]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^ {3}0 {2}audited +pass; push: ok; deploy: ok\. The bakery's order list/m);
    assert.equal(c.tip(), git(c.dir, "rev-parse", "HEAD"));
  });

  it("stops on an auditor's line of another shape, before the checks run", async () => {
    const c = checkout();
    commit(c.dir, { "server/src/auth/login.ts": "export const a = 1;\n" });
    const r = await stops(c, ["--audited", "Nothing blocks the push."], /^STOP {2}audited +/m);
    assert.ok(r.out.includes("<pass|gaps|unsure>; push: <ok|hold>; deploy: <ok|hold|none>. <one sentence>"), r.out);
    assert.doesNotMatch(r.out, /auditor {2}|gate/);
  });

  it("stops the push on push: hold, until the user overrules it", async () => {
    const c = checkout();
    commit(c.dir, { "server/src/auth/login.ts": "export const a = 1;\n" });
    await stops(c, ["--audited", HELD], /^STOP {2}auditor +push: hold\. A token is in the diff\./m);
    const r = await ship(c.dir, ["--push", "--audited", HELD, "--audit-overruled", "the token is a test value"]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^ {3}0 {2}overruled +the token is a test value$/m);
    assert.equal(c.tip(), git(c.dir, "rev-parse", "HEAD"));
  });

  it("does not call a held push ready", async () => {
    const c = checkout();
    commit(c.dir, { "server/src/auth/login.ts": "export const a = 1;\n" });
    const r = await ship(c.dir, ["--audited", HELD]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^Held: 1 commit\(s\) for origin\/main\. A token is in the diff\.$/m);
    assert.doesNotMatch(r.out, /Ready/);
  });

  it("heeds push: hold on a brief that needed no auditor", async () => {
    const c = checkout();
    commit(c.dir, { "src/a.ts": "export const a = 1;\n" });
    const r = await stops(c, ["--audited", HELD], /^STOP {2}auditor +push: hold\. A token is in the diff\./m);
    assert.match(r.out, /^ {3}0 {2}auditor +not due$/m);
  });

  it("does not take an overrule for the auditor's line", async () => {
    const c = checkout();
    commit(c.dir, { "server/src/auth/login.ts": "export const a = 1;\n" });
    await stops(c, ["--audit-overruled", "it is fine"], /STOP {2}auditor +send brief-auditor first/);
  });

  it("prints deploy: hold for the owner, and pushes all the same", async () => {
    const c = checkout();
    commit(c.dir, { "server/migrations/007.sql": "SELECT 1;\n" });
    const line = "gaps; push: ok; deploy: hold. The migration drops the bakery's open orders (finding 1).";
    const r = await ship(c.dir, ["--push", "--audited", line]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^hold {2}deploy +The migration drops the bakery's open orders \(finding 1\)\.$/m);
    assert.equal(c.tip(), git(c.dir, "rev-parse", "HEAD"));
  });

  it("takes deploy: none from a repo that deploys nothing", async () => {
    const c = checkout();
    commit(c.dir, { "src/session.ts": "export const a = 1;\n" });
    const r = await ship(c.dir, ["--push", "--audited", "pass; push: ok; deploy: none. The ledger adds up."]);
    assert.equal(r.code, 0, r.out);
    assert.doesNotMatch(r.out, /^hold/m);
    assert.equal(c.tip(), git(c.dir, "rev-parse", "HEAD"));
  });

  it("sends a held commit to the auditor again when a harmless one sits on it", async () => {
    const c = checkout();
    commit(c.dir, { "server/src/auth/login.ts": "export const a = 1;\n" });
    const held = git(c.dir, "rev-parse", "--short", "HEAD");
    commit(c.dir, { "src/b.ts": "export const b = 1;\n" });
    const r = await stops(c, [], /STOP {2}auditor +send brief-auditor first/);
    assert.match(r.out, new RegExp(`^ due {2}auditor +sign-in in ${held} \\(server/src/auth/login\\.ts\\)$`, "m"));
  });

  it("names a held test-net loss by its commit", async () => {
    const c = checkout();
    commit(c.dir, { "src/old.test.ts": OLD_TEST.split("\n").slice(0, 3).join("\n") + "\n" });
    const held = git(c.dir, "rev-parse", "--short", "HEAD");
    commit(c.dir, { "src/b.ts": "export const b = 1;\n" });
    await stops(c, [], new RegExp(`due {2}auditor +a test-net loss in ${held}`));
  });

  it("sends a test-net loss and a gate-scan hit to the auditor", async () => {
    const c = checkout();
    commit(c.dir, { "src/old.test.ts": null });
    await stops(c, [], /due {2}auditor +a test-net loss/);
    assert.equal((await ship(c.dir, ["--push", "--audited", PASSED])).code, 0);
    commit(c.dir, { "src/b.ts": "// eslint-disable-next-line\nexport const b = 1;\n" });
    await stops(c, [], /due {2}auditor +the gate scan \(1 to read\)/);
  });

  it("says when the image should be checked, and pushes all the same", async () => {
    const c = checkout();
    commit(c.dir, { Dockerfile: "FROM scratch\n", ".nvmrc": "26\n" });
    git(c.dir, "push", "-q", "origin", "main");
    commit(c.dir, { ".nvmrc": "27\n" });
    const r = await ship(c.dir, ["--push"]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^ due {2}image +\.nvmrc changed: node \S+check-image\.mjs /m);
    assert.match(r.out, /^Pushed 1 commit/m);
    assert.equal(imageReason(["web/package-lock.json"], ["infrastructure/Dockerfile"]), "web/package-lock.json");
    assert.equal(imageReason(["web/mise.toml"], ["Dockerfile"]), "web/mise.toml");
    assert.equal(imageReason(["package-lock.json"], ["package.json"]), null, "a repo with no image");
    assert.equal(imageReason(["src/a.ts"], ["Dockerfile"]), null);
  });

  it("fetches and pushes through SHIP_GIT", async () => {
    const c = checkout();
    commit(c.dir, { "a.txt": "a\n" });
    const wrapper = join(c.root, "git-with-login");
    writeFileSync(wrapper, `#!/bin/sh\necho "$1" >> "${c.root}/calls"\nexec git "$@"\n`, { mode: 0o755 });
    const r = await ship(c.dir, ["--push"], { SHIP_GIT: wrapper });
    assert.equal(r.code, 0, r.out);
    assert.equal(readFileSync(join(c.root, "calls"), "utf8"), "fetch\npush\n");
  });

  it("refuses a wrong call", async () => {
    const c = checkout();
    for (const args of [["--force"], ["--audited", " "], ["--reviewed", "some"]])
      assert.equal((await ship(c.dir, args)).code, 2, args.join(" "));
    const noReason = await ship(c.dir, ["--audit-overruled", " "]);
    assert.equal(noReason.code, 2, noReason.out);
    assert.match(noReason.out, /^--audit-overruled needs the reason$/m);
    assert.equal((await ship(c.dir, [], {}, "no-such-base")).code, 2);
  });
});

describe("the auditor's first line", () => {
  it("has three fields and a sentence", () => {
    assert.deepEqual(readAudit("gaps; push: ok; deploy: hold. The till closes twice. See finding 1."), {
      verdict: "gaps",
      push: "ok",
      deploy: "hold",
      sentence: "The till closes twice. See finding 1.",
    });
    for (const [line, verdict, push, deploy] of [
      ["pass; push: ok; deploy: ok. The ledger adds up.", "pass", "ok", "ok"],
      ["gaps; push: hold; deploy: hold. The ledger adds up.", "gaps", "hold", "hold"],
      ["unsure; push: ok; deploy: none. The ledger adds up.", "unsure", "ok", "none"],
    ])
      assert.deepEqual(readAudit(line), { verdict, push, deploy, sentence: "The ledger adds up." });
  });

  it("is refused in any other shape", () => {
    for (const line of [
      "",
      "pass",
      "Nothing blocks the push.",
      "gaps: the ledger has no test.",
      "**gaps; push: ok; deploy: ok.** The ledger has no test.",
      "**gaps**; push: ok; deploy: ok. The ledger has no test.",
      "# gaps; push: ok; deploy: ok. The ledger has no test.",
      "Verdict: gaps; push: ok; deploy: ok. The ledger has no test.",
      "fail; push: ok; deploy: ok. The ledger has no test.",
      "gaps; push: ok. The ledger has no test.",
      "gaps; deploy: ok; push: ok. The ledger has no test.",
      "gaps; push: none; deploy: ok. The ledger has no test.",
      "gaps; push: ok; deploy: later. The ledger has no test.",
      "gaps; push: ok; deploy: ok.",
      "gaps; push: ok; deploy: ok. The ledger has no test.\n| 1 | the ledger | unmet |",
    ])
      assert.equal(readAudit(line), null, line);
  });
});

describe("the auditor rule", () => {
  const diff = (file, ...lines) =>
    [`diff --git a/${file} b/${file}`, `--- a/${file}`, `+++ b/${file}`, "@@ -4 +4 @@", ...lines].join("\n");
  const areas = (...args) => auditorReasons(diff(...args)).map((r) => r.replace(/ \(.*/, ""));

  it("is due for a risky path or line", () => {
    const cases = {
      "sign-in": ["web/src/pages/SignIn.tsx"],
      sessions: ["server/src/sessionStore.ts"],
      tokens: ["server/src/features/tokens/repo.ts"],
      cookies: ["server/src/reply.ts", "+  reply.setCookie(name, value);"],
      permissions: ["server/src/roles.ts"],
      money: ["server/src/checkout/total.ts"],
      "a migration": ["server/migrations/007.sql"],
      "a delete": ["server/src/jobs.ts", "+  db.run(`DELETE FROM jobs WHERE id = ?`, id);"],
      "a Dockerfile": ["infrastructure/Dockerfile"],
      "a deploy script": ["deploy/deploy.ts"],
      "a hook": ["hooks/stop-check.mjs"],
    };
    for (const [area, args] of Object.entries(cases)) assert.ok(areas(...args).includes(area), area);
    assert.deepEqual(auditorReasons(diff("server/src/jobs.ts", "+const a = 1;", "+await rm(dir, { force: true });")), [
      "a delete (server/src/jobs.ts:5)",
    ]);
    assert.deepEqual(
      areas("server/src/jobs.ts", "-  if (!isAdmin) return;"),
      ["permissions"],
      "a line taken out counts",
    );
  });

  it("is not due for what only looks like it", () => {
    for (const args of [
      ["web/src/theme/tokens.ts", "+export const gap = 4;"],
      ["web/src/hooks/useList.ts", "+const [open, setOpen] = useState(false);"],
      ["docs/deploy.md", "+Run rm -rf dist first."],
      ["server/src/login.test.ts", "+  await rm(dir);"],
      ["web/src/list.ts", "+  seen.delete(id);"],
      ["web/src/author.ts", "+const a = 1;"],
    ])
      assert.deepEqual(areas(...args), [], args[0]);
  });
});

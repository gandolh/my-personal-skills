#!/usr/bin/env node
// Replays the models' bug paths against the real hooks: node replay.mjs [<hooks folder>]
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const hooks = resolve(process.argv[2] ?? join(import.meta.dirname, "../../../hooks"));
const root = mkdtempSync(join(tmpdir(), "stop-gate-"));
const env = { ...process.env, TMPDIR: join(root, "tmp"), TEMP: join(root, "tmp"), TMP: join(root, "tmp") };
mkdirSync(env.TMPDIR);

function hook(name, event) {
  const run = spawnSync(process.execPath, [join(hooks, name)], { input: JSON.stringify(event), encoding: "utf8", env });
  return { sentBack: run.status === 2, text: run.stdout + run.stderr };
}

function session(id) {
  const repo = join(root, id);
  mkdirSync(join(repo, ".git"), { recursive: true });
  return {
    repo,
    addPackage(name, check) {
      mkdirSync(join(repo, name), { recursive: true });
      writeFileSync(join(repo, name, "check.mjs"), check);
      writeFileSync(
        join(repo, name, "package.json"),
        JSON.stringify({ name, scripts: { "check:fast": "node check.mjs" } }),
      );
    },
    save(file, text) {
      writeFileSync(join(repo, file), text);
      hook("note-saved-file.mjs", { session_id: id, tool_input: { file_path: join(repo, file) } });
    },
    stopEvent: (active) => ({ session_id: id, cwd: repo, hook_event_name: "Stop", stop_hook_active: active }),
    stop(active) {
      return hook("stop-check.mjs", this.stopEvent(active));
    },
  };
}

const FAILS_WITH_ITS_TEXT = `import { readFileSync } from "node:fs";
const text = readFileSync("m.ts", "utf8");
if (text !== "ok") { console.log(text); process.exit(1); }`;
const READS_THEN_WAITS = `import { existsSync, readFileSync, writeFileSync } from "node:fs";
const bad = ["a.ts", "b.ts"].filter((f) => existsSync(f) && readFileSync(f, "utf8") === "broken");
writeFileSync("has-read", "");
await new Promise((r) => setTimeout(r, 700));
if (bad.length) { console.log("error in " + bad); process.exit(1); }`;

async function saveDuringCheck(file) {
  const s = session(`during-${file}`);
  s.addPackage("app", READS_THEN_WAITS);
  s.save("app/a.ts", "ok");
  const stop = spawn(process.execPath, [join(hooks, "stop-check.mjs")], { env, stdio: ["pipe", "ignore", "ignore"] });
  stop.stdin.end(JSON.stringify(s.stopEvent(false)));
  const exited = new Promise((done) => stop.on("close", done));
  while (!existsSync(join(s.repo, "app/has-read"))) await sleep(10);
  s.save(`app/${file}`, "broken");
  await exited;
  return s.stop(false).sentBack;
}

function twoPackages(id) {
  const s = session(id);
  for (const name of ["web", "server"]) {
    s.addPackage(name, FAILS_WITH_ITS_TEXT);
    s.save(`${name}/m.ts`, "error 1");
  }
  return s;
}

function giveUpWhileOtherBlocks() {
  const s = twoPackages("told");
  s.stop(false);
  s.save("server/m.ts", "error 2");
  s.stop(true);
  s.save("server/m.ts", "ok");
  const last = s.stop(true);
  return !last.sentBack && last.text.includes("web");
}

function mostBlocks() {
  const s = twoPackages("limit");
  const blocks = { web: 0, server: 0 };
  for (let n = 0; n < 11; n++) {
    const { sentBack, text } = s.stop(n > 0);
    if (!sentBack) break;
    for (const name of Object.keys(blocks)) if (text.includes(`failed in ${name} `)) blocks[name]++;
    s.save(`${n % 2 ? "web" : "server"}/m.ts`, `error ${n + 2}`);
    s.save(`${n % 2 ? "server" : "web"}/m.ts`, "error 1");
  }
  return Math.max(...Object.values(blocks));
}

function blocksBeforeGivingUpNextTurn() {
  const s = twoPackages("early");
  s.stop(false);
  s.save("server/m.ts", "error 2");
  s.stop(true);
  s.stop(false);
  s.save("web/m.ts", "error 1");
  s.save("server/m.ts", "error 3");
  return s.stop(true).text.includes("failed in web ");
}

try {
  const [other, same] = await Promise.all([saveDuringCheck("b.ts"), saveDuringCheck("a.ts")]);
  const most = mostBlocks();
  const results = [
    ["NoSaveIsForgotten, another file saved during the check", other],
    ["NoSaveIsForgotten, the same file saved again during the check", same],
    ["GivingUpIsTold", giveUpWhileOtherBlocks()],
    [`BlocksAreLimited (${most} blocks on one package in a turn)`, most <= 4],
    ["GivesUpOnlyAfterBlocking", blocksBeforeGivingUpNextTurn()],
  ];
  for (const [rule, kept] of results) console.log(`${kept ? "kept  " : "BROKEN"}  ${rule}`);
  process.exitCode = results.every(([, kept]) => kept) ? 0 : 1;
} finally {
  rmSync(root, { recursive: true, force: true });
}

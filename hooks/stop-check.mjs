#!/usr/bin/env node
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { foldersUp, readEvent, readJson } from "./repo.mjs";
import {
  clearSavedFilesUnder,
  clearStopState,
  hash,
  readStopState,
  savedFiles,
  savedFilesUnder,
  writeStopState,
} from "./session-state.mjs";

const MAX_BLOCKS = 4;
const RUN_TIMEOUT_MS = 240_000;
const TAIL_LINES = 60;
const TAIL_CHARS = 6000;

const TEST_RUNNER =
  /\b(?:vitest|jest|mocha|playwright)(?=\s|$|["'])|\bnode\s+(?:--\S+\s+)*--test\b|\b(?:npm|pnpm|yarn)\s+(?:run\s+)?(?:t|test)\b|\bturbo\s+(?:run\s+)?test\b/;
const NPM_RUN = /\bnpm\s+(?:run|run-script)\s+(?:-{1,2}\S+\s+)*([^\s&|;"']+)/g;

function testingScript(scripts, name, seen = new Set()) {
  if (seen.has(name) || typeof scripts[name] !== "string") return null;
  seen.add(name);
  const body = scripts[name];
  if (TEST_RUNNER.test(body)) return name;
  for (const m of body.matchAll(NPM_RUN)) {
    const found = testingScript(scripts, m[1], seen);
    if (found) return found;
  }
  return null;
}

function findPackage(cwd) {
  for (const dir of foldersUp(cwd)) {
    const file = join(dir, "package.json");
    if (!existsSync(file)) continue;
    const pkg = readJson(file);
    if (pkg?.scripts && typeof pkg.scripts["check:fast"] === "string") return { dir, pkg };
  }
  return null;
}

function run(dir) {
  return new Promise((resolve) => {
    const out = [];
    const child = spawn("npm", ["run", "--silent", "check:fast"], {
      cwd: dir,
      env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
      stdio: ["ignore", "pipe", "pipe"],
      shell: process.platform === "win32",
    });
    const timer = setTimeout(() => child.kill("SIGTERM"), RUN_TIMEOUT_MS);
    child.stdout.on("data", (b) => out.push(b));
    child.stderr.on("data", (b) => out.push(b));
    child.on("error", (error) => {
      clearTimeout(timer);
      resolve({ code: null, error, output: "" });
    });
    child.on("close", (code, signal) => {
      clearTimeout(timer);
      resolve({ code, signal, output: Buffer.concat(out).toString("utf8") });
    });
  });
}

function tail(text) {
  const lines = text.replace(/\s+$/, "").split("\n").slice(-TAIL_LINES).join("\n");
  return lines.length > TAIL_CHARS ? "…" + lines.slice(-TAIL_CHARS) : lines;
}

const fingerprint = (text) => hash(text.replace(/\d+(?:\.\d+)?\s?(?:ms|s)\b/g, "<t>"));

function packagesOfSavedFiles(session) {
  const found = new Map();
  for (const file of savedFiles(session)) {
    const pkg = findPackage(dirname(file));
    if (pkg && !found.has(pkg.dir)) found.set(pkg.dir, pkg);
  }
  return [...found.values()];
}

async function check({ dir, pkg }, event, session) {
  const name = typeof pkg.name === "string" ? pkg.name : basename(dir);

  const testing = testingScript(pkg.scripts, "check:fast");
  if (testing) {
    return {
      kind: "warn",
      text:
        `house-style Stop hook: skipped ${name}'s check:fast, because "${testing}" runs tests. ` +
        `The hook never runs tests (a repo's tests may read its production .env). ` +
        `Make check:fast a typecheck and a lint only.\n`,
    };
  }

  const result = await run(dir);

  if (result.error || result.signal || result.code === null) {
    const why = result.error ? result.error.message : `it was stopped after ${RUN_TIMEOUT_MS / 1000} s`;
    return { kind: "warn", text: `house-style Stop hook: check:fast in ${name} did not finish (${why}); not blocking.\n` };
  }

  if (result.code === 0) {
    if (session) {
      clearSavedFilesUnder(session, dir);
      clearStopState(session, dir);
    }
    return { kind: "ok" };
  }

  const report = tail(result.output);
  const block = {
    kind: "block",
    text:
      `\`npm run check:fast\` failed in ${name} (${dir}), exit ${result.code}. ` +
      `It is the repo's fast gate: a typecheck, and ESLint on the changed files. ` +
      `Fix what it reports, or say why you can't, before you finish.\n\n${report}\n`,
  };
  if (!session) return block;

  const now = fingerprint(report);
  const before = event.stop_hook_active === true ? readStopState(session, dir) : null;

  if (before && (before.fingerprint === now || before.blocks >= MAX_BLOCKS)) {
    clearStopState(session, dir);
    clearSavedFilesUnder(session, dir);
    const why = before.fingerprint === now ? "with the same output as before" : `after ${before.blocks} tries`;
    return {
      kind: "end",
      text: `check:fast still fails in ${name} ${why}; the house-style Stop hook let the turn end. Run npm run check:fast there to see it.`,
    };
  }

  writeStopState(session, dir, { fingerprint: now, blocks: (before?.blocks ?? 0) + 1 });
  return block;
}

const event = await readEvent();
if (!event || typeof event.cwd !== "string") process.exit(0);
const session = typeof event.session_id === "string" && event.session_id ? event.session_id : null;

let packages = session ? packagesOfSavedFiles(session) : [];
if (packages.length === 0) {
  const found = findPackage(event.cwd);
  if (!found) process.exit(0);
  if (session && savedFilesUnder(session, found.dir).length === 0) process.exit(0);
  packages = [found];
}

const outcomes = [];
for (const target of packages) outcomes.push(await check(target, event, session));

const kinds = (kind) => outcomes.filter((o) => o.kind === kind);
for (const o of [...kinds("warn"), ...kinds("block")]) process.stderr.write(o.text);
if (kinds("block").length > 0) process.exit(2);
const ended = kinds("end");
if (ended.length > 0) process.stdout.write(JSON.stringify({ systemMessage: ended.map((o) => o.text).join(" ") }) + "\n");
process.exit(kinds("warn").length > 0 ? 1 : 0);

import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, sep } from "node:path";
import { readJson } from "./repo.mjs";

const CODE_FILE = /\.(?:[cm]?[jt]sx?|astro|vue|svelte|json)$/i;

const user = () => (typeof process.getuid === "function" ? String(process.getuid()) : "user");
const safe = (id) => String(id).replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 100);
const hash = (text) => createHash("sha1").update(text).digest("hex").slice(0, 16);

export function sessionDir(sessionId) {
  return join(tmpdir(), `claude-house-style-${user()}`, safe(sessionId));
}

export function isCodeFile(file) {
  return CODE_FILE.test(file) && !file.split(/[\\/]/).includes("node_modules");
}

export function noteSavedFile(sessionId, file) {
  const dir = sessionDir(sessionId);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `saved-${hash(file)}-${randomUUID()}`), file);
}

export function savedFiles(sessionId) {
  return [...new Set(savedFilesUnder(sessionId, "").map(({ file }) => file))];
}

export function savedFilesUnder(sessionId, root) {
  const dir = sessionDir(sessionId);
  if (!existsSync(dir)) return [];
  const prefix = root === "" || root.endsWith(sep) ? root : root + sep;
  const out = [];
  for (const name of readdirSync(dir)) {
    if (!name.startsWith("saved-")) continue;
    try {
      const file = readFileSync(join(dir, name), "utf8");
      if (file.startsWith(prefix)) out.push({ name, file });
    } catch {
      // A note another hook is writing right now; the next stop reads it.
    }
  }
  return out;
}

export function clearNotes(sessionId, notes) {
  const dir = sessionDir(sessionId);
  for (const { name } of notes) rmSync(join(dir, name), { force: true });
}

function stopStatePath(sessionId, root) {
  return join(sessionDir(sessionId), `stop-${hash(root)}.json`);
}

export function readStopState(sessionId, root) {
  return readJson(stopStatePath(sessionId, root));
}

function stopStatePaths(sessionId) {
  const dir = sessionDir(sessionId);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.startsWith("stop-"))
    .map((name) => join(dir, name));
}

export function stopStates(sessionId) {
  return stopStatePaths(sessionId).flatMap((file) => readJson(file) ?? []);
}

export function writeStopState(sessionId, root, state) {
  const file = stopStatePath(sessionId, root);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(state));
}

export function clearStopStates(sessionId) {
  for (const file of stopStatePaths(sessionId)) rmSync(file, { force: true });
}

export { hash };

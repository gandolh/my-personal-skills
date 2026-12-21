// Small helpers shared by the ablation harness. Zero dependencies.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export const HERE = import.meta.dirname;
export const REPO = resolve(HERE, "..", "..");
export const NODE = process.env.ABLATION_NODE_BIN ?? ""; // a bin folder holding the Node in .nvmrc

export function sh(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 28, ...opts });
}

export function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28, ...opts });
  return { code: r.status ?? 1, out: (r.stdout ?? "") + (r.stderr ?? ""), stdout: r.stdout ?? "" };
}

export const git = (cwd, ...args) => sh("git", args, { cwd });

export function envWithNode(extra = {}) {
  const env = { ...process.env, ...extra };
  if (NODE) env.PATH = `${NODE}:${env.PATH}`;
  return env;
}

export const read = (root, rel) => readFileSync(join(root, rel), "utf8");

export function write(root, rel, text) {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), text);
}

export function remove(root, rel) {
  if (!existsSync(join(root, rel))) throw new Error(`${rel}: nothing to remove`);
  rmSync(join(root, rel), { recursive: true });
}

function once(text, from, where) {
  const i = text.indexOf(from);
  if (i < 0 || text.indexOf(from, i + 1) >= 0) {
    throw new Error(`${where}: expected exactly one ${JSON.stringify(from.slice(0, 70))}`);
  }
  return i;
}

export function replace(root, rel, from, to) {
  const text = read(root, rel);
  const i = once(text, from, rel);
  write(root, rel, text.slice(0, i) + to + text.slice(i + from.length));
}

export function replaceAll(root, rel, from, to) {
  const text = read(root, rel);
  if (!text.includes(from)) throw new Error(`${rel}: no ${JSON.stringify(from)}`);
  write(root, rel, text.split(from).join(to));
}

/** Removes the one line that contains `needle`. */
export function dropLine(root, rel, needle) {
  const lines = read(root, rel).split("\n");
  const hits = lines.flatMap((l, i) => (l.includes(needle) ? [i] : []));
  if (hits.length !== 1) throw new Error(`${rel}: ${hits.length} lines contain ${JSON.stringify(needle)}`);
  lines.splice(hits[0], 1);
  write(root, rel, lines.join("\n"));
}

/** Removes the paragraph that starts with `start`, and the blank line before it. */
export function dropParagraph(root, rel, start) {
  const text = read(root, rel);
  const i = once(text, `\n${start}`, rel);
  let end = text.indexOf("\n\n", i + 1);
  if (end < 0) end = text.length - (text.endsWith("\n") ? 1 : 0);
  write(root, rel, text.slice(0, i) + text.slice(end));
}

/** Removes a section from its heading line to the next heading of the same level. */
export function dropSection(root, rel, heading) {
  const text = read(root, rel);
  const i = once(text, `\n${heading}`, rel) + 1;
  const level = heading.match(/^#+ /)[0];
  const next = text.indexOf(`\n${level}`, i + heading.length);
  write(root, rel, text.slice(0, i) + (next < 0 ? "" : text.slice(next + 1)));
}

/** Inserts `block` before the first line that starts with `marker`. */
export function insertBefore(root, rel, marker, block) {
  const text = read(root, rel);
  const i = text.startsWith(marker) ? 0 : once(text, `\n${marker}`, rel) + 1;
  write(root, rel, text.slice(0, i) + block + text.slice(i));
}

export function append(root, rel, block) {
  const text = read(root, rel);
  write(root, rel, text.replace(/\n*$/, "\n") + block);
}

export const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

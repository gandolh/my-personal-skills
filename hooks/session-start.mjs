#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { readEvent } from "./repo.mjs";

export const MAX_CHARS = 2000;

const read = (file) => {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return "";
  }
};

export function findCorpus(cwd) {
  let dir = resolve(cwd);
  const start = dir;
  for (;;) {
    if (dir === start && existsSync(join(dir, "corpus"))) return join(dir, "corpus");
    if (existsSync(join(dir, ".git"))) return existsSync(join(dir, "corpus")) ? join(dir, "corpus") : null;
    const up = dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}

const clip = (text, n) => (text.length <= n ? text : text.slice(0, Math.max(0, n - 1)).trimEnd() + "…");

export function catalog(corpus) {
  const m = read(join(corpus, "index.md")).match(/<!-- BEGIN CATALOG -->([\s\S]*?)<!-- END CATALOG -->/);
  if (!m) return "";
  return m[1]
    .trim()
    .split("\n")
    .map((line) => {
      const l = line.match(/^- \[([^\]]*)\]\([^)]*\)\s*[-:\u2013\u2014]?\s*(.*)$/);
      if (!l) return line;
      const first = l[2].match(/^.*?[.;](?=\s|$)/)?.[0] ?? l[2];
      return `- ${l[1]}: ${clip(first, 110)}`;
    })
    .join("\n");
}

export function latestResume(corpus) {
  const log = read(join(corpus, "log.md"));
  const heads = [...log.matchAll(/^## \[[^\]]*\]\s*(\w+)/gm)];
  let resume = -1;
  let done = -1;
  heads.forEach((h, i) => {
    if (h[1].toLowerCase() === "resume") resume = i;
    if (h[1].toLowerCase() === "done") done = i;
  });
  if (resume < 0 || resume < done) return "";
  const end = resume + 1 < heads.length ? heads[resume + 1].index : log.length;
  return log.slice(heads[resume].index, end).trim();
}

export function briefNames(corpus, folder) {
  try {
    return readdirSync(join(corpus, "briefs", folder))
      .filter((f) => f.endsWith(".md"))
      .sort()
      .map((f) => f.replace(/\.md$/, ""));
  } catch {
    return [];
  }
}

export function build(corpus, max = MAX_CHARS) {
  const parts = ["Corpus orientation (read corpus/index.md first; open pages and briefs only when needed):"];
  const resume = latestResume(corpus);
  if (resume) parts.push(clip(resume, 500));
  for (const folder of ["todo", "blocked"]) {
    const names = briefNames(corpus, folder);
    if (!names.length) continue;
    const shown = names.slice(0, 15).join(", ");
    parts.push(`Briefs in ${folder}/ (${names.length}): ${shown}${names.length > 15 ? ", …" : ""}`);
  }
  const rest = parts.map((p) => clip(p, max)).join("\n\n");
  const cat = catalog(corpus);
  const room = max - rest.length - "\n\nCatalog:\n".length;
  const text = cat && room > 80 ? `${rest}\n\nCatalog:\n${clip(cat, room)}` : rest;
  return clip(text, max);
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("session-start.mjs")) {
  try {
    const event = await readEvent();
    const corpus = findCorpus(event?.cwd || process.cwd());
    if (corpus) {
      const text = build(corpus);
      process.stdout.write(
        JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } }) + "\n",
      );
    }
  } catch {
    // Never fail a session start over orientation text.
  }
  process.exit(0);
}

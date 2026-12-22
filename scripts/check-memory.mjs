#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const USAGE =
  "usage: node scripts/check-memory.mjs <memory folder> <workspace folder> [--alias <old name>=<folder>]...";
const CLOSED = ["done", "superseded"];
const OPEN = ["todo", "blocked"];

const NOT = String.raw`(?:not|never|isn't|aren't|wasn't|weren't|hasn't|haven't)`;
const BEGUN = String.raw`(?:built|started|begun|shipped|done|finished)`;
const UNBUILT = new RegExp(String.raw`\b(?:unbuilt|unstarted|${NOT}\s+(?:yet\s+|been\s+|all\s+)*${BEGUN})\b`, "gi");
const BUILT = /\b(?:built|done|shipped|closed|finished|landed|merged|live|deployed|superseded)\b/gi;
const NUMBER = String.raw`#?\d{1,3}(?![\d.]*\d|-\d\d-\d\d)`;
const RANGE = String.raw`${NUMBER}(?:\s*(?:[-–—]|to)\s*${NUMBER})?`;
const LIST = String.raw`${RANGE}(?:(?:\s*[,&+/]\s*(?:and\s+)?|\s+and\s+)${RANGE}(?!\s*(?:%|[a-z]{3,}s\b)))*`;
const KIND = String.raw`(?:(?:corpus\s+)?(?:briefs?|tasks?)\s+)`;

export function repos(workspace, aliases = {}) {
  const found = new Map();
  const folders = (dir) =>
    readdirSync(dir, { withFileTypes: true })
      .filter((e) => (e.isDirectory() || e.isSymbolicLink()) && !e.name.startsWith(".") && e.name !== "node_modules")
      .map((e) => join(dir, e.name))
      .filter((path) => existsSync(path) && statSync(path).isDirectory());
  const states = (briefs) => {
    const state = new Map();
    for (const folder of [...CLOSED, ...OPEN]) {
      const dir = join(briefs, folder);
      if (!existsSync(dir)) continue;
      for (const file of readdirSync(dir)) if (/^\d+-.*\.md$/.test(file)) state.set(parseInt(file, 10), folder);
    }
    return state;
  };
  const visit = (dir) => {
    const briefs = join(dir, "corpus", "briefs");
    if (existsSync(briefs)) found.set(basename(dir).toLowerCase(), states(briefs));
  };
  for (const one of folders(workspace)) {
    visit(one);
    for (const two of folders(one)) visit(two);
  }
  for (const [old, folder] of Object.entries(aliases)) {
    const state = found.get(folder.toLowerCase());
    if (state) found.set(old.toLowerCase(), state);
  }
  return found;
}

function sentences(text) {
  const out = [];
  let block = null;
  let fenced = false;
  const close = () => {
    if (!block) return;
    const { lines } = block;
    let at = 0;
    for (const part of block.text.split(/(?<=[.!?])\s+(?=[A-Z*_`[("#\d])/)) {
      const start = block.text.indexOf(part, at);
      at = start + part.length;
      out.push({ text: part, lineAt: (k) => lines.findLast((l) => l.from <= start + k).no });
    }
    block = null;
  };
  for (const [i, line] of text.split("\n").entries()) {
    if (/^\s*(?:```|~~~)/.test(line)) {
      close();
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    if (!line.trim() || /^\s*(?:[-*+]|\d+[.)]|#+|\||[\w-]+:)\s/.test(line)) close();
    if (!line.trim()) continue;
    block ??= { text: "", lines: [] };
    if (block.text) block.text += " ";
    block.lines.push({ from: block.text.length, no: i + 1 });
    block.text += line.trim();
  }
  close();
  return out;
}

function numbersIn(list) {
  return [...list.matchAll(new RegExp(String.raw`#?(\d+)(?:\s*(?:[-–—]|to)\s*#?(\d+))?`, "g"))].flatMap(([, a, b]) => {
    const [from, to] = [Number(a), Number(b ?? a)];
    return to >= from && to - from < 60 ? Array.from({ length: to - from + 1 }, (_, k) => from + k) : [from];
  });
}

export function claimsIn(sentence, names) {
  const marks = [...sentence.matchAll(UNBUILT)].map((m) => ({ at: m.index, end: m.index + m[0].length, open: true }));
  if (!marks.length) return [];
  for (const m of sentence.matchAll(BUILT))
    if (!marks.some((u) => m.index >= u.at && m.index < u.end))
      marks.push({ at: m.index, end: m.index + m[0].length, open: false });
  marks.sort((a, b) => a.at - b.at);
  const calledOpen = (at) => {
    const before = marks.findLast((m) => m.at < at);
    if (before && /^\W*:/.test(sentence.slice(before.end))) return before.open;
    return (marks.find((m) => m.at > at) ?? before).open;
  };
  const escaped = names.toSorted((a, b) => b.length - a.length);
  const repo = escaped.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll("-", "[- ]")).join("|") || "(?!)";
  const mention = new RegExp(
    String.raw`(?<![\w-])(?<repo>${repo})(?:'s)?(?:\*\*|\x60)?[\s:(]+${KIND}?(?<list>${LIST})(?![\w%])|` +
      String.raw`\b${KIND}(?<bare>${LIST})(?![\w%])|` +
      String.raw`(?<=[,;(]\s*|\band\s+)(?<next>${RANGE})(?=\s+(?:is|are|was|were|still|not|unbuilt|unstarted|done|built)\b)|` +
      String.raw`\b[a-z][\w-]*\s+(?<lone>${RANGE})(?=[\s:(]+(?:(?:is|are|was|were|still)\s+)*(?:not|unbuilt|unstarted)\b)`,
    "gi",
  );
  const claims = [];
  for (const m of sentence.matchAll(mention)) {
    const { list, bare, next, lone } = m.groups;
    if (!calledOpen(m.index)) continue;
    const named = lone
      ? null
      : (m.groups.repo ??
        [...sentence.slice(0, m.index).matchAll(new RegExp(`(?<![\\w-])(?:${repo})(?![\\w-])`, "gi"))].at(-1)?.[0]);
    if (!named && next) continue;
    claims.push({
      at: m.index,
      repo: named?.toLowerCase().replaceAll(" ", "-") ?? null,
      numbers: numbersIn(list ?? bare ?? next ?? lone),
    });
  }
  return claims;
}

export function checkMemory(notes, known) {
  const findings = [];
  const count = { claims: 0, wrong: 0, unplaced: 0 };
  const names = [...known.keys()];
  const slugs = new Set(
    notes.flatMap(({ file, text }) => [basename(file, ".md"), /^name:\s*["']?(.+?)["']?\s*$/m.exec(text)?.[1]]),
  );
  for (const { file, text } of notes) {
    for (const { text: sentence, lineAt } of sentences(text)) {
      for (const { at, repo, numbers } of claimsIn(sentence, names)) {
        const state = known.get(repo);
        const stale = [];
        for (const n of numbers) {
          const folder = state?.get(n);
          if (!folder) count.unplaced++;
          else {
            count.claims++;
            if (CLOSED.includes(folder)) stale.push(`${n} is in ${folder}/`);
          }
        }
        count.wrong += stale.length;
        if (stale.length)
          findings.push({ file, line: lineAt(at), what: `${repo} called unbuilt: ${stale.join(", ")}` });
      }
      for (const m of sentence
        .replace(/`[^`]*`/g, (code) => " ".repeat(code.length))
        .matchAll(/\[\[([^\s[\]|#][^[\]|#]*)/g))
        if (!slugs.has(m[1].trim().replace(/\.md$/, "")))
          findings.push({ file, line: lineAt(m.index), what: `no note behind [[${m[1].trim()}]]` });
    }
  }
  const index = notes.find((n) => n.file === "MEMORY.md");
  const files = new Set(notes.map((n) => n.file));
  const listed = new Set();
  for (const [i, line] of (index?.text ?? "").split("\n").entries()) {
    for (const [, target] of line.matchAll(/\]\((?:\.\/)?([^)\s:]+\.md)(?:#[^)]*)?\)/g)) {
      listed.add(target);
      if (!files.has(target)) findings.push({ file: "MEMORY.md", line: i + 1, what: `lists ${target}, which is gone` });
    }
    for (const [, slug] of line.matchAll(/\[\[([^\]|#]+)/g)) listed.add(`${slug.trim().replace(/\.md$/, "")}.md`);
  }
  for (const { file } of notes)
    if (file !== "MEMORY.md" && !listed.has(file)) findings.push({ file, line: 1, what: "not listed in MEMORY.md" });
  return { findings, count };
}

function main(argv) {
  const aliases = {};
  const folders = [];
  for (let i = 0; i < argv.length; i++) {
    const pair = argv[i] === "--alias" ? /^([^=]+)=(.+)$/.exec(argv[++i] ?? "") : null;
    if (pair) aliases[pair[1]] = pair[2];
    else if (argv[i]?.startsWith("--") || argv[i] === undefined || argv[i - 1] === "--alias") folders.push(null);
    else folders.push(resolve(argv[i]));
  }
  if (folders.length !== 2 || folders.includes(null)) {
    console.error(USAGE);
    return 2;
  }
  const missing = folders.find((f) => !existsSync(f) || !statSync(f).isDirectory());
  if (missing) {
    console.error(`no such folder: ${missing}`);
    return 2;
  }
  const [memory, workspace] = folders;
  const notes = readdirSync(memory, { recursive: true })
    .filter((file) => file.endsWith(".md"))
    .toSorted()
    .map((file) => ({ file, text: readFileSync(join(memory, file), "utf8") }));
  const { findings, count } = checkMemory(notes, repos(workspace, aliases));
  for (const { file, line, what } of findings) console.log(`${file}:${line}  ${what}`);
  console.log(
    `${count.claims} claims checked in ${notes.length} notes, ${count.wrong} wrong; ${count.unplaced} could not be placed`,
  );
  return findings.length ? 1 : 0;
}

if (process.argv[1] && basename(process.argv[1]) === "check-memory.mjs") process.exitCode = main(process.argv.slice(2));

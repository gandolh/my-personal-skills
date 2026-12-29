// What the two filing scripts share, so that each rule has one home: file-drafts.mjs beside this file, for one repo's
// drafts from a sweep, and the library's scripts/file-drafts.mjs, for a batch from brief-writer. It stands here because a
// copy of the skills folder alone has to work.
// A home path is an absolute one, one with the tilde or one with the variable. It also counts behind a flag, short or
// long, behind a file, sftp, ssh or vscode-remote address, at the top of a mounted drive, under /var, in a person's
// folder under /run/media, and on Windows with single or doubled backslashes. A folder called home inside the repo is
// no home path, and neither is one under a folder with one letter or deeper on a mounted drive. /media/ passes as well:
// containers mount their data there.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FOLDERS = ["todo", "blocked", "done", "superseded"];
const FIELDS = ["slug", "title", "dep", "builder", "log", "draw"];
const BLOCKED_BY = "**Blocked by:** the owner's yes to its drawing on the design board";
const WIDTH = 118;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const HOME_PATH = new RegExp(
  [
    String.raw`(?<![\w.\-/])(?:-[A-Za-z]+)?(?:(?:file|sftp|ssh|vscode-remote):\/\/[\w.\-+@:%]*)?`,
    String.raw`(?:(?:\/(?:mnt|cygdrive|Volumes)\/[\w.\-]+|\/var)?\/(?:home|Users)\/|\/[a-z]\/Users\/|\/run\/media\/[\w.\-]+\/|~\/|\$\{?HOME\b|[A-Za-z]:\\{1,2}Users\\)`,
  ].join(""),
);

export const pad = (n) => String(n).padStart(2, "0");

export function parseDrafts(text) {
  return text
    .split(/^=====[ \t]*(?:\n|$)/m)
    .filter((t) => t.trim())
    .map((t, at) => {
      const lines = t.replace(/^\n+/, "").split("\n");
      const head = {};
      let i = 0;
      for (; i < lines.length; i++) {
        const m = /^(\w+): (.*)$/.exec(lines[i]);
        if (!m) break;
        head[m[1]] = m[2].trim();
      }
      return { ...head, body: lines.slice(i).join("\n").trim(), label: head.slug ?? `draft ${at + 1}` };
    });
}

/** What is wrong with the form of one repo's drafts, each finding with its draft's label in front. */
export function formProblems(drafts) {
  const problems = [];
  for (const d of drafts) {
    for (const k of FIELDS) if (!d[k]) problems.push(`${d.label}: no ${k}: line`);
    if (d.slug && !SLUG.test(d.slug)) problems.push(`${d.label}: the slug is lower-case words joined by "-"`);
    if (d.slug && drafts.filter((x) => x.slug === d.slug).length > 1) problems.push(`${d.label}: two drafts have this slug`);
    if (d.draw && !/^(yes|no)\b/.test(d.draw)) problems.push(`${d.label}: draw: is yes or no`);
    if (!d.body.startsWith("## Context")) problems.push(`${d.label}: ## Context comes straight after the header lines`);
  }
  return problems;
}

export function filedBriefs(repo) {
  const found = [];
  for (const state of FOLDERS) {
    const dir = join(repo, "corpus/briefs", state);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)) {
      const m = /^(\d+)-(.+)\.md$/.exec(name);
      if (m) found.push({ n: Number(m[1]), slug: m[2], rel: `corpus/briefs/${state}/${name}`, path: join(dir, name) });
    }
  }
  return found;
}

export const highestNumber = (filed) => Math.max(0, ...filed.map((f) => f.n));

/** What the repo calls its briefs: the word that more than half of the five newest open with. */
export function wordOf(filed) {
  const recent = [...filed].sort((a, b) => b.n - a.n).slice(0, 5);
  const briefs = recent.filter((f) => /^# Brief\b/m.test(readFileSync(f.path, "utf8").slice(0, 200))).length;
  return briefs * 2 > recent.length ? "Brief" : "Task";
}

export const stateOf = (draft) => (/^yes/.test(draft.draw) ? "blocked" : "todo");
export const relOf = (draft, n) => `corpus/briefs/${stateOf(draft)}/${pad(n)}-${draft.slug}.md`;

/** A name as it stands in a text: in any case, also over two lines, and never inside another word. */
export function nameTest(name) {
  const words = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  return new RegExp(`(?<![\\p{L}\\p{N}])${words}(?![\\p{L}\\p{N}])`, "iu");
}

export function briefText(draft, word, n, headers = []) {
  const blocked = stateOf(draft) === "blocked" ? [BLOCKED_BY] : [];
  const paragraphs = [`# ${word} ${pad(n)}: ${draft.title}`, ...blocked, `**Depends on:** ${draft.dep}`, `**Builder:** ${draft.builder}`, ...headers, draft.body];
  return `${paragraphs.join("\n\n")}\n`;
}

export function logLine(draft, word, n) {
  const waits = stateOf(draft) === "blocked" ? "waits for its drawing, " : "";
  return `- [${word} ${pad(n)}](${relOf(draft, n).replace("corpus/", "")}), ${waits}${draft.title}: ${draft.log}`;
}

/** The lines of a text, each with whether a fenced block holds it. A fence ends at one that is as long or longer. */
export function linesOf(text) {
  let open = "";
  return text.split("\n").map((line) => {
    const fence = /^\s*(`{3,}|~{3,})/.exec(line)?.[1] ?? "";
    const fenced = Boolean(open || fence);
    if (!open) open = fence;
    else if (fence.startsWith(open)) open = "";
    return { line, fenced };
  });
}

export function wrap(text) {
  return linesOf(text)
    .map(({ line, fenced }) => {
      if (fenced || line.length <= WIDTH || /^\s*\||^#/.test(line)) return line;
      const indent = " ".repeat((/^\s*(?:[-*]|\d+\.)\s+/.exec(line) ?? /^\s*/.exec(line))[0].length);
      const out = [];
      let cur = "";
      for (const w of line.split(/ (?=\S)/)) {
        if (cur && `${cur} ${w}`.length > WIDTH) {
          out.push(cur);
          cur = indent + w;
        } else cur = cur ? `${cur} ${w}` : w;
      }
      out.push(cur);
      return out.join("\n");
    })
    .join("\n");
}

/** Adds one entry at the end of the repo's log: `numbers` are the briefs it files, `how` says where they came from. */
export function addLogEntry(repo, { date, word, numbers, how, intro, lines }) {
  const ns = numbers.map(pad);
  const which = ns.length === 1 ? `${word} ${ns[0]}` : `${word}s ${ns[0]} ${ns.length === 2 ? "and" : "to"} ${ns.at(-1)}`;
  const entry = [`## [${date}] todo | ${which} filed${how}`, "", ...(intro ? [intro, ""] : []), ...lines, ""].join("\n");
  const log = join(repo, "corpus/log.md");
  writeFileSync(log, `${readFileSync(log, "utf8").replace(/\n*$/, "\n")}\n${wrap(entry)}`);
}

export const today = () => new Date().toLocaleDateString("sv-SE");

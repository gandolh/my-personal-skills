#!/usr/bin/env node
// Files one repo's drafts from a sweep as corpus briefs.
//   node file-drafts.mjs <drafts.md> --repo <repo> [--names <file>] [--header <line>]... [--source <words>]
//                        [--intro <sentence>] [--date YYYY-MM-DD] [--write]
// Without --write it prints what it would file and writes nothing. A draft that holds a home path or a name
// from the --names file (one name a line) is refused, and then no draft of the file is filed. A home path is an
// absolute one, one with the tilde or one with the variable. It is also refused behind a flag, short or long, behind a
// file, sftp, ssh or vscode-remote address, at the top of a mounted drive, under /var, in a person's folder under
// /run/media, and on Windows with single or doubled backslashes. A folder called home inside the repo is no home path,
// and neither is one under a folder with one letter or deeper on a mounted drive. /media/ passes as well: containers
// mount their data there.
// Exit codes: 0 filed or dry run, 1 a draft was refused, 2 wrong use.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

const FOLDERS = ["todo", "blocked", "done", "superseded"];
const FIELDS = ["slug", "title", "dep", "builder", "log", "draw"];
const BLOCKED_BY = "**Blocked by:** the owner's yes to its drawing on the design board";
const WIDTH = 118;
const HOME_PATH = new RegExp(
  [
    String.raw`(?<![\w.\-/])(?:-[A-Za-z]+)?(?:(?:file|sftp|ssh|vscode-remote):\/\/[\w.\-+@:%]*)?`,
    String.raw`(?:(?:\/(?:mnt|cygdrive|Volumes)\/[\w.\-]+|\/var)?\/(?:home|Users)\/|\/[a-z]\/Users\/|\/run\/media\/[\w.\-]+\/|~\/|\$\{?HOME\b|[A-Za-z]:\\{1,2}Users\\)`,
  ].join(""),
);

const pad = (n) => String(n).padStart(2, "0");

function usage(message) {
  console.error(`${message}\nusage: node file-drafts.mjs <drafts.md> --repo <repo> [--names <file>] [--header <line>]... [--source <words>] [--intro <sentence>] [--date YYYY-MM-DD] [--write]`);
  process.exit(2);
}

function options(argv) {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        repo: { type: "string" },
        names: { type: "string" },
        header: { type: "string", multiple: true },
        source: { type: "string" },
        intro: { type: "string" },
        date: { type: "string" },
        write: { type: "boolean" },
      },
    });
  } catch (e) {
    usage(e.message);
  }
  const o = { drafts: parsed.positionals[0], headers: [], source: "a sweep over several repos", date: new Date().toLocaleDateString("sv-SE"), ...parsed.values };
  if (parsed.values.header) o.headers = parsed.values.header;
  if (parsed.positionals.length !== 1 || !o.repo) usage("One drafts file and --repo are needed.");
  if (!existsSync(o.drafts)) usage(`${o.drafts}: no such drafts file.`);
  if (!existsSync(join(o.repo, "corpus/log.md"))) usage(`${o.repo} has no corpus/log.md: file the drafts in the repo that holds its briefs.`);
  if (o.names && !existsSync(o.names)) usage(`${o.names}: no such names file.`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.date)) usage("--date is written YYYY-MM-DD.");
  return o;
}

function parse(text) {
  return text
    .split(/^=====[ \t]*\n/m)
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

function filedBriefs(repo) {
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

function wordOf(found) {
  const recent = [...found].sort((a, b) => b.n - a.n).slice(0, 5);
  const briefs = recent.filter((f) => /^# Brief\b/m.test(readFileSync(f.path, "utf8").slice(0, 200))).length;
  return briefs * 2 > recent.length ? "Brief" : "Task";
}

function wrap(text) {
  let fenced = false;
  return text
    .split("\n")
    .map((line) => {
      if (/^\s*```/.test(line)) {
        fenced = !fenced;
        return line;
      }
      if (fenced || line.length <= WIDTH || /^(\||#)/.test(line)) return line;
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

function nameTests(file) {
  if (!file) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((name) => new RegExp(`(?<![\\p{L}\\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu"));
}

function main(argv) {
  const o = options(argv);
  const drafts = parse(readFileSync(o.drafts, "utf8"));
  const filed = filedBriefs(o.repo);
  const word = wordOf(filed);
  const names = nameTests(o.names);
  const problems = [];
  let next = Math.max(0, ...filed.map((f) => f.n)) + 1;

  for (const d of drafts) {
    for (const k of FIELDS) if (!d[k]) problems.push(`${d.label}: no ${k}: line`);
    if (d.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.slug)) problems.push(`${d.label}: the slug is lower-case words joined by "-"`);
    if (d.slug && drafts.filter((x) => x.slug === d.slug).length > 1) problems.push(`${d.label}: two drafts have this slug`);
    if (d.draw && !/^(yes|no)\b/.test(d.draw)) problems.push(`${d.label}: draw: is yes or no`);
    if (!d.body.startsWith("## Context")) problems.push(`${d.label}: ## Context comes straight after the header lines`);
  }
  if (!drafts.length) problems.push(`${o.drafts}: no draft in it`);
  if (!problems.length) {
    for (const d of drafts) {
      d.old = filed.find((f) => f.slug === d.slug);
      d.n = d.old ? d.old.n : next++;
      d.state = /^yes/.test(d.draw) ? "blocked" : "todo";
      d.rel = d.old ? d.old.rel : `corpus/briefs/${d.state}/${pad(d.n)}-${d.slug}.md`;
    }
    const refs = (text, d) =>
      text.replace(/\{\{([\w-]+)\}\}/g, (all, slug) => {
        const to = drafts.find((x) => x.slug === slug);
        if (!to) problems.push(`${d.label}: ${all} names no draft of this file`);
        return to ? pad(to.n) : all;
      });
    for (const d of drafts.filter((x) => !x.old)) {
      const head = [`# ${word} ${pad(d.n)}: ${d.title}`, "", ...(d.state === "blocked" ? [BLOCKED_BY, ""] : []), `**Depends on:** ${d.dep}`, "", `**Builder:** ${d.builder}`, ""];
      d.text = wrap(refs([...head, ...o.headers.flatMap((h) => [h, ""]), d.body, ""].join("\n"), d));
      d.entry = `- [${word} ${pad(d.n)}](${d.rel.replace("corpus/", "")}), ${d.state === "blocked" ? "waits for its drawing, " : ""}${d.title}: ${refs(d.log, d)}`;
      for (const [at, line] of `${d.text}\n${d.entry}`.split("\n").entries()) {
        const where = `line ${at + 1}: ${line.trim().slice(0, 100)}`;
        if (HOME_PATH.test(line)) problems.push(`${d.label}: a home path, ${where}`);
        if (names.some((re) => re.test(line))) problems.push(`${d.label}: a name from the names file, ${where}`);
      }
    }
  }
  if (problems.length) {
    for (const p of [...new Set(problems)]) console.error(`refused  ${p}`);
    console.error("Nothing was filed.");
    return 1;
  }

  const fresh = drafts.filter((d) => !d.old);
  for (const d of drafts) {
    if (d.old) console.log(`skipped     ${d.slug}: filed already as ${d.rel}`);
    else console.log(`${o.write ? "filed      " : "would file "} ${d.rel}${d.state === "blocked" ? " (waits for its drawing)" : ""}`);
  }
  if (!o.write) {
    console.log("Dry run: nothing was written. Add --write to file them.");
    return 0;
  }
  if (!fresh.length) return 0;
  for (const d of fresh) {
    mkdirSync(join(o.repo, "corpus/briefs", d.state), { recursive: true });
    writeFileSync(join(o.repo, d.rel), d.text, { flag: "wx" });
  }
  const ns = fresh.map((d) => pad(d.n));
  const which = ns.length === 1 ? `${word} ${ns[0]}` : `${word}s ${ns[0]} ${ns.length === 2 ? "and" : "to"} ${ns.at(-1)}`;
  const entry = [`## [${o.date}] todo | ${which} filed: ${o.source}`, "", ...(o.intro ? [o.intro, ""] : []), ...fresh.map((d) => d.entry), ""].join("\n");
  const log = join(o.repo, "corpus/log.md");
  writeFileSync(log, `${readFileSync(log, "utf8").replace(/\n*$/, "\n")}\n${wrap(entry)}`);
  console.log("One entry was added to corpus/log.md.");
  return 0;
}

process.exit(main(process.argv.slice(2)));

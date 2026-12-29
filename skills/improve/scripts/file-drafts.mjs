#!/usr/bin/env node
// Files one repo's drafts from a sweep as corpus briefs.
//   node file-drafts.mjs <drafts.md> --repo <repo> [--names <file>] [--header <line>]... [--source <words>]
//                        [--intro <sentence>] [--date YYYY-MM-DD] [--write]
// Without --write it prints what it would file and writes nothing. A draft that holds a home path or a name
// from the --names file (one name a line) is refused, and then no draft of the file is filed. drafts.mjs says what a
// home path is.
// Exit codes: 0 filed or dry run, 1 a draft was refused, 2 wrong use.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import {
  HOME_PATH,
  addLogEntry,
  briefText,
  filedBriefs,
  formProblems,
  highestNumber,
  logLine,
  nameTest,
  pad,
  parseDrafts,
  relOf,
  stateOf,
  today,
  wordOf,
  wrap,
} from "./drafts.mjs";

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
  const o = { drafts: parsed.positionals[0], headers: [], source: "a sweep over several repos", date: today(), ...parsed.values };
  if (parsed.values.header) o.headers = parsed.values.header;
  if (parsed.positionals.length !== 1 || !o.repo) usage("One drafts file and --repo are needed.");
  if (!existsSync(o.drafts)) usage(`${o.drafts}: no such drafts file.`);
  if (!existsSync(join(o.repo, "corpus/log.md"))) usage(`${o.repo} has no corpus/log.md: file the drafts in the repo that holds its briefs.`);
  if (o.names && !existsSync(o.names)) usage(`${o.names}: no such names file.`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.date)) usage("--date is written YYYY-MM-DD.");
  return o;
}

function nameTests(file) {
  if (!file) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map(nameTest);
}

function main(argv) {
  const o = options(argv);
  const drafts = parseDrafts(readFileSync(o.drafts, "utf8"));
  const filed = filedBriefs(o.repo);
  const word = wordOf(filed);
  const names = nameTests(o.names);
  const problems = formProblems(drafts);
  let next = highestNumber(filed) + 1;
  if (!drafts.length) problems.push(`${o.drafts}: no draft in it`);
  if (!problems.length) {
    for (const d of drafts) {
      d.old = filed.find((f) => f.slug === d.slug);
      d.n = d.old ? d.old.n : next++;
      d.state = stateOf(d);
      d.rel = d.old ? d.old.rel : relOf(d, d.n);
    }
    const refs = (text, d) =>
      text.replace(/\{\{([\w-]+)\}\}/g, (all, slug) => {
        const to = drafts.find((x) => x.slug === slug);
        if (!to) problems.push(`${d.label}: ${all} names no draft of this file`);
        return to ? pad(to.n) : all;
      });
    for (const d of drafts.filter((x) => !x.old)) {
      d.text = wrap(refs(briefText(d, word, d.n, o.headers), d));
      d.entry = logLine({ ...d, log: refs(d.log, d) }, word, d.n);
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
  const entry = { date: o.date, word, numbers: fresh.map((d) => d.n), how: `: ${o.source}`, intro: o.intro, lines: fresh.map((d) => d.entry) };
  addLogEntry(o.repo, entry);
  console.log("One entry was added to corpus/log.md.");
  return 0;
}

process.exit(main(process.argv.slice(2)));

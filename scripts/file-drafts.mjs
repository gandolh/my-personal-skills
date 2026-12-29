#!/usr/bin/env node
// Files a batch of drafts, as brief-writer leaves them in a folder outside the repos, as briefs in their repos.
//   node scripts/file-drafts.mjs <folder> --repo <name>=<path> [...] [--reserve <name>=<n>]... [--deny <word>]... [--write]
// <folder>/<name>.md holds one repo's drafts, and --repo says where that repo's checkout is. Without --write the briefs go
// to <folder>/out/<name>/ for a look, and no repo changes. With it each repo gets its briefs, one log entry and
// `status: promoted` in the todo cards its drafts settle. <folder>/numbers.json then keeps each filed draft's number, so
// that a second run files only the new ones. --reserve holds the numbers up to <n> for somebody else, and --deny names a
// word that no draft may carry.
// One draft that can't be filed stops the whole run before anything is written. A path in backticks has to be in one of
// the named repos, unless a draft has "(new)" behind it: a repo may be named for its paths alone, with no drafts file.
// The commit, the index and the board are the caller's.
// Exit codes: 0 filed or looked at, 1 a draft was refused, 2 wrong use.
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { parseArgs } from "node:util";
import {
  HOME_PATH,
  addLogEntry,
  briefText,
  filedBriefs,
  formProblems,
  highestNumber,
  linesOf,
  logLine,
  nameTest,
  pad,
  parseDrafts,
  relOf,
  today,
  wordOf,
  wrap,
} from "../skills/improve/scripts/drafts.mjs";

const SETTLED = "All settled. None is open.";
const REFERENCE = String.raw`\{\{(?:([\w.-]+):)?([\w-]+)\}\}`;
const CARD_HEAD = /^---\n([\s\S]*?\n)?---(?=\n|$)/;

function usage(message) {
  console.error(`${message}\nusage: node scripts/file-drafts.mjs <folder> --repo <name>=<path> [...] [--reserve <name>=<n>]... [--deny <word>]... [--write]`);
  process.exit(2);
}

function pairs(flag, values = []) {
  return values.map((value) => {
    const [, name, rest] = /^([^=]+)=(.+)$/.exec(value) ?? usage(`${flag} ${value}: write it as <name>=<value>.`);
    return [name, rest];
  });
}

function readNumbers(folder) {
  const file = join(folder, "numbers.json");
  if (!existsSync(file)) return {};
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    return usage(`${file}: ${e.message}`);
  }
}

function options(argv) {
  let parsed;
  try {
    const many = { type: "string", multiple: true };
    parsed = parseArgs({ args: argv, allowPositionals: true, options: { repo: many, reserve: many, deny: many, write: { type: "boolean" } } });
  } catch (e) {
    usage(e.message);
  }
  const { values, positionals } = parsed;
  const [folder] = positionals;
  if (positionals.length !== 1 || !values.repo) usage("One folder of drafts and at least one --repo are needed.");
  if (!existsSync(folder) || !statSync(folder).isDirectory()) usage(`${folder}: no such folder.`);
  const deny = values.deny ?? [];
  if (deny.some((word) => !word.trim())) usage("--deny needs a word.");

  const numbers = readNumbers(folder);
  const repos = [];
  for (const [name, path] of pairs("--repo", values.repo)) {
    if (!existsSync(join(path, "corpus/log.md"))) usage(`${name}: ${path} has no corpus/log.md.`);
    const root = realpathSync(path);
    if (repos.some((r) => r.name === name || r.root === root)) usage(`${name}: each name and each checkout is given once.`);
    repos.push({ name, root, file: join(folder, `${name}.md`), known: numbers[name] ?? {}, reserved: 0 });
  }
  if (!repos.some((r) => existsSync(r.file))) usage(`${folder} has no drafts file of a repo that --repo names.`);
  for (const [name, n] of pairs("--reserve", values.reserve)) {
    const repo = repos.find((r) => r.name === name) ?? usage(`--reserve ${name}: no --repo has this name.`);
    if (!/^\d+$/.test(n)) usage(`--reserve ${name}=${n}: the number is written in digits.`);
    repo.reserved = Number(n);
  }
  return { folder, repos, numbers, deny, write: values.write ?? false };
}

/** Reads a repo's drafts and gives each its number: the one it was filed under, or the next free one. */
function numberDrafts(repo) {
  const filed = filedBriefs(repo.root);
  repo.word = wordOf(filed);
  repo.drafts = existsSync(repo.file) ? parseDrafts(readFileSync(repo.file, "utf8")) : [];
  let next = Math.max(highestNumber(filed), repo.reserved, ...Object.values(repo.known)) + 1;
  for (const d of repo.drafts) {
    d.name = `${repo.name}/${d.label}`;
    d.brief = filed.find((f) => f.slug === d.slug);
    d.filed = Boolean(d.brief) || Object.hasOwn(repo.known, d.slug ?? "");
    d.n = d.brief?.n ?? (d.filed ? repo.known[d.slug] : next++);
  }
}

/** Puts the numbers in: a reference alone in a text, and with its word and its repo in the dependencies. */
function fillReferences(draft, repo, repos) {
  const find = (name, slug) => {
    const to = name ? repos.find((r) => r.name === name) : repo;
    const n = to?.drafts.find((d) => d.slug === slug)?.n;
    return n === undefined ? null : { to, n: pad(n) };
  };
  const inText = (text) => text?.replace(new RegExp(REFERENCE, "g"), (all, name, slug) => find(name, slug)?.n ?? all);
  const inDependency = (all, name, slug) => {
    const found = find(name, slug);
    if (!found) return all;
    return `${found.to.word.toLowerCase()} ${found.n}${found.to === repo ? "" : ` of ${found.to.name}`}`;
  };
  draft.dep = draft.dep?.replace(new RegExp(String.raw`(?:\b(?:task|brief) )?${REFERENCE}`, "gi"), inDependency);
  for (const key of ["title", "builder", "log", "body"]) draft[key] = inText(draft[key]);
}

const textOf = (d) => [d.slug, d.title, d.dep, d.builder, d.log, d.body].filter(Boolean).join("\n");

/** The paths a text cites in backticks, outside its fenced blocks, each with whether "(new)" stands behind it. */
function citedPaths(text, folders) {
  const open = linesOf(text).map(({ line, fenced }) => (fenced ? "" : line)).join("\n");
  return [...open.matchAll(/`([^`\n]+)`(\s*\(new\))?/g)]
    .map(([, span, mark]) => ({ path: span.replace(/[:#].*$/, ""), isNew: Boolean(mark) }))
    .filter(({ path }) => /^[^\s*?<>{}[\]()$|@/~][^\s*?<>{}[\]()$|]*\/[^\s*?<>{}[\]()$|]*$/.test(path))
    .filter(({ path }) => /(\/|\.[a-z]\w*)$/i.test(path) || path.startsWith("../") || folders.has(path.split("/")[0]));
}

function findPaths(repos) {
  const folders = new Set(repos.flatMap((r) => readdirSync(r.root, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)));
  const cited = repos.flatMap((r) => r.drafts.flatMap((d) => citedPaths(textOf(d), folders).map((c) => ({ ...c, draft: d }))));
  const isUnder = (path, above) => `${path}/`.startsWith(above.replace(/\/?$/, "/"));
  const fresh = cited.filter((c) => c.isNew).map((c) => c.path);
  const exists = (path) => !normalize(path).startsWith("..") && repos.some((r) => existsSync(join(r.root, path)));
  return cited
    .filter(({ draft, path }) => !draft.filed && !exists(path) && !fresh.some((f) => isUnder(path, f) || isUnder(f, path)))
    .map(({ draft, path }) => `${draft.name}: a path that no named repo has, \`${path}\` (a file to come has "(new)" behind it)`);
}

function findWords(draft, deny) {
  const rules = [
    [/\{\{.*?(?:\}\}|$)/gm, "a reference that names no draft of this run"],
    [new RegExp(HOME_PATH, "g"), "a home folder's path"],
    [/[\u2013\u2014]/g, "an em or en dash"],
    ...deny.map((word) => [new RegExp(nameTest(word), "giu"), `the denied word "${word}"`]),
  ];
  const text = textOf(draft);
  return rules.flatMap(([rule, what]) =>
    [...text.matchAll(rule)].map((m) => {
      const around = text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 40);
      return `${draft.name}: ${what}, in "${around.replace(/\s+/g, " ").trim()}"`;
    }),
  );
}

const isDecisions = ({ line, fenced }) => !fenced && /^## Decisions\s*$/.test(line);
const cardOf = (draft) => `corpus/todos/${draft.todo}.md`;

function findMissing(draft, root) {
  const missing = [];
  if (!linesOf(draft.body).some(isDecisions)) missing.push(`${draft.name}: no ## Decisions section`);
  if (!draft.todo) return missing;
  const card = join(root, cardOf(draft));
  if (!existsSync(card)) missing.push(`${draft.name}: no todo card ${cardOf(draft)}`);
  else if (!CARD_HEAD.test(readFileSync(card, "utf8"))) missing.push(`${draft.name}: ${cardOf(draft)} has no frontmatter for its status`);
  return missing;
}

function refusals({ repos, deny }) {
  const ofRepo = (r) => {
    const fresh = r.drafts.filter((d) => !d.filed);
    const form = formProblems(r.drafts).map((p) => `${r.name}/${p}`);
    if (!r.drafts.length && existsSync(r.file)) form.push(`${r.name}.md: no draft in it`);
    return [...form, ...fresh.flatMap((d) => [...findMissing(d, r.root), ...findWords(d, deny)])];
  };
  return [...new Set([...repos.flatMap(ofRepo), ...findPaths(repos)])];
}

function finished(draft) {
  const stop = (text) => (/[.!?]$/.test(text) ? text : `${text}.`);
  const lines = draft.body.split("\n");
  const at = linesOf(draft.body).findIndex(isDecisions) + 1;
  const decisions = lines.slice(at).join("\n").trim();
  const opening = decisions.startsWith(SETTLED) ? [] : [SETTLED];
  const body = [lines.slice(0, at).join("\n"), ...opening, decisions].join("\n\n");
  return { ...draft, dep: stop(draft.dep), builder: stop(draft.builder), log: stop(draft.log), body };
}

function promote(card) {
  const text = readFileSync(card, "utf8").replace(CARD_HEAD, (all, head = "") => {
    const status = /^status:.*$/m;
    return `---\n${status.test(head) ? head.replace(status, "status: promoted") : `${head}status: promoted\n`}---`;
  });
  writeFileSync(card, text);
}

function fileInRepo({ root, word }, drafts) {
  if (!drafts.length) return;
  for (const d of drafts) {
    const rel = relOf(d, d.n);
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), wrap(briefText(d, word, d.n)), { flag: "wx" });
  }
  addLogEntry(root, { date: today(), word, numbers: drafts.map((d) => d.n), how: " from a batch of drafts", lines: drafts.map((d) => logLine(d, word, d.n)) });
  for (const d of drafts) if (d.todo) promote(join(root, cardOf(d)));
}

/** Writes the briefs of this run for a look, in place of those of an earlier one. */
function fileInFolder(out, { word }, drafts) {
  mkdirSync(out, { recursive: true });
  for (const old of readdirSync(out)) if (/^\d+-.+\.md$/.test(old)) rmSync(join(out, old));
  for (const d of drafts) writeFileSync(join(out, `${pad(d.n)}-${d.slug}.md`), wrap(briefText(d, word, d.n)));
}

function main(argv) {
  const o = options(argv);
  for (const r of o.repos) numberDrafts(r);
  for (const r of o.repos) for (const d of r.drafts) fillReferences(d, r, o.repos);
  const refused = refusals(o);
  if (refused.length) {
    for (const finding of refused) console.error(`refused  ${finding}`);
    console.error("Nothing was filed.");
    return 1;
  }

  for (const r of o.repos) {
    if (!r.drafts.length) {
      console.log(`no drafts   ${r.name}: no ${r.name}.md in the folder`);
      continue;
    }
    const fresh = r.drafts.filter((d) => !d.filed).map(finished);
    if (o.write) fileInRepo(r, fresh);
    else fileInFolder(join(o.folder, "out", r.name), r, fresh);
    for (const d of r.drafts) {
      if (d.brief) console.log(`skipped     ${d.name}: filed already as ${d.brief.rel}`);
      else if (d.filed) console.log(`skipped     ${d.name}: numbers.json has it as ${pad(d.n)}, and the repo has no brief of that name now`);
      else console.log(`${o.write ? "filed      " : "would file "} ${r.name}: ${relOf(d, d.n)}`);
    }
    o.numbers[r.name] = { ...r.known, ...Object.fromEntries(r.drafts.map((d) => [d.slug, d.n])) };
  }
  const named = new Set(["cards.md", ...o.repos.map((r) => `${r.name}.md`)]);
  for (const file of readdirSync(o.folder)) if (file.endsWith(".md") && !named.has(file)) console.log(`left alone  ${file}: no --repo names it`);
  if (o.write) writeFileSync(join(o.folder, "numbers.json"), `${JSON.stringify(o.numbers, null, 2)}\n`);
  else console.log(`No repo was changed. The briefs are in ${join(o.folder, "out")}; add --write to file them.`);
  return 0;
}

process.exit(main(process.argv.slice(2)));

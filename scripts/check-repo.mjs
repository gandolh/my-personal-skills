#!/usr/bin/env node
// The repo's mechanical rules, each a check that names the fix when it fails.
//   node scripts/check-repo.mjs [--base <ref>] [repo-root]
// The base defaults to the merge-base with origin/main, else HEAD: changes are the
// working tree (committed since the base, staged, unstaged and untracked) against it.
// Exit 0 clean, 1 on a finding, 2 when it can't check.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { denyPatterns } from "./verify-brief.mjs";
import { inventory, vendoredPrefixes } from "./inventory-text.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const BRIEF_FOLDERS = ["todo", "blocked", "done", "superseded"];
const PLUGIN_DIRS = /^(skills|agents|commands|hooks)\//;
const SECRETS = [
  { name: "GitHub token", re: /\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}/ },
  { name: "GitHub token", re: /\bgithub_pat_[A-Za-z0-9_]{30,}/ },
  { name: "Anthropic key", re: /\bsk-ant-[A-Za-z0-9_-]{20,}/ },
  { name: "AWS key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "private key", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
];

const read = (root, rel) => readFileSync(join(root, rel), "utf8").replace(/\r\n/g, "\n");
const exists = (root, rel) => existsSync(join(root, rel));

export function git(root, args) {
  try {
    const maxBuffer = 256 * 1024 * 1024;
    return { ok: true, out: execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer, stdio: ["ignore", "pipe", "ignore"] }) };
  } catch {
    return { ok: false, out: "" };
  }
}

export function resolveBase(root, explicit) {
  if (explicit) return git(root, ["rev-parse", "--verify", `${explicit}^{commit}`]).ok ? explicit : null;
  if (!git(root, ["rev-parse", "--verify", "HEAD"]).ok) return null;
  const mb = git(root, ["merge-base", "HEAD", "origin/main"]);
  return mb.ok && mb.out.trim() ? mb.out.trim() : "HEAD";
}

export function changedSince(root, base) {
  if (!base) return [];
  const diff = git(root, ["diff", "--name-only", "--no-renames", base]).out.split("\n");
  const untracked = git(root, ["ls-files", "--others", "--exclude-standard"]).out.split("\n");
  return [...new Set([...diff, ...untracked].filter(Boolean))].sort();
}

const atBase = (root, base, rel) => {
  const r = git(root, ["show", `${base}:${rel}`]);
  return r.ok ? r.out.replace(/\r\n/g, "\n") : null;
};
const jsonVersion = (text) => {
  try {
    return JSON.parse(text).version;
  } catch {
    return undefined;
  }
};

// 1. Versions: a plugin change bumps the plugin; a house-style change bumps house-style.
export function checkVersionBumps(root, base, changed) {
  const out = [];
  if (!base) return out;
  const plugin = changed.filter((f) => PLUGIN_DIRS.test(f));
  if (plugin.length) {
    const before = jsonVersion(atBase(root, base, ".claude-plugin/plugin.json") ?? "");
    const now = jsonVersion(read(root, ".claude-plugin/plugin.json"));
    if (before && before === now) {
      out.push(
        `${plugin[0]}${plugin.length > 1 ? ` and ${plugin.length - 1} more` : ""} changed since ${short(root, base)}, ` +
          `but .claude-plugin/plugin.json is still ${now}. Bump it (patch for a fix, minor for a new rule or skill), ` +
          `then make the other four places agree: node scripts/check-version.mjs lists them.`,
      );
    }
  }
  if (exists(root, "house-style/package.json")) {
    const pkg = JSON.parse(read(root, "house-style/package.json"));
    const shipped = (pkg.files ?? []).filter((f) => !["CHANGELOG.md", "LICENSE"].includes(f));
    const touched = changed.filter((f) => shipped.some((s) => f === `house-style/${s}` || f.startsWith(`house-style/${s.replace(/\/$/, "")}/`)));
    const before = jsonVersion(atBase(root, base, "house-style/package.json") ?? "");
    if (touched.length && before && before === pkg.version) {
      out.push(
        `house-style/${touched[0].slice("house-style/".length)} ships to every repo and changed since ${short(root, base)}, ` +
          `but house-style/package.json is still ${pkg.version}. Bump it (house-style/README.md, "How a rule changes", ` +
          `says which part) and add its section at the top of house-style/CHANGELOG.md.`,
      );
    }
  }
  return out;
}

export function checkHouseStyleChangelog(root) {
  if (!exists(root, "house-style/package.json") || !exists(root, "house-style/CHANGELOG.md")) return [];
  const version = JSON.parse(read(root, "house-style/package.json")).version;
  const first = read(root, "house-style/CHANGELOG.md").split("\n").find((l) => l.startsWith("## "));
  if (first?.startsWith(`## ${version} `) || first === `## ${version}`) return [];
  return [
    `house-style/CHANGELOG.md: the newest section is "${first ?? "(none)"}", but house-style/package.json is ${version}. ` +
      `The first "## " heading names the current version: "## ${version} (YYYY-MM-DD)".`,
  ];
}

// 2. Corpus structure, beyond what corpus/lint.sh checks.
export function frontmatterKeys(text) {
  const lines = text.split("\n");
  if (lines[0] !== "---") return null;
  const end = lines.indexOf("---", 1);
  if (end < 0) return null;
  const keys = {};
  for (const l of lines.slice(1, end)) {
    const m = l.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (m) keys[m[1]] = m[2].trim();
  }
  return keys;
}

export function catalogLines(root) {
  const wiki = join(root, "corpus/wiki");
  if (!existsSync(wiki)) return [];
  return readdirSync(wiki)
    .filter((f) => f.endsWith(".md"))
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    .map((f) => {
      const head = readFileSync(join(wiki, f), "utf8").split("\n").slice(0, 20);
      const summary = (head.find((l) => /^summary:/.test(l)) ?? "").replace(/^summary:[ \t]*/, "");
      return `- [wiki/${f}](wiki/${f}) - ${summary}`;
    });
}

export function checkCorpus(root, base, today = new Date().toISOString().slice(0, 10)) {
  const out = [];
  const corpus = join(root, "corpus");
  if (!existsSync(corpus)) return out;

  for (const f of existsSync(join(corpus, "wiki")) ? readdirSync(join(corpus, "wiki")).filter((x) => x.endsWith(".md")) : []) {
    const keys = frontmatterKeys(read(root, `corpus/wiki/${f}`));
    const where = `corpus/wiki/${f}`;
    if (!keys) continue;
    const names = Object.keys(keys).sort().join(", ");
    if (names !== "summary, updated") out.push(`${where}: frontmatter keys are {${names}}; a wiki page has exactly summary and updated.`);
    if (keys.updated && !/^\d{4}-\d{2}-\d{2}$/.test(keys.updated)) out.push(`${where}: updated "${keys.updated}" is not a YYYY-MM-DD date.`);
    else if (keys.updated && keys.updated > today) out.push(`${where}: updated ${keys.updated} is after today (${today}).`);
  }

  if (exists(root, "corpus/index.md")) {
    const index = read(root, "corpus/index.md");
    const m = index.match(/<!-- BEGIN CATALOG -->\n([\s\S]*?)<!-- END CATALOG -->/);
    if (m) {
      const have = m[1].split("\n").filter((l) => l.trim());
      const want = catalogLines(root);
      if (have.join("\n") !== want.join("\n")) {
        const diff = want.find((l, i) => l !== have[i]) ?? have.find((l, i) => l !== want[i]) ?? "";
        out.push(`corpus/index.md: the catalog differs from the wiki pages' summaries (first difference: ${diff.slice(0, 80)}). Run bash corpus/lint.sh --index; never edit the catalog by hand.`);
      }
    }
  }

  const briefs = new Map();
  for (const folder of BRIEF_FOLDERS) {
    const dir = join(corpus, "briefs", folder);
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir)) {
      if (!f.endsWith(".md")) continue;
      const rel = `corpus/briefs/${folder}/${f}`;
      if (!/^\d{2,}-[a-z0-9]+(-[a-z0-9]+)*\.md$/.test(f)) out.push(`${rel}: a brief is named NN-lowercase-slug.md.`);
      const n = Number(f.match(/^\d+/)?.[0]);
      if (Number.isFinite(n)) briefs.set(rel, n);
      const text = read(root, rel);
      if (folder === "done" && !/^## Outcome/m.test(text)) out.push(`${rel}: a done brief carries its "## Outcome (YYYY-MM-DD)" note, added at the move.`);
      if (folder === "superseded" && !text.split("\n").slice(0, 6).some((l) => /^> Superseded\b/.test(l))) {
        out.push(`${rel}: a superseded brief opens with a "> Superseded on <date> by <what>." line under its H1.`);
      }
    }
  }

  if (base) {
    const listed = git(root, ["ls-tree", "-r", "--name-only", base, "corpus/briefs"]).out.split("\n").filter((p) => p.endsWith(".md"));
    const baseNumbers = new Set(listed.map((p) => Number(p.split("/").pop().match(/^\d+/)?.[0])).filter(Number.isFinite));
    for (const p of listed) {
      if (!/^corpus\/briefs\/(done|superseded)\//.test(p)) continue;
      if (!exists(root, p)) out.push(`${p}: a ${p.split("/")[2]} brief stays where it is (moved or deleted since ${short(root, base)}).`);
      else if (atBase(root, base, p) !== read(root, p)) out.push(`${p}: changed since ${short(root, base)}; a ${p.split("/")[2]} brief is final. Put new facts in the wiki or a new brief.`);
    }
    const max = Math.max(0, ...baseNumbers);
    const added = [...new Set(briefs.values())].filter((n) => !baseNumbers.has(n)).sort((a, b) => a - b);
    added.forEach((n, i) => {
      if (n !== max + 1 + i) out.push(`corpus/briefs: new brief number ${String(n).padStart(2, "0")}, but the next is ${String(max + 1 + i).padStart(2, "0")} (the highest across todo/, blocked/, done/ and superseded/ plus one).`);
    });
  }

  for (const rel of walk(corpus, root).filter((p) => p.endsWith(".md"))) {
    read(root, rel).split("\n").forEach((l, i) => {
      if (/\[\[[^\]\n]+\]\]/.test(l)) out.push(`${rel}:${i + 1}: a wikilink; write a relative markdown link.`);
    });
  }
  return out;
}

// 3. Hygiene: no secret anywhere; no machine path or denied word in a line added since the base.
export function checkHygiene(root, base, changed, env = process.env) {
  const out = [];
  const files = git(root, ["ls-files", "--cached", "--others", "--exclude-standard"]).out.split("\n").filter(Boolean);
  for (const rel of files) {
    if (/(^|\/)node_modules\//.test(rel) || !exists(root, rel) || statSync(join(root, rel)).size > 2_000_000) continue;
    const buf = readFileSync(join(root, rel));
    if (buf.includes(0)) continue;
    buf.toString("utf8").split("\n").forEach((l, i) => {
      const hit = SECRETS.find((s) => s.re.test(l));
      if (hit) out.push(`${rel}:${i + 1}: looks like a ${hit.name}. Remove it and rotate the secret.`);
    });
  }
  if (!base) return out;
  const pats = denyPatterns(env);
  const untracked = new Set(git(root, ["ls-files", "--others", "--exclude-standard"]).out.split("\n").filter(Boolean));
  const added = [];
  let file = "";
  let n = 0;
  const diff = git(root, ["diff", "-U0", "--no-color", "--no-ext-diff", base]);
  if (!diff.ok) out.push(`the diff since ${base} can't be read, so no added line was checked. git diff ${base} says why.`);
  for (const l of diff.out.split("\n")) {
    if (l.startsWith("+++ ")) file = l.replace(/^\+\+\+ (b\/)?/, "");
    else if (l.startsWith("@@")) n = Number(/\+(\d+)/.exec(l)?.[1] ?? 0);
    else if (l.startsWith("+")) added.push([file, n++, l.slice(1)]);
  }
  for (const rel of changed.filter((f) => untracked.has(f) && exists(root, f) && statSync(join(root, f)).isFile())) {
    if (/(^|\/)node_modules\//.test(rel)) continue;
    const buf = readFileSync(join(root, rel));
    if (!buf.includes(0)) buf.toString("utf8").split("\n").forEach((l, i) => added.push([rel, i + 1, l]));
  }
  for (const [rel, line, text] of added) {
    if (/\.test\.m?[jt]s$|(^|\/)fixtures?\//.test(rel)) continue;
    const hit = pats.find((p) => p.re.test(text));
    if (hit) out.push(`${rel}:${line}: adds a ${hit.name}. Name the repo or the skill, not a path on one machine.`);
  }
  return out;
}

// 4. Links and pointers in first-party text.
const FIRST_PARTY = new Set(["repo-instructions", "skill", "skill-ref", "agent", "product-doc", "catalog"]);
export function checkLinks(root) {
  const out = [];
  for (const row of inventory(root).filter((r) => FIRST_PARTY.has(r.tier))) {
    let fence = false;
    const skillDir = row.path.match(/^skills\/[^/]+\//)?.[0];
    const lines = read(root, row.path).split("\n");
    lines.forEach((line, i) => {
      if (/^\s*(```|~~~)/.test(line)) fence = !fence;
      if (fence) return;
      const at = `${row.path}:${i + 1}`;
      for (const m of line.replace(/`[^`]*`/g, "").matchAll(/\]\(([^)\s]+)\)/g)) {
        const target = m[1].split("#")[0];
        if (!target || /^(https?:|mailto:)/.test(m[1])) continue;
        if (!existsSync(resolve(root, dirname(row.path), target))) out.push(`${at}: the link ${m[1]} leads nowhere.`);
      }
      for (const m of line.matchAll(/`((?:\.\.\/)*references\/[^`\s<>*{}]+\.md)`/g)) {
        if (!skillDir) continue;
        const target = m[1].split("#")[0];
        const bare = target.replace(/^(\.\.\/)+/, "");
        const near = `${lines[i - 1] ?? ""} ${line}`;
        const named = skillNames(root).filter((s) => near.includes(s));
        const homes = [skillDir, ...named.map((s) => `skills/${s}/`)];
        if (!homes.some((h) => existsSync(join(root, h, bare))) && !existsSync(resolve(root, dirname(row.path), target))) {
          out.push(`${at}: points at ${m[1]}, which neither this skill nor a skill named on this or the line before has.`);
        }
      }
      if (row.tier === "repo-instructions") {
        for (const m of line.matchAll(/`((?:skills|scripts|hooks|docs|corpus|evals|house-style|agents|agent-sources|commands|test|\.claude-plugin)\/[^`\s]*)`/g)) {
          const target = m[1].replace(/[),.:;]+$/, "").split(/[:#]/)[0];
          if (/[<>*{}$]|\.\.\./.test(target)) continue;
          if (exists(root, target) || exists(root, join(dirname(row.path), target))) continue;
          if (git(root, ["check-ignore", "-q", target]).ok) continue;
          out.push(`${at}: names ${target}, which is not in the repo.`);
        }
      }
    });
  }
  return out;
}

let skillCache;
function skillNames(root) {
  if (!skillCache || skillCache.root !== root) {
    const dir = join(root, "skills");
    skillCache = { root, names: existsSync(dir) ? readdirSync(dir).filter((d) => existsSync(join(dir, d, "SKILL.md"))) : [] };
  }
  return skillCache.names;
}

// 5. Counts and indexes that drift from the files they describe.
export function checkDrift(root) {
  const out = [];
  if (exists(root, "README.md")) {
    const status = read(root, "README.md").split("\n").find((l) => l.startsWith("**Status:**")) ?? "";
    const said = Number(status.match(/(\d+) skills/)?.[1]);
    const real = existsSync(join(root, "skills")) ? readdirSync(join(root, "skills")).filter((d) => exists(root, `skills/${d}/SKILL.md`)).length : 0;
    if (Number.isFinite(said) && said !== real) out.push(`README.md: the Status line says ${said} skills; skills/ has ${real}.`);
  }
  if (exists(root, "evals/README.md")) {
    for (const line of read(root, "evals/README.md").split("\n")) {
      const m = line.match(/^\|\s*(\w+)\s*\|.*\|\s*(\d+)\s*\|\s*\[\w+\]\((\w+)\/README\.md\)\s*\|$/);
      if (!m || !exists(root, `evals/${m[3]}/cases.json`)) continue;
      const n = JSON.parse(read(root, `evals/${m[3]}/cases.json`)).cases?.length;
      if (n !== Number(m[2])) out.push(`evals/README.md: the ${m[1]} row says ${m[2]} cases; evals/${m[3]}/cases.json has ${n}.`);
    }
  }
  if (exists(root, "docs/README.md")) {
    const index = read(root, "docs/README.md");
    for (const rel of walk(join(root, "docs"), join(root, "docs")).filter((p) => p.endsWith(".md") && p !== "README.md")) {
      if (!index.includes(`](${rel})`)) out.push(`docs/README.md: docs/${rel} is not in the index table.`);
    }
  }
  return out;
}

// 6. A vendored file changes only with its record in ATTRIBUTION.md (a pin move or a local line).
export function checkVendored(root, changed) {
  if (!exists(root, "ATTRIBUTION.md") || changed.includes("ATTRIBUTION.md")) return [];
  const prefixes = vendoredPrefixes(read(root, "ATTRIBUTION.md"));
  const hit = changed.filter((f) => prefixes.some((p) => f.startsWith(p)));
  if (!hit.length) return [];
  return [
    `${hit[0]}${hit.length > 1 ? ` and ${hit.length - 1} more` : ""}: vendored, and changed without ATTRIBUTION.md. ` +
      `Move the pin with the procedure in docs/vendoring.md, or record each edited line under the source's note.`,
  ];
}

// 7. The owner's hard rules that a file can show.
export function checkPolicy(root) {
  const dir = join(root, ".github", "workflows");
  if (!existsSync(dir) || !readdirSync(dir).length) return [];
  return [
    ".github/workflows/: this repo has no CI, by the owner's rule: no GitHub Actions, runners or other GitHub automation. " +
      "Run npm run check locally; the plugin's Stop hook runs check:fast.",
  ];
}

function walk(dir, from) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name.startsWith(".")) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, from));
    else out.push(relative(from, p));
  }
  return out;
}

function short(root, base) {
  return base === "HEAD" ? "the last commit" : git(root, ["rev-parse", "--short", base]).out.trim() || base;
}

export function checkRepo(root, { base: explicit, env = process.env, today } = {}) {
  const base = resolveBase(root, explicit);
  if (explicit && !base) return { code: 2, base, sections: [["base", [`--base ${explicit} is not a commit`]]] };
  const changed = changedSince(root, base);
  const sections = [
    ["versions", [...checkVersionBumps(root, base, changed), ...checkHouseStyleChangelog(root)]],
    ["corpus", checkCorpus(root, base, today)],
    ["hygiene", checkHygiene(root, base, changed, env)],
    ["links", checkLinks(root)],
    ["drift", checkDrift(root)],
    ["vendored", checkVendored(root, changed)],
    ["policy", checkPolicy(root)],
  ];
  return { code: sections.some(([, p]) => p.length) ? 1 : 0, base, sections };
}

function main(argv) {
  const i = argv.indexOf("--base");
  const base = i >= 0 ? argv.splice(i, 2)[1] : undefined;
  const root = resolve(argv[0] ?? join(here, ".."));
  const r = checkRepo(root, { base });
  for (const [name, problems] of r.sections) {
    if (!problems.length) console.log(`ok    ${name}`);
    for (const p of problems) console.log(`FAIL  ${name}: ${p}`);
  }
  return r.code;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));

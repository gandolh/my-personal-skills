#!/usr/bin/env node
// Lists every agent-facing text file in the repo with its size, tier and how it
// reaches an agent's context. Usage:
//   node scripts/inventory-text.mjs            summary by tier, then every file
//   node scripts/inventory-text.mjs --json     one JSON array of rows
//   node scripts/inventory-text.mjs --summary  the summary only
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSkill } from '../skills/stocktake/scripts/measure.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const TEXT = /(\.md|\.mdc)$|^\.cursorrules$/;
const SKIP_DIRS = new Set(['.git', 'node_modules', 'runs', 'results']);

export const TIERS = {
  'repo-instructions': 'Rules for agents working on this repo',
  'catalog': 'Injected at session start by the corpus hook',
  'skill': 'First-party SKILL.md',
  'skill-ref': 'First-party skill reference file',
  'agent': 'First-party agent or command prompt',
  'vendored': 'Vendored upstream text, kept unedited',
  'product-doc': 'Docs for people adopting a skill or folder',
  'record': 'Project record: briefs, wiki, log, history, changelog, licences',
  'eval-case': 'Eval prompts and scenarios',
  'fixture': 'Test fixture',
};

export function vendoredPrefixes(attributionText) {
  const out = [];
  let inTable = false;
  for (const line of attributionText.split('\n')) {
    if (/^##\s+Vendored/.test(line)) { inTable = true; continue; }
    if (inTable && /^#{1,3}\s/.test(line)) break;
    if (!inTable || !line.startsWith('|')) continue;
    const cell = line.split('|')[1] ?? '';
    for (const m of cell.matchAll(/`([a-z0-9/.-]+)`/g)) {
      const name = m[1].replace(/\/$/, '');
      if (name.includes('/')) out.push(`skills/${name}/`);
      else out.push(`skills/${name}/`, `agents/${name}.md`);
    }
    if (/impeccable-\*/.test(cell)) out.push('agents/impeccable-');
    if (/comment-sicko/.test(cell)) out.push('agents/comment-sicko.md');
  }
  return [...new Set(out)];
}

export function tierOf(path, vendored) {
  const p = path.split(sep).join('/');
  const name = basename(p);
  if (/(^|\/)(fixtures|test)\//.test(p)) return 'fixture';
  if (vendored.some((v) => p.startsWith(v))) return 'vendored';
  if (name === 'CLAUDE.md' || name === 'AGENTS.md' || name === '.cursorrules' || p.startsWith('.cursor/rules/')) return 'repo-instructions';
  if (p === 'corpus/index.md') return 'catalog';
  if (p === 'corpus/routing.md') return 'repo-instructions';
  if (p.startsWith('corpus/') || p === 'docs/history.md' || name === 'CHANGELOG.md' || p === 'ATTRIBUTION.md' || name.startsWith('LICENSE')) return 'record';
  if (p.startsWith('evals/')) return name === 'README.md' ? 'repo-instructions' : 'eval-case';
  if (p.startsWith('docs/') || p === 'README.md' || p === 'scripts/README.md') return 'repo-instructions';
  if (p.startsWith('skills/')) return name === 'SKILL.md' && p.split('/').length === 3 ? 'skill' : 'skill-ref';
  if (p.startsWith('agents/') || p.startsWith('agent-sources/') || p.startsWith('commands/')) return 'agent';
  return 'product-doc';
}

function walk(dir, root, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(join(dir, entry.name), root, out);
    } else if (TEXT.test(entry.name)) {
      out.push(relative(root, join(dir, entry.name)));
    }
  }
  return out;
}

// Which reference files a skill's own markdown points at, by relative path or by file name.
function mentionedIn(skillDir, files) {
  const corpus = files.map((f) => readFileSync(f, 'utf8')).join('\n');
  return (file) => {
    const rel = relative(skillDir, file).split(sep).join('/');
    return corpus.includes(rel) || corpus.includes(basename(file));
  };
}

export function loadMode(row, ctx) {
  const p = row.path;
  if (row.tier === 'repo-instructions') {
    if (p === 'CLAUDE.md' || p === 'AGENTS.md' || p === '.cursorrules') return 'always';
    if (basename(p) === 'CLAUDE.md') return `lazy: when a file under ${dirname(p)}/ is read`;
    return 'on demand';
  }
  if (row.tier === 'catalog') return 'always: summaries injected by hooks/session-start.mjs';
  if (row.tier === 'skill' || (row.tier === 'vendored' && basename(p) === 'SKILL.md' && p.split('/').length === 3)) {
    return ctx.listed.get(p) ? 'description always; body on invoke' : 'invoked by name only (not listed)';
  }
  if (row.tier === 'skill-ref' || row.tier === 'vendored') {
    if (p.startsWith('agents/')) return 'description always; body on spawn';
    const skill = p.split('/').slice(0, 2).join('/');
    const reach = ctx.reach.get(skill);
    return reach && reach(resolve(ctx.root, p)) ? 'on demand: linked from the skill' : 'on demand: no link found';
  }
  if (row.tier === 'agent') {
    if (p.startsWith('agents/')) return 'description always; body on spawn';
    if (p.startsWith('commands/')) return 'on slash command';
    return 'installed into a repo by scripts/install-agents.mjs';
  }
  return 'on demand';
}

export function inventory(root) {
  const attribution = existsSync(join(root, 'ATTRIBUTION.md')) ? readFileSync(join(root, 'ATTRIBUTION.md'), 'utf8') : '';
  const vendored = vendoredPrefixes(attribution);
  const paths = walk(root, root, []).sort();
  const listed = new Map();
  const reach = new Map();
  const skillsDir = join(root, 'skills');
  if (existsSync(skillsDir)) {
    for (const name of readdirSync(skillsDir)) {
      const dir = join(skillsDir, name);
      if (!statSync(dir).isDirectory()) continue;
      const own = paths.filter((p) => p.startsWith(`skills/${name}/`)).map((p) => join(root, p));
      reach.set(`skills/${name}`, mentionedIn(dir, own));
      const skillFile = join(dir, 'SKILL.md');
      if (existsSync(skillFile)) listed.set(`skills/${name}/SKILL.md`, !parseSkill(readFileSync(skillFile, 'utf8')).disableModelInvocation);
    }
  }
  const ctx = { root, listed, reach };
  return paths.map((path) => {
    const row = { path, bytes: statSync(join(root, path)).size, tier: tierOf(path, vendored) };
    row.load = loadMode(row, ctx);
    return row;
  });
}

export function summarize(rows) {
  const by = new Map();
  for (const r of rows) {
    const s = by.get(r.tier) ?? { tier: r.tier, files: 0, bytes: 0 };
    s.files++;
    s.bytes += r.bytes;
    by.set(r.tier, s);
  }
  return Object.keys(TIERS).filter((t) => by.has(t)).map((t) => by.get(t));
}

function main(argv) {
  const root = resolve(here, '..');
  const rows = inventory(root);
  if (argv.includes('--json')) { console.log(JSON.stringify(rows, null, 2)); return 0; }
  const n = (x) => x.toLocaleString('en-US');
  console.log('tier'.padEnd(20) + 'files'.padStart(7) + 'bytes'.padStart(12) + '  what');
  for (const s of summarize(rows)) console.log(s.tier.padEnd(20) + String(s.files).padStart(7) + n(s.bytes).padStart(12) + `  ${TIERS[s.tier]}`);
  const total = rows.reduce((a, r) => a + r.bytes, 0);
  console.log('total'.padEnd(20) + String(rows.length).padStart(7) + n(total).padStart(12));
  if (argv.includes('--summary')) return 0;
  console.log();
  for (const r of rows) console.log(`${n(r.bytes).padStart(10)}  ${r.tier.padEnd(18)} ${r.path}  [${r.load}]`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));

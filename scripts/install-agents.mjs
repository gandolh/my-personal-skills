#!/usr/bin/env node
// Copies the workflow agents and their guard hook into the user's Claude Code folder.
//   node scripts/install-agents.mjs [--target <dir>] [--force]
//   --dry-run   print what it would write, and write nothing
//   --check     the same lines, and exit 1 when a file differs from the library's
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const WORKFLOW_AGENTS = [
  "brief-builder", "screen-capturer", "proposal-drawer", "brief-writer", "brief-auditor", "owner-steps", "code-finder",
];
const PLACEHOLDER = "${CLAUDE_PLUGIN_ROOT}/hooks/agent-guard.mjs";
const SKILLS_PLACEHOLDER = "${CLAUDE_PLUGIN_ROOT}/skills";
const STAMP = "# Installed by personal-skills scripts/install-agents.mjs. Edit the library's copy and re-run it.";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function parseArgs(argv) {
  const opts = { dryRun: false, check: false, force: false, target: join(homedir(), ".claude") };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--dry-run") opts.dryRun = true;
    else if (argv[i] === "--check") opts.dryRun = opts.check = true;
    else if (argv[i] === "--force") opts.force = true;
    else if (argv[i] === "--target" && argv[i + 1]) opts.target = resolve(argv[++i]);
    else throw new Error(`unknown argument ${argv[i]}`);
  }
  return opts;
}

export function installedText(source, guardPath, skillsPath) {
  if (!source.startsWith("---\n")) throw new Error("no frontmatter");
  if (!source.includes(PLACEHOLDER)) throw new Error(`no ${PLACEHOLDER} to rewrite`);
  if (/["'$`\\]/.test(guardPath)) throw new Error(`the guard's path can't hold quotes, $, backticks or backslashes: ${guardPath}`);
  const text = source.slice(4).split(PLACEHOLDER).join(guardPath).split(SKILLS_PLACEHOLDER).join(skillsPath);
  return `---\n${STAMP}\n${text}`;
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`${err.message}\nusage: node scripts/install-agents.mjs [--dry-run | --check] [--target <dir>] [--force]`);
    return 2;
  }
  const guardSrc = join(root, "hooks", "agent-guard.mjs");
  const guardDst = join(opts.target, "hooks", "personal-skills", "agent-guard.mjs");
  const plan = [];

  const guardText = readFileSync(guardSrc, "utf8");
  const guardNow = existsSync(guardDst) ? readFileSync(guardDst, "utf8") : null;
  plan.push({ action: guardNow === null ? "write" : guardNow === guardText ? "same" : "update", path: guardDst, copy: guardSrc });

  for (const name of WORKFLOW_AGENTS) {
    const dst = join(opts.target, "agents", `${name}.md`);
    const text = installedText(readFileSync(join(root, "agent-sources", `${name}.md`), "utf8"), guardDst, join(root, "skills"));
    const now = existsSync(dst) ? readFileSync(dst, "utf8") : null;
    let action = now === null ? "write" : now === text ? "same" : "update";
    if (action === "update" && !now.includes(STAMP) && !opts.force) action = "keep";
    plan.push({ action, path: dst, text });
  }

  for (const p of plan) {
    const note = p.action === "keep" ? "  (not written by this script; --force replaces it)" : "";
    console.log(`${opts.dryRun ? "dry-run " : ""}${p.action.padEnd(6)} ${p.path}${note}`);
    if (opts.dryRun || p.action === "same" || p.action === "keep") continue;
    mkdirSync(dirname(p.path), { recursive: true });
    if (p.copy) copyFileSync(p.copy, p.path);
    else writeFileSync(p.path, p.text);
  }
  if (opts.check) return plan.some((p) => p.action !== "same") ? 1 : 0;
  const kept = plan.filter((p) => p.action === "keep").length;
  if (!opts.dryRun) console.log("New sessions pick the agents up; a running session doesn't.");
  return kept ? 1 : 0;
}

if (process.argv[1]?.endsWith("install-agents.mjs")) process.exit(main());

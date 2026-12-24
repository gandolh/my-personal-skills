#!/usr/bin/env node
// The repo's one gate.
//   npm run check        every step below, tests included
//   npm run check:fast   the static steps only (Node, corpus lint, repo checks); the
//                        plugin's Stop hook runs it before a turn ends, and never runs tests,
//                        so a Node other than .nvmrc's is a warning there
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { vendoredPrefixes } from "./inventory-text.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const INSTALLS = [".", "house-style", "test/skill-code"];

export function nodeProblem(running, pinned) {
  const parse = (v) => v.replace(/^v/, "").trim().split(".").map(Number);
  const [rm, rn, rp] = parse(running);
  const [pm, pn, pp] = parse(pinned);
  if (rm === pm && (rn > pn || (rn === pn && rp >= pp))) return null;
  return (
    `Node ${running} runs here; .nvmrc pins ${pinned}. On another major some tests fail with ` +
    `misleading assertion errors (two audit-dependencies tests on Node 22). Run \`nvm use\` first.`
  );
}

/** The fast path runs no tests, so another Node is only a warning there; the full check fails on it. */
export function nodeStep(running, pinned, fast) {
  const p = nodeProblem(running, pinned);
  if (!p) return { ok: true, out: "" };
  return fast ? { ok: true, warn: true, out: `${p} The fast check runs no tests, so it goes on.` } : { ok: false, out: p };
}

export function testFiles(rootDir, ls) {
  const vendored = vendoredPrefixes(existsSync(join(rootDir, "ATTRIBUTION.md")) ? readFileSync(join(rootDir, "ATTRIBUTION.md"), "utf8") : "");
  return ls
    .filter((f) => /\.test\.m?js$/.test(f))
    .filter((f) => !f.startsWith("house-style/") && !/(^|\/)(node_modules|fixtures)\//.test(f))
    .filter((f) => !vendored.some((v) => f.startsWith(v)));
}

function sh(cmd, args, cwd = root) {
  const t = Date.now();
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8", env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" } });
  return { ok: r.status === 0, out: `${r.stdout ?? ""}${r.stderr ?? ""}${r.error ? String(r.error) : ""}`, s: (Date.now() - t) / 1000 };
}

function steps(fast) {
  const list = [
    ["node version", () => nodeStep(process.versions.node, readFileSync(join(root, ".nvmrc"), "utf8").trim(), fast)],
    ["corpus lint", () => sh("bash", ["corpus/lint.sh"])],
    ["repo checks", () => sh(process.execPath, ["scripts/check-repo.mjs"])],
  ];
  if (fast) return list;
  list.push(
    ["installs", () => {
      const missing = INSTALLS.filter((d) => !existsSync(join(root, d, "node_modules")));
      return { ok: !missing.length, out: missing.map((d) => `missing ${join(d, "node_modules")}: run npm ci${d === "." ? "" : ` --prefix ${d}`}`).join("\n"), s: 0 };
    }],
    ["tests", () => {
      const ls = sh("git", ["ls-files", "--cached", "--others", "--exclude-standard"]).out.split("\n");
      return sh(process.execPath, ["--test", ...testFiles(root, ls)]);
    }],
    ["models", () => sh(process.execPath, ["house-style/bin/check-models.mjs"])],
    ["house-style tests", () => sh("npm", ["test", "--silent"], join(root, "house-style"))],
  );
  return list;
}

function main(argv) {
  const fast = argv.includes("--fast");
  let failed = 0;
  for (const [name, fn] of steps(fast)) {
    const r = fn();
    console.log(`${r.warn ? "WARN" : r.ok ? "ok  " : "FAIL"}  ${name}${r.s ? ` (${r.s.toFixed(1)} s)` : ""}`);
    if (r.warn) console.log(`      ${r.out}`);
    if (!r.ok) {
      failed++;
      const lines = r.out.trimEnd().split("\n");
      const shown = name === "corpus lint" || name === "repo checks" ? lines.filter((l) => /FAIL|WARN|DIFFERS|MISSING/.test(l)) : lines.slice(-40);
      console.log(shown.map((l) => `      ${l}`).join("\n"));
    }
  }
  console.log(failed ? `\ncheck${fast ? ":fast" : ""}: ${failed} step(s) failed` : `\ncheck${fast ? ":fast" : ""}: clean`);
  return failed ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));

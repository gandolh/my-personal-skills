#!/usr/bin/env node
import { readFileSync } from "node:fs";

const USAGE = `usage: node scripts/list-install-scripts.mjs <package-lock.json>...

Lists the packages each npm lockfile (v2 or v3) marks "hasInstallScript": true,
one line each, sorted by lockfile, name and version:
  <lockfile> <name> <version> direct|transitive|workspace [dev] [optional] [dev-optional] [os:<list>]
direct: the root package or a workspace names it and resolves to this copy.
Exit 0 when every file was read, 1 when one couldn't be read or parsed, 2 on bad usage.`;
const DEP_FIELDS = ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"];
const NM = "node_modules/";

function nameOf(path, entry) {
  const i = path.lastIndexOf(NM);
  return i === -1 ? (entry.name ?? path) : path.slice(i + NM.length);
}

function resolveFrom(packages, from, name) {
  let dir = from;
  for (;;) {
    const key = dir ? `${dir}/${NM}${name}` : `${NM}${name}`;
    if (key in packages) return packages[key].link ? packages[key].resolved : key;
    if (!dir) return undefined;
    const cut = dir.lastIndexOf("/");
    dir = cut === -1 ? "" : dir.slice(0, cut);
  }
}

function directPaths(packages) {
  const direct = new Set();
  for (const [path, entry] of Object.entries(packages)) {
    if (path.includes(NM) || entry.link) continue;
    for (const field of DEP_FIELDS) {
      for (const name of Object.keys(entry[field] ?? {})) {
        const hit = resolveFrom(packages, path, name);
        if (hit !== undefined) direct.add(hit);
      }
    }
  }
  return direct;
}

function listOne(file) {
  const lock = JSON.parse(readFileSync(file, "utf8"));
  const packages = lock?.packages;
  if (packages === null || typeof packages !== "object" || Array.isArray(packages)) {
    throw new Error(`no "packages" map (lockfileVersion ${lock?.lockfileVersion ?? "missing"}; v2 or v3 is needed)`);
  }
  const direct = directPaths(packages);
  const seen = new Map();
  for (const [path, entry] of Object.entries(packages)) {
    if (path === "" || entry?.hasInstallScript !== true) continue;
    const name = nameOf(path, entry);
    const version = entry.version ?? "-";
    const kind = !path.includes(NM) ? "workspace" : direct.has(path) ? "direct" : "transitive";
    const flags = [];
    if (entry.dev) flags.push("dev");
    if (entry.optional) flags.push("optional");
    if (entry.devOptional) flags.push("dev-optional");
    if (Array.isArray(entry.os)) flags.push(`os:${entry.os.join(",")}`);
    const key = `${name}\0${version}`;
    const prior = seen.get(key);
    if (!prior || (prior.kind === "transitive" && kind !== "transitive")) seen.set(key, { name, version, kind, flags });
  }
  return [...seen.values()];
}

const files = process.argv.slice(2);
if (files.length === 0 || files.some((f) => f.startsWith("-"))) {
  console.error(USAGE);
  process.exit(2);
}

const rows = [];
let failed = 0;
for (const file of files) {
  try {
    for (const r of listOne(file)) rows.push({ file, ...r });
  } catch (e) {
    failed++;
    console.error(`ERROR  ${file}: ${e.code === "ENOENT" ? "no such file" : e.message}`);
  }
}
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
rows.sort(
  (a, b) => cmp(a.file, b.file) || cmp(a.name, b.name) || a.version.localeCompare(b.version, "en", { numeric: true }),
);
if (rows.length) console.log(rows.map((r) => [r.file, r.name, r.version, r.kind, ...r.flags].join(" ")).join("\n"));
console.error(
  `read ${files.length - failed} of ${files.length} lockfiles; ${rows.length} packages with an install script`,
);
process.exit(failed ? 1 : 0);

#!/usr/bin/env node
import { execFile, execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { gunzipSync } from "node:zlib";

const USAGE = `usage: node scripts/audit-dependencies.mjs <repo>...

Audits the dependencies in each git checkout's tracked files, read-only:
  package-lock.json              npm audit --package-lock-only; "app" when a workspace that isn't a
                                 docs site reaches the package through its dependencies, else "build"
  Cargo.lock, uv.lock,           OSV querybatch, registry packages and exact pins only: the advisory
  requirements*.txt              and the first fixed version
  FROM and image: lines, .nvmrc, a Node older than its line's last security release (nodejs.org); a
  mise.toml                      Node, Debian, Alpine, Ubuntu or NixOS release out of support or
                                 within 60 days of it (endoflife.date)
  .nvmrc, mise.toml              an .nvmrc with no mise.toml in its folder, or a mise.toml there
                                 whose node under [tools] is another number
  electron, playwright-core      an Electron line out of support (endoflife.date); a Chromium more
                                 than 6 majors behind Chrome (Playwright's browser list, from npm)
stdout: one line per finding, "<repo> <kind> <file>[:<line>] <severity|-> <package>@<version> <detail>",
then "unchecked" lines (a floating tag, an image named by a variable with no value, an unpinned
requirement, better-sqlite3's SQLite), then "accepted" lines. "<!-- audit-accepted: <package>@<version> <YYYY-MM-DD> -->" in a tracked
corpus/wiki/*.md accepts the findings for that exact version. stderr: counts and failed sources.
Sends package names and versions to npm and OSV, and product names to endoflife.date. A workspace's
own name never leaves. Base URLs, for a mirror: AUDIT_NPM_REGISTRY, AUDIT_OSV_API, AUDIT_NODE_DIST,
AUDIT_EOL_API.
Exit 0 when every repo is clean, 1 when there is a finding, 2 when a source couldn't be read or on
bad usage.`;

const baseUrl = (name, fallback) => (process.env[name] || fallback).replace(/\/+$/, "");
const NPM = baseUrl("AUDIT_NPM_REGISTRY", "https://registry.npmjs.org");
const OSV = baseUrl("AUDIT_OSV_API", "https://api.osv.dev");
const NODE_DIST = baseUrl("AUDIT_NODE_DIST", "https://nodejs.org/dist");
const EOL = baseUrl("AUDIT_EOL_API", "https://endoflife.date/api");
const SOON_DAYS = 60;
const CHROMIUM_LAG = 6;
const NM = "node_modules/";
const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);
const TODAY = isoDay(Date.now());
const SOON = isoDay(Date.now() + SOON_DAYS * 86_400_000);
const KINDS = ["npm", "osv", "node", "os", "electron", "chromium"];
const SEVERITY_RANK = { critical: 4, high: 3, moderate: 2, medium: 2, low: 1 };
const DOCS_DEPS = ["@docusaurus/core", "@astrojs/starlight", "vitepress"];
const DOCS_DIR = /^(docs?|docs-site|documentation)$/;
const CRATES_IO =
  /^(registry\+https:\/\/github\.com\/rust-lang\/crates\.io-index|sparse\+https:\/\/index\.crates\.io\/)$/;
const PYPI = /^source = \{ registry = "https:\/\/pypi\.org\/simple\/?" \}$/m;
const ACCEPTED = /<!--\s*audit-accepted:\s*(\S+)@(\S+)\s+(\d{4}-\d{2}-\d{2})\s*-->/g;

const failure = (source, message) => Object.assign(new Error(message), { source });

async function request(source, url, init) {
  let res;
  try {
    res = await fetch(url, { ...init, signal: AbortSignal.timeout(120_000) });
  } catch (e) {
    throw failure(source, `${e.cause?.code ?? e.cause?.message ?? e.message} (${url})`);
  }
  if (!res.ok) throw failure(source, `${res.status} ${res.statusText} (${url})`);
  return res;
}

async function getJson(source, url, init) {
  const res = await request(source, url, init);
  try {
    return await res.json();
  } catch {
    throw failure(source, `answered with something that isn't JSON (${url})`);
  }
}

const memo = new Map();
function once(key, load) {
  if (!memo.has(key)) memo.set(key, load());
  return memo.get(key);
}
const nodeIndex = () => once("node", () => getJson("nodejs.org", `${NODE_DIST}/index.json`));
const eolCycles = (product) => once(`eol ${product}`, () => getJson("endoflife.date", `${EOL}/${product}.json`));
const osvVuln = (id) => once(`osv ${id}`, () => getJson("OSV", `${OSV}/v1/vulns/${encodeURIComponent(id)}`));
const playwrightBrowsers = (version) =>
  once(`playwright ${version}`, async () => {
    const url = `${NPM}/playwright-core/-/playwright-core-${version}.tgz`;
    const res = await request("npm", url);
    const text = fileInTarball(Buffer.from(await res.arrayBuffer()), "package/browsers.json");
    if (text === undefined) throw failure("npm", `no package/browsers.json in ${url}`);
    return JSON.parse(text).browsers ?? [];
  });

function fileInTarball(tgz, wanted) {
  const tar = gunzipSync(tgz);
  const field = (header, from, to) => header.subarray(from, to).toString("utf8").replace(/\0.*$/s, "");
  for (let at = 0; at + 512 <= tar.length;) {
    const header = tar.subarray(at, at + 512);
    if (header.every((b) => b === 0)) return undefined;
    const prefix = field(header, 345, 500);
    const name = prefix ? `${prefix}/${field(header, 0, 100)}` : field(header, 0, 100);
    const size = parseInt(field(header, 124, 136).trim() || "0", 8);
    if (name === wanted) return tar.subarray(at + 512, at + 512 + size).toString("utf8");
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return undefined;
}

function versionParts(v) {
  const s = String(v).trim().replace(/^v/i, "").split("+")[0];
  const m = /^(\d+(?:\.\d+)*)[-.]?(.*)$/.exec(s);
  const main = m ? m[1].split(".").map(Number) : [];
  const rest = m ? m[2] : s;
  const pre = rest ? rest.split(/[.-]/).flatMap((t) => t.match(/\d+|\D+/g) ?? []) : [];
  const tokens = pre.map((t) => (/^\d+$/.test(t) ? Number(t) : t.toLowerCase()));
  return { main, pre: tokens, rank: tokens.length === 0 ? 0 : tokens[0] === "post" ? 1 : -1 };
}

function compareVersions(a, b) {
  const x = versionParts(a);
  const y = versionParts(b);
  for (let i = 0; i < Math.max(x.main.length, y.main.length); i++) {
    const d = (x.main[i] ?? 0) - (y.main[i] ?? 0);
    if (d) return Math.sign(d);
  }
  if (x.rank !== y.rank) return Math.sign(x.rank - y.rank);
  for (let i = 0; i < Math.max(x.pre.length, y.pre.length); i++) {
    const p = x.pre[i];
    const q = y.pre[i];
    if (p === q) continue;
    if (p === undefined || q === undefined) return p === undefined ? -1 : 1;
    if (typeof p !== typeof q) return typeof p === "number" ? -1 : 1;
    return p < q ? -1 : 1;
  }
  return 0;
}

function inRange(version, range) {
  if (typeof range !== "string" || !range.trim() || range.trim() === "*") return true;
  return range.split("||").some((part) => {
    const hyphen = /^\s*(\S+)\s+-\s+(\S+)\s*$/.exec(part);
    const comparators = hyphen ? [`>=${hyphen[1]}`, `<=${hyphen[2]}`] : part.trim().split(/\s+/);
    return comparators.every((c) => {
      const m = /^(<=|>=|<|>|=)?v?(\d+(?:\.\d+){0,2}(?:-[0-9A-Za-z.-]+)?)$/.exec(c);
      if (!m) return true;
      const d = compareVersions(version, m[2]);
      if (m[1] === "<") return d < 0;
      if (m[1] === "<=") return d <= 0;
      if (m[1] === ">") return d > 0;
      if (m[1] === ">=") return d >= 0;
      return d === 0;
    });
  });
}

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

function isDocsSite(path, entry) {
  const deps = { ...entry.dependencies, ...entry.devDependencies };
  return DOCS_DIR.test(path.split("/").pop()) || DOCS_DEPS.some((d) => d in deps);
}

function reachedByApps(packages) {
  const stack = [];
  const follow = (from, names) => {
    for (const name of names) {
      const hit = resolveFrom(packages, from, name);
      if (hit !== undefined) stack.push(hit);
    }
  };
  for (const [path, entry] of Object.entries(packages)) {
    if (path.includes(NM) || entry.link || isDocsSite(path, entry)) continue;
    follow(path, Object.keys({ ...entry.dependencies, ...entry.optionalDependencies }));
  }
  const seen = new Set();
  while (stack.length) {
    const path = stack.pop();
    if (seen.has(path)) continue;
    seen.add(path);
    const entry = packages[path] ?? {};
    follow(path, Object.keys({ ...entry.dependencies, ...entry.optionalDependencies, ...entry.peerDependencies }));
  }
  return seen;
}

function npmAudit(cwd) {
  const args = ["audit", "--json", "--package-lock-only", `--registry=${NPM}/`, "--no-update-notifier"];
  return new Promise((resolve, reject) => {
    execFile(
      "npm",
      [...args, "--fetch-retries=0"],
      { cwd, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
      (error, stdout, stderr) => {
        let report;
        try {
          report = JSON.parse(stdout);
        } catch {
          report = undefined;
        }
        if (report?.auditReportVersion === 2 && report.vulnerabilities && report.metadata) return resolve(report);
        const why =
          report?.error?.summary ||
          report?.message ||
          (error?.code === "ENOENT" ? "npm is not installed" : stderr.trim().split("\n").pop() || "no audit report");
        reject(failure("npm", why));
      },
    );
  });
}

function countText(counts) {
  const parts = ["critical", "high", "moderate", "low", "info"]
    .filter((s) => counts[s])
    .map((s) => `${counts[s]} ${s}`);
  return parts.length ? `${counts.total} (${parts.join(", ")})` : `${counts.total ?? 0}`;
}

async function auditNpm(ctx, file, packages) {
  const report = await npmAudit(join(ctx.repo, dirname(file)));
  ctx.npmCounts.push(`${file} ${countText(report.metadata.vulnerabilities ?? {})}`);
  const app = reachedByApps(packages);
  for (const [name, vuln] of Object.entries(report.vulnerabilities)) {
    const advisories = (vuln.via ?? []).filter((v) => typeof v === "object");
    const versions = new Map();
    for (const path of vuln.nodes ?? []) {
      const version = packages[path]?.version;
      if (version) versions.set(version, versions.get(version) || app.has(path));
    }
    for (const [version, inApp] of versions) {
      for (const a of advisories) {
        if (!inRange(version, a.range)) continue;
        const id = a.url ? a.url.split("/").pop() : `npm-${a.source}`;
        ctx.finding("npm", file, a.severity ?? "-", name, version, `${inApp ? "app" : "build"} ${id} ${a.title}`);
      }
    }
  }
}

async function checkNatives(ctx, file, packages) {
  const found = { electron: new Map(), "playwright-core": new Map(), "better-sqlite3": new Map() };
  const app = reachedByApps(packages);
  for (const [path, entry] of Object.entries(packages)) {
    const name = nameOf(path, entry);
    if (!path.includes(NM) || !(name in found) || !entry.version) continue;
    found[name].set(entry.version, found[name].get(entry.version) || app.has(path));
  }
  const reach = (name, version) => (found[name].get(version) ? "app" : "build");
  for (const version of found["better-sqlite3"].keys()) {
    ctx.note(file, `better-sqlite3@${version}: bundles its own SQLite, check its version by hand`);
  }
  for (const version of found.electron.keys()) {
    await ctx.attempt("endoflife.date", file, async () => {
      const major = version.split(".")[0];
      const cycle = (await eolCycles("electron")).find((c) => String(c.cycle) === major);
      if (!cycle) return ctx.note(file, `electron@${version}: line ${major} isn't in endoflife.date's list`);
      if (cycle.eol === true || (typeof cycle.eol === "string" && cycle.eol <= TODAY)) {
        const since = cycle.eol === true ? "" : ` since ${cycle.eol}`;
        ctx.finding("electron", file, "-", "electron", version, `${reach("electron", version)} out of support${since}`);
      }
    });
  }
  for (const version of found["playwright-core"].keys()) {
    await ctx.attempt("npm", file, async () => {
      const browsers = await playwrightBrowsers(version);
      const chromium = browsers.find((b) => b.name === "chromium")?.browserVersion;
      if (!chromium) return ctx.note(file, `playwright-core@${version}: its browser list names no Chromium`);
      const chrome = Math.max(...(await eolCycles("chrome")).map((c) => Number(c.cycle)).filter(Number.isFinite));
      const major = Number(chromium.split(".")[0]);
      if (chrome - major > CHROMIUM_LAG) {
        const lag = `Chromium ${major}, ${chrome - major} majors behind Chrome ${chrome}`;
        ctx.finding("chromium", file, "-", "playwright-core", version, `${reach("playwright-core", version)} ${lag}`);
      }
    });
  }
}

function cargoPackages(text) {
  return text
    .split(/^\[\[package\]\]$/m)
    .slice(1)
    .map((block) => ({
      name: /^name = "([^"]+)"$/m.exec(block)?.[1],
      version: /^version = "([^"]+)"$/m.exec(block)?.[1],
      source: /^source = "([^"]+)"$/m.exec(block)?.[1],
    }))
    .filter((p) => p.name && p.version && CRATES_IO.test(p.source ?? ""))
    .map((p) => ({ ecosystem: "crates.io", name: p.name, version: p.version }));
}

const pypiName = (name) => name.toLowerCase().replace(/[-_.]+/g, "-");

function uvPackages(text) {
  return text
    .split(/^\[\[package\]\]$/m)
    .slice(1)
    .filter((block) => PYPI.test(block))
    .map((block) => ({
      name: /^name = "([^"]+)"$/m.exec(block)?.[1],
      version: /^version = "([^"]+)"$/m.exec(block)?.[1],
    }))
    .filter((p) => p.name && p.version)
    .map((p) => ({ ecosystem: "PyPI", name: pypiName(p.name), version: p.version }));
}

function requirementPins(ctx, file, text) {
  const pins = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    const start = i;
    while (line.trimEnd().endsWith("\\") && i + 1 < lines.length) line = `${line.trimEnd().slice(0, -1)} ${lines[++i]}`;
    const requirement = line
      .replace(/(^|\s)#.*$/, "")
      .replace(/\s--hash=\S+/g, "")
      .trim();
    if (!requirement || requirement.startsWith("-")) continue;
    const pin = /^([A-Za-z0-9][A-Za-z0-9._-]*)\s*(?:\[[^\]]*\])?\s*===?\s*([A-Za-z0-9.!+_-]+)\s*(?:;.*)?$/.exec(
      requirement,
    );
    if (pin) pins.push({ ecosystem: "PyPI", name: pypiName(pin[1]), version: pin[2] });
    else ctx.note(`${file}:${start + 1}`, `${requirement}: not an exact pin`);
  }
  return pins;
}

async function osvIds(queries) {
  const ids = queries.map(() => []);
  for (let from = 0; from < queries.length; from += 1000) {
    const batch = queries.slice(from, from + 1000);
    let pending = batch.map((_, i) => ({ i, token: undefined }));
    while (pending.length) {
      const body = {
        queries: pending.map(({ i, token }) => ({
          package: { name: batch[i].name, ecosystem: batch[i].ecosystem },
          version: batch[i].version,
          ...(token ? { page_token: token } : {}),
        })),
      };
      const init = { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) };
      const answer = await getJson("OSV", `${OSV}/v1/querybatch`, init);
      if (!Array.isArray(answer?.results) || answer.results.length !== pending.length) {
        throw failure("OSV", "querybatch didn't answer one result per query");
      }
      const next = [];
      answer.results.forEach((result, k) => {
        const { i } = pending[k];
        ids[from + i].push(...(result.vulns ?? []).map((v) => v.id));
        if (result.next_page_token) next.push({ i, token: result.next_page_token });
      });
      pending = next;
    }
  }
  return ids;
}

function osvSeverity(vuln) {
  const label = vuln.database_specific?.severity;
  if (typeof label === "string") return label.toLowerCase();
  const informational = (vuln.affected ?? []).map((a) => a.database_specific?.informational).find(Boolean);
  return informational ? String(informational) : "-";
}

const higher = (a, b) => ((SEVERITY_RANK[b] ?? 0) > (SEVERITY_RANK[a] ?? 0) || a === "-" ? b : a);

function firstFixed(vuln, query) {
  const same = (name) => (query.ecosystem === "PyPI" ? pypiName(name) : name) === query.name;
  const fixed = (vuln.affected ?? [])
    .filter((a) => a.package?.ecosystem === query.ecosystem && same(a.package.name ?? ""))
    .flatMap((a) => (a.ranges ?? []).flatMap((r) => (r.events ?? []).map((e) => e.fixed)))
    .filter((f) => f && compareVersions(f, query.version) > 0)
    .sort(compareVersions);
  return fixed[0] ?? "none";
}

async function auditOsv(ctx, queries) {
  const unique = new Map();
  for (const { file, ...query } of queries) {
    const key = `${query.ecosystem} ${query.name} ${query.version}`;
    if (!unique.has(key)) unique.set(key, { query, files: [] });
    unique.get(key).files.push(file);
  }
  const entries = [...unique.values()];
  const ids = await osvIds(entries.map((e) => e.query));
  for (const [k, { query, files }] of entries.entries()) {
    const groups = [];
    for (const id of ids[k]) {
      const vuln = await osvVuln(id);
      if (vuln.withdrawn) continue;
      const names = [id, ...(vuln.aliases ?? [])];
      const group = groups.find((g) => names.some((n) => g.names.has(n)));
      if (group) {
        group.severity = higher(group.severity, osvSeverity(vuln));
        for (const n of names) group.names.add(n);
      } else groups.push({ vuln, severity: osvSeverity(vuln), names: new Set(names) });
    }
    for (const { vuln, severity } of groups) {
      const detail = `fixed:${firstFixed(vuln, query)} ${vuln.id} ${vuln.summary ?? ""}`.trim();
      for (const file of files) ctx.finding("osv", file, severity, query.name, query.version, detail);
    }
  }
}

const isDockerfile = (name) => /^(Dockerfile|Containerfile)(\..+)?$/.test(name) || name.endsWith(".Dockerfile");
const isYaml = (name) => /\.ya?ml$/.test(name);

function substitute(ref, vars) {
  return ref.replace(
    /\$\{([A-Za-z_]\w*)(?::?-([^}]*))?\}|\$([A-Za-z_]\w*)/g,
    (m, a, dflt, b) => vars.get(a ?? b) ?? dflt ?? m,
  );
}

function imageRefs(file, text) {
  const refs = new Map();
  const add = (ref, line) => {
    if (!refs.has(ref)) refs.set(ref, line);
  };
  const lines = text.split("\n");
  if (isDockerfile(basename(file))) {
    const args = new Map();
    const stages = new Set(["scratch"]);
    lines.forEach((raw, i) => {
      const arg = /^\s*ARG\s+([A-Za-z_]\w*)=("?)([^"\s]*)\2/i.exec(raw);
      if (arg && !args.has(arg[1])) args.set(arg[1], arg[3]);
      const from = /^\s*FROM\s+(?:--\S+\s+)*(\S+)(?:\s+AS\s+(\S+))?/i.exec(raw);
      if (!from) return;
      const ref = substitute(from[1], args);
      if (!stages.has(ref.toLowerCase())) add(ref, i + 1);
      if (from[2]) stages.add(from[2].toLowerCase());
    });
  } else {
    lines.forEach((raw, i) => {
      const image = /^\s*(?:-\s*)?image:\s*["']?((?:\$\{\{.*?\}\}|[^"'\s#])+)/.exec(raw);
      if (image) add(substitute(image[1], new Map()), i + 1);
    });
  }
  return [...refs].map(([ref, line]) => ({ ref, where: `${file}:${line}` }));
}

function parseImage(ref) {
  const plain = ref.split("@")[0];
  const slash = plain.lastIndexOf("/");
  const colon = plain.lastIndexOf(":");
  const path = colon > slash ? plain.slice(0, colon) : plain;
  return {
    name: path.slice(slash + 1).toLowerCase(),
    tag: colon > slash ? plain.slice(colon + 1).toLowerCase() : "latest",
  };
}

function supportText(end) {
  if (end === true) return "out of support";
  if (typeof end !== "string") return undefined;
  if (end <= TODAY) return `out of support since ${end}`;
  if (end <= SOON) return `leaves support on ${end}`;
  return undefined;
}

async function checkNode(ctx, where, version, floating) {
  const parts = version.split(".");
  const major = parts[0];
  await ctx.attempt("endoflife.date", where, async () => {
    const cycle = (await eolCycles("nodejs")).find((c) => String(c.cycle) === major);
    const text = supportText(cycle?.eol);
    if (text) ctx.finding("node", where, "-", "node", version, `the ${major} line, ${text}`);
  });
  if (parts.length === 1) return floating.push("Node version");
  await ctx.attempt("nodejs.org", where, async () => {
    const line = (await nodeIndex())
      .map((r) => ({ ...r, version: String(r.version).replace(/^v/, "") }))
      .filter((r) => r.version.split(".")[0] === major)
      .sort((a, b) => compareVersions(b.version, a.version));
    const effective = parts.length === 3 ? version : line.find((r) => r.version.startsWith(`${version}.`))?.version;
    if (!effective) return ctx.note(where, `node ${version}: not in Node's release list`);
    const newer = line.filter((r) => r.security && compareVersions(r.version, effective) > 0);
    if (newer.length === 0) return;
    const count = `${newer.length} security release${newer.length === 1 ? "" : "s"}`;
    ctx.finding("node", where, "-", "node", version, `${count} behind ${newer[0].version} (${newer[0].date})`);
  });
}

async function codenames() {
  const map = new Map();
  for (const product of ["debian", "ubuntu"]) {
    for (const c of await eolCycles(product)) {
      const word = String(c.codename ?? "")
        .split(" ")[0]
        .toLowerCase();
      if (word) map.set(word, { product, cycle: String(c.cycle) });
    }
  }
  return map;
}

async function distroOf(name, tag) {
  const tokens = tag.split(/[-_]/);
  if (name === "debian" || name === "ubuntu" || name === "alpine") {
    const product = name === "alpine" ? "alpine-linux" : name;
    const first = tokens[0];
    if (/^\d/.test(first)) {
      const cycle = name === "debian" ? first.split(".")[0] : first.split(".").slice(0, 2).join(".");
      return { product, cycle };
    }
    const named = (await codenames()).get(first);
    return named?.product === product ? named : { floating: `${name[0].toUpperCase()}${name.slice(1)} release` };
  }
  const nixos = /(?:^|[-_.])nixos-?(\d{2}\.\d{2})/.exec(tag);
  if (nixos) return { product: "nixos", cycle: nixos[1] };
  const alpine = tokens.map((t) => /^alpine(\d+\.\d+)/.exec(t)).find(Boolean);
  if (alpine) return { product: "alpine-linux", cycle: alpine[1] };
  const names = await codenames();
  const named = tokens.map((t) => names.get(t)).find(Boolean);
  if (named) return named;
  if (tokens.includes("alpine")) return { floating: "Alpine release" };
  if (name === "node") return { floating: "Debian release" };
  return undefined;
}

async function checkDistro(ctx, where, ref, distro) {
  const cycle = (await eolCycles(distro.product)).find((c) => String(c.cycle) === distro.cycle);
  const subject = distro.product === "alpine-linux" ? "alpine" : distro.product;
  if (!cycle) return ctx.note(where, `${ref}: ${subject} ${distro.cycle} isn't in endoflife.date's list`);
  const end = distro.product === "debian" && cycle.support !== undefined ? cycle.support : cycle.eol;
  const text = supportText(end);
  if (!text) return;
  const codename = String(cycle.codename ?? "")
    .split(" ")[0]
    .toLowerCase();
  ctx.finding("os", where, "-", subject, distro.cycle, codename ? `${codename}, ${text}` : text);
}

async function checkImage(ctx, where, ref) {
  if (ref.includes("$")) return ctx.note(where, `${ref}: image not checked, its name holds a variable with no value here`);
  const { name, tag } = parseImage(ref);
  const floating = [];
  if (name === "node") {
    const version = /^v?(\d+(?:\.\d+){0,2})(?=-|$)/.exec(tag)?.[1];
    if (version) await checkNode(ctx, where, version, floating);
    else floating.push("Node version");
  }
  await ctx.attempt("endoflife.date", where, async () => {
    const distro = await distroOf(name, tag);
    if (distro?.floating) floating.push(distro.floating);
    else if (distro) await checkDistro(ctx, where, ref, distro);
  });
  if (floating.length) ctx.note(where, `${ref}: floating ${floating.join(" and ")}`);
}

const nvmrcValue = (text) =>
  text
    .split("\n")
    .map((l) => l.trim())
    .find(Boolean) ?? "";
const nodeNumber = (value) => /^v?(\d+(?:\.\d+){0,2})$/.exec(value)?.[1];

async function checkNodeValue(ctx, where, value) {
  const version = nodeNumber(value);
  const floating = [];
  if (version) await checkNode(ctx, where, version, floating);
  else floating.push("Node version");
  if (floating.length) ctx.note(where, `${value}: floating ${floating.join(" and ")}`);
}

function miseNode(text) {
  let table = "";
  for (const [i, raw] of text.split("\n").entries()) {
    const line = i + 1;
    const content = raw.trim();
    const header = /^\[\[?\s*([^\][]*?)\s*\]\]?\s*(?:#.*)?$/.exec(content);
    if (header) {
      table = header[1];
      if (table === "tools.node") return { line, other: content };
      continue;
    }
    if (table === "" && /^(tools\.node\b|tools\s*=.*\bnode\b)/.test(content)) return { line, other: content };
    const value = table === "tools" ? /^(["']?)node\1\s*=\s*(.*)$/.exec(content)?.[2] : undefined;
    if (value === undefined) continue;
    const inline = /^\{(.*)\}\s*(?:#.*)?$/.exec(value)?.[1];
    const version =
      inline === undefined
        ? /^(["'])([^"']*)\1\s*(?:#.*)?$/.exec(value)?.[2]
        : /(?:^|,)\s*version\s*=\s*(["'])([^"']*)\1/.exec(inline)?.[2];
    return version === undefined ? { line, other: content } : { line, version };
  }
  return undefined;
}

async function checkNvmrc(ctx, file, text, hasMise) {
  const value = nvmrcValue(text);
  const where = `${file}:1`;
  if (!hasMise) ctx.finding("node", where, "-", "node", nodeNumber(value) ?? value, "no mise.toml beside it");
  await checkNodeValue(ctx, where, value);
}

async function checkMise(ctx, file, text, nvmrc) {
  const node = miseNode(text);
  if (!node) return;
  const where = `${file}:${node.line}`;
  if (node.other !== undefined) return ctx.note(where, `${node.other}: not a single version`);
  const own = nodeNumber(node.version) ?? node.version;
  if (nvmrc !== undefined) {
    const pinned = nodeNumber(nvmrc) ?? nvmrc;
    if (own === pinned) return;
    ctx.finding("node", where, "-", "node", own, `.nvmrc says ${pinned}`);
  }
  await checkNodeValue(ctx, where, node.version);
}

function context(repo) {
  const ctx = { repo, findings: [], notes: [], errors: new Map(), npmCounts: [], accepted: new Map() };
  ctx.finding = (kind, where, severity, name, version, detail) =>
    ctx.findings.push({ kind, where, severity, name, version, detail });
  ctx.note = (where, text) => {
    ctx.notes.push({ where, text });
  };
  ctx.fail = (source, where, message) => {
    const key = `${source}\0${message}`;
    const entry = ctx.errors.get(key) ?? { source, message, wheres: [] };
    if (where && !entry.wheres.includes(where)) entry.wheres.push(where);
    ctx.errors.set(key, entry);
  };
  ctx.attempt = async (source, where, run) => {
    try {
      await run();
    } catch (e) {
      ctx.fail(e.source ?? source, where, e.message);
    }
  };
  return ctx;
}

async function auditRepo(repo) {
  const ctx = context(repo);
  let files;
  try {
    const listed = execFileSync("git", ["-C", repo, "ls-files", "-z"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    files = listed.split("\0").filter((f) => f && !f.includes(NM));
  } catch {
    ctx.fail("git", "", "not a git checkout");
    return ctx;
  }
  const read = (file) => readFileSync(join(repo, file), "utf8");
  for (const file of files.filter((f) => /^corpus\/wiki\/[^/]+\.md$/.test(f))) {
    let text = "";
    try {
      text = read(file);
    } catch {
      continue;
    }
    for (const m of text.matchAll(ACCEPTED)) ctx.accepted.set(`${m[1]}@${m[2]}`, m[3]);
  }

  for (const file of files.filter((f) => basename(f) === "package-lock.json")) {
    let packages;
    await ctx.attempt("lockfile", file, async () => {
      packages = JSON.parse(read(file)).packages;
      if (!packages || typeof packages !== "object") throw new Error('no "packages" map; lockfile v2 or v3 is needed');
    });
    if (!packages) continue;
    await ctx.attempt("npm", file, () => auditNpm(ctx, file, packages));
    await checkNatives(ctx, file, packages);
  }

  const queries = [];
  const osvFiles = [];
  for (const file of files) {
    const name = basename(file);
    let found = [];
    await ctx.attempt("lockfile", file, async () => {
      if (name === "Cargo.lock") found = cargoPackages(read(file));
      else if (name === "uv.lock") found = uvPackages(read(file));
      else if (/^requirements.*\.txt$/.test(name)) found = requirementPins(ctx, file, read(file));
    });
    if (found.length) osvFiles.push(file);
    for (const q of found) queries.push({ ...q, file });
  }
  if (queries.length) await ctx.attempt("OSV", osvFiles.join(", "), () => auditOsv(ctx, queries));

  for (const file of files) {
    const name = basename(file);
    const beside = (other) => join(dirname(file), other);
    if (name === ".nvmrc") {
      const hasMise = files.includes(beside("mise.toml"));
      await ctx.attempt("lockfile", file, () => checkNvmrc(ctx, file, read(file), hasMise));
    }
    if (name === "mise.toml") {
      const nvmrc = beside(".nvmrc");
      await ctx.attempt("lockfile", file, () =>
        checkMise(ctx, file, read(file), files.includes(nvmrc) ? nvmrcValue(read(nvmrc)) : undefined),
      );
    }
    if (!isDockerfile(name) && !isYaml(name)) continue;
    let refs = [];
    await ctx.attempt("lockfile", file, async () => {
      refs = imageRefs(file, read(file));
    });
    for (const { ref, where } of refs) await checkImage(ctx, where, ref);
  }
  return ctx;
}

function whereKey(where) {
  const m = /^(.*):(\d+)$/.exec(where);
  return m ? [m[1], Number(m[2])] : [where, 0];
}
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
function byWhere(a, b) {
  const [fa, la] = whereKey(a.where);
  const [fb, lb] = whereKey(b.where);
  return cmp(fa, fb) || la - lb;
}
function byFinding(a, b) {
  return (
    KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) ||
    byWhere(a, b) ||
    cmp(a.name, b.name) ||
    compareVersions(a.version, b.version) ||
    cmp(a.detail, b.detail)
  );
}

const repos = process.argv.slice(2);
if (repos.length === 0 || repos.some((r) => r.startsWith("-"))) {
  console.error(USAGE);
  process.exit(2);
}

const lines = { findings: [], notes: [], accepted: [] };
let findings = 0;
let failed = 0;
for (const repo of repos) {
  const ctx = await auditRepo(repo);
  const line = (f) => `${repo} ${f.kind} ${f.where} ${f.severity} ${f.name}@${f.version} ${f.detail}`;
  const open = [];
  for (const f of ctx.findings.sort(byFinding)) {
    const date = ctx.accepted.get(`${f.name}@${f.version}`);
    if (date) lines.accepted.push(`accepted ${line(f)} (accepted ${date})`);
    else open.push(line(f));
  }
  lines.findings.push(...open);
  const notes = ctx.notes
    .sort((a, b) => byWhere(a, b) || cmp(a.text, b.text))
    .map((n) => `unchecked ${repo} ${n.where} ${n.text}`);
  lines.notes.push(...notes);
  findings += open.length;
  failed += ctx.errors.size;
  const accepted = ctx.findings.length - open.length;
  const npm = ctx.npmCounts.length ? `; npm audit: ${ctx.npmCounts.join(", ")}` : "";
  console.error(`${repo}: ${open.length} findings, ${accepted} accepted, ${notes.length} unchecked${npm}`);
  for (const e of ctx.errors.values()) {
    console.error(`ERROR  ${repo} ${e.source}${e.wheres.length ? ` ${e.wheres.join(", ")}` : ""}: ${e.message}`);
  }
}
const all = [...lines.findings, ...lines.notes, ...lines.accepted];
if (all.length) console.log(all.join("\n"));
const counts = `${findings} findings, ${lines.accepted.length} accepted, ${lines.notes.length} unchecked`;
console.error(`audited ${repos.length} repos: ${counts}, ${failed} failed sources`);
console.error(
  `"app": a workspace that isn't a docs site reaches the package. A hint from the lockfile, not a verdict.`,
);
process.exit(failed ? 2 : findings ? 1 : 0);

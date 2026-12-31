import { strict as assert } from "node:assert";
import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, "audit-dependencies.mjs");
const fixtures = join(here, "fixtures", "audit-dependencies");
const scratch = mkdtempSync(join(tmpdir(), "audit-dependencies-test-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

function repo(name, files, untracked = {}) {
  const dir = join(scratch, name);
  const put = (to, from) => {
    mkdirSync(dirname(join(dir, to)), { recursive: true });
    if (typeof from === "string") copyFileSync(join(fixtures, from), join(dir, to));
    else writeFileSync(join(dir, to), from.text);
  };
  for (const [to, from] of Object.entries(files)) put(to, from);
  execFileSync("git", ["init", "-q"], { cwd: dir });
  execFileSync("git", ["add", "-A"], { cwd: dir });
  for (const [to, from] of Object.entries(untracked)) put(to, from);
  return dir;
}

const appFiles = {
  "package.json": "root.package.json",
  "server/package.json": "server.package.json",
  "docs/package.json": "docs.package.json",
  "libs/private-lib/package.json": "private-lib.package.json",
  "package-lock.json": "package-lock.json.fixture",
  "host/Cargo.lock": "Cargo.lock.fixture",
  "py/uv.lock": "uv.lock.fixture",
  "py/requirements.txt": "requirements.txt.fixture",
  "infrastructure/Dockerfile": "old-node.Dockerfile.fixture",
  "infrastructure/compose.yaml": "compose.yaml.fixture",
  ".nvmrc": "nvmrc.fixture",
  "mise.toml": { text: '[tools]\nnode = "24"\n' },
};

const advisory = (id, ghsa, title, severity, vulnerable_versions) => ({
  id,
  url: `https://github.com/advisories/${ghsa}`,
  title,
  severity,
  vulnerable_versions,
  cwe: [],
  cvss: { score: 0, vectorString: null },
});
const ADVISORIES = {
  "fast-uri": [
    advisory(1001, "GHSA-aaaa-app1-0001", "fast-uri fixture advisory one", "high", "<3.1.1"),
    advisory(1002, "GHSA-aaaa-old2-0002", "fast-uri fixture advisory two", "moderate", "<3.0.0"),
  ],
  "serialize-javascript": [
    advisory(1003, "GHSA-bbbb-docs-0003", "serialize-javascript fixture advisory", "moderate", "<6.0.3"),
  ],
};
const packument = (name, versions) => ({
  name,
  "dist-tags": { latest: versions.at(-1) },
  versions: Object.fromEntries(versions.map((v) => [v, { name, version: v }])),
});
const PACKUMENTS = {
  "fast-uri": packument("fast-uri", ["2.4.0", "3.0.0", "3.1.0", "3.1.1"]),
  "serialize-javascript": packument("serialize-javascript", ["6.0.2", "6.0.3"]),
};

const smallvecAffected = [
  {
    package: { name: "smallvec", ecosystem: "crates.io" },
    ranges: [
      {
        type: "SEMVER",
        events: [{ introduced: "0.6.3" }, { fixed: "0.6.14" }, { introduced: "1.0.0" }, { fixed: "1.6.1" }],
      },
    ],
  },
];
const VULNS = {
  "RUSTSEC-2021-0003": {
    id: "RUSTSEC-2021-0003",
    summary: "Buffer overflow in SmallVec::insert_many",
    aliases: ["CVE-2021-25900", "GHSA-43w2-9j62-hq99"],
    affected: smallvecAffected,
  },
  "GHSA-43w2-9j62-hq99": {
    id: "GHSA-43w2-9j62-hq99",
    summary: "Buffer overflow in SmallVec::insert_many",
    aliases: ["CVE-2021-25900", "RUSTSEC-2021-0003"],
    database_specific: { severity: "HIGH" },
    affected: smallvecAffected,
  },
  "GHSA-q2x7-8rv6-6q7h": {
    id: "GHSA-q2x7-8rv6-6q7h",
    summary: "Jinja2 vulnerable to sandbox breakout through indirect reference to format method",
    aliases: ["CVE-2024-56326"],
    database_specific: { severity: "MODERATE" },
    affected: [
      {
        package: { name: "jinja2", ecosystem: "PyPI" },
        ranges: [{ type: "ECOSYSTEM", events: [{ introduced: "0" }, { fixed: "3.1.5" }] }],
      },
    ],
  },
};
const OSV_HITS = {
  "crates.io smallvec 1.6.0": ["RUSTSEC-2021-0003", "GHSA-43w2-9j62-hq99"],
  "PyPI jinja2 3.1.4": ["GHSA-q2x7-8rv6-6q7h"],
};

const NODE_INDEX = [
  { version: "v26.15.0", date: day(-5), security: false, lts: "Lumen" },
  { version: "v24.24.0", date: day(-7), security: true, lts: "Krypton" },
  { version: "v24.23.0", date: day(-14), security: false, lts: "Krypton" },
  { version: "v24.22.3", date: day(-34), security: true, lts: "Krypton" },
  { version: "v24.22.2", date: day(-48), security: false, lts: "Krypton" },
  { version: "v24.22.1", date: day(-55), security: true, lts: "Krypton" },
  { version: "v24.22.0", date: day(-60), security: false, lts: "Krypton" },
];
const EOL = {
  nodejs: [
    { cycle: "26", eol: day(900) },
    { cycle: "25", eol: day(-196) },
    { cycle: "24", eol: day(500) },
  ],
  debian: [
    { cycle: "13", codename: "Trixie", support: day(30), eol: day(1300) },
    { cycle: "12", codename: "Bookworm", support: day(-150), eol: day(560) },
  ],
  ubuntu: [{ cycle: "24.04", codename: "Noble Numbat", support: day(300), eol: day(900) }],
  "alpine-linux": [{ cycle: "3.22", eol: day(140) }],
  nixos: [{ cycle: "26.05", eol: day(17) }],
  electron: [
    { cycle: "39", eol: day(60) },
    { cycle: "38", eol: day(-20) },
  ],
  chrome: [
    { cycle: "159", eol: day(21) },
    { cycle: "158", eol: day(-6) },
  ],
};

function playwrightTarball(version, chromium) {
  const dir = join(scratch, `playwright-core-${version}`);
  mkdirSync(join(dir, "package"), { recursive: true });
  const browsers = { browsers: [{ name: "chromium", revision: "1", browserVersion: chromium }] };
  writeFileSync(join(dir, "package", "browsers.json"), JSON.stringify(browsers));
  writeFileSync(join(dir, "package", "package.json"), JSON.stringify({ name: "playwright-core", version }));
  execFileSync("tar", ["-czf", `${dir}.tgz`, "-C", dir, "package"]);
  return readFileSync(`${dir}.tgz`);
}
const TARBALLS = {
  "/playwright-core/-/playwright-core-1.60.0.tgz": playwrightTarball("1.60.0", "148.0.7778.96"),
  "/playwright-core/-/playwright-core-1.66.0.tgz": playwrightTarball("1.66.0", "158.0.7901.12"),
};

const json = (body, status = 200) => ({ status, body: JSON.stringify(body), type: "application/json" });
const notFound = { status: 404, body: "{}", type: "application/json" };
const SOURCES = {
  npm(method, path, body) {
    if (method === "POST" && path === "/-/npm/v1/security/advisories/bulk") {
      const asked = Object.keys(JSON.parse(body));
      return json(Object.fromEntries(asked.filter((n) => n in ADVISORIES).map((n) => [n, ADVISORIES[n]])));
    }
    if (method === "GET" && path in TARBALLS) {
      return { status: 200, body: TARBALLS[path], type: "application/octet-stream" };
    }
    const name = decodeURIComponent(path.slice(1));
    return method === "GET" && name in PACKUMENTS ? json(PACKUMENTS[name]) : notFound;
  },
  osv(method, path, body) {
    if (method === "POST" && path === "/v1/querybatch") {
      const results = JSON.parse(body).queries.map((q) => {
        const ids = OSV_HITS[`${q.package.ecosystem} ${q.package.name} ${q.version}`];
        return ids ? { vulns: ids.map((id) => ({ id, modified: "2026-01-01T00:00:00Z" })) } : {};
      });
      return json({ results });
    }
    const id = path.replace("/v1/vulns/", "");
    return method === "GET" && id in VULNS ? json(VULNS[id]) : notFound;
  },
  node: (method, path) => (path === "/index.json" ? json(NODE_INDEX) : notFound),
  eol(method, path) {
    const product = path.slice(1).replace(/\.json$/, "");
    return product in EOL ? json(EOL[product]) : notFound;
  },
};

async function serve(overrides = {}) {
  const routes = { ...SOURCES, ...overrides };
  const requests = [];
  const server = createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      let raw = Buffer.concat(chunks);
      if (req.headers["content-encoding"] === "gzip") raw = gunzipSync(raw);
      const body = raw.toString("utf8");
      requests.push({ method: req.method, url: req.url, body });
      const [, prefix, ...rest] = req.url.split("/");
      const handler = routes[prefix];
      const answer = handler ? handler(req.method, `/${rest.join("/")}`, body) : notFound;
      res.writeHead(answer.status, { "content-type": answer.type });
      res.end(answer.body);
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { base, requests, close: () => new Promise((resolve) => server.close(resolve)) };
}

function envFor(base) {
  return {
    AUDIT_NPM_REGISTRY: `${base}/npm`,
    AUDIT_OSV_API: `${base}/osv`,
    AUDIT_NODE_DIST: `${base}/node`,
    AUDIT_EOL_API: `${base}/eol`,
    npm_config_cache: join(scratch, "npm-cache"),
  };
}

function run(env, ...args) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [script, ...args], { env: { ...process.env, ...env } });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("close", (code) => resolve({ code, out: out.trim(), err }));
  });
}

const app = repo("app", appFiles, {
  "old/Dockerfile": { text: "FROM node:18.0.0\n" },
  "old/requirements.txt": { text: "Django==1.0\n" },
});

const appFindings = (r) => [
  `${r} npm package-lock.json high fast-uri@2.4.0 build GHSA-aaaa-app1-0001 fast-uri fixture advisory one`,
  `${r} npm package-lock.json moderate fast-uri@2.4.0 build GHSA-aaaa-old2-0002 fast-uri fixture advisory two`,
  `${r} npm package-lock.json high fast-uri@3.1.0 app GHSA-aaaa-app1-0001 fast-uri fixture advisory one`,
  `${r} npm package-lock.json moderate serialize-javascript@6.0.2 build GHSA-bbbb-docs-0003 serialize-javascript fixture advisory`,
  `${r} osv host/Cargo.lock high smallvec@1.6.0 fixed:1.6.1 RUSTSEC-2021-0003 Buffer overflow in SmallVec::insert_many`,
  `${r} osv py/uv.lock moderate jinja2@3.1.4 fixed:3.1.5 GHSA-q2x7-8rv6-6q7h Jinja2 vulnerable to sandbox breakout through indirect reference to format method`,
  `${r} node infrastructure/Dockerfile:2 - node@24.22.1 2 security releases behind 24.24.0 (${day(-7)})`,
  `${r} os infrastructure/Dockerfile:2 - debian@12 bookworm, out of support since ${day(-150)}`,
  `${r} os infrastructure/compose.yaml:3 - debian@13 trixie, leaves support on ${day(30)}`,
];
const appUnchecked = (r) => [
  `unchecked ${r} .nvmrc:1 24: floating Node version`,
  `unchecked ${r} infrastructure/Dockerfile:6 node:24-slim: floating Node version and Debian release`,
  `unchecked ${r} infrastructure/compose.yaml:9 caddy:2-alpine: floating Alpine release`,
  `unchecked ${r} py/requirements.txt:3 pandas>=2.0: not an exact pin`,
];

describe("audit-dependencies", () => {
  it("reports each kind of finding from tracked files, with app or build reach, and exits 1", async () => {
    const s = await serve();
    const r = await run(envFor(s.base), app);
    await s.close();
    assert.equal(r.code, 1, r.err);
    assert.deepEqual(r.out.split("\n"), [...appFindings(app), ...appUnchecked(app)]);
    assert.match(r.err, /npm audit: package-lock\.json 2 \(1 high, 1 moderate\)/);
    assert.match(r.err, /9 findings, 0 accepted, 4 unchecked/);
  });

  it("sends no workspace, root, linked or local package name to any source", async () => {
    const s = await serve();
    await run(envFor(s.base), app);
    await s.close();
    const bulk = s.requests.find((q) => q.url.endsWith("/advisories/bulk"));
    assert.ok(bulk, "npm made no bulk advisory request");
    assert.deepEqual(Object.keys(JSON.parse(bulk.body)).sort(), [
      "@docusaurus/core",
      "fast-uri",
      "serialize-javascript",
    ]);
    const osv = JSON.parse(s.requests.find((q) => q.url.endsWith("/querybatch")).body);
    assert.deepEqual(osv.queries.map((q) => `${q.package.ecosystem} ${q.package.name} ${q.version}`).sort(), [
      "PyPI jinja2 3.1.4",
      "PyPI pulp 3.3.0",
      "crates.io smallvec 1.6.0",
    ]);
    for (const q of s.requests) assert.doesNotMatch(`${q.method} ${q.url} ${q.body}`, /private|django/i);
  });

  it("sends no private name when the bulk advisory request fails either", async () => {
    const failing = {
      npm: (method, path, body) =>
        path.endsWith("/advisories/bulk")
          ? { status: 500, body: "{}", type: "application/json" }
          : SOURCES.npm(method, path, body),
    };
    const s = await serve(failing);
    const r = await run(envFor(s.base), app);
    await s.close();
    assert.equal(r.code, 2);
    assert.match(r.err, /ERROR .*app npm package-lock\.json: \S/);
    assert.ok(
      s.requests.some((q) => q.url.endsWith("/advisories/bulk")),
      "npm made no bulk advisory request",
    );
    for (const q of s.requests) assert.doesNotMatch(`${q.method} ${q.url} ${q.body}`, /private|django/i);
  });

  it("lists a finding accepted for its exact version at the end, and keeps the rest", async () => {
    const wiki = [
      "<!-- audit-accepted: serialize-javascript@6.0.2 2026-12-14 -->",
      "<!-- audit-accepted: fast-uri@3.0.0 2026-12-14 -->",
      "<!-- audit-accepted: debian@12 2026-12-01 -->",
    ].join("\n");
    const accepting = repo("accepting", {
      ...appFiles,
      "corpus/wiki/dependencies.md": { text: `# Deps\n\n${wiki}\n` },
    });
    const s = await serve();
    const r = await run(envFor(s.base), accepting);
    await s.close();
    assert.equal(r.code, 1, r.err);
    const [, , , serialize, , , , debian12] = appFindings(accepting);
    const kept = appFindings(accepting).filter((l) => l !== serialize && l !== debian12);
    assert.deepEqual(r.out.split("\n"), [
      ...kept,
      ...appUnchecked(accepting),
      `accepted ${serialize} (accepted 2026-12-14)`,
      `accepted ${debian12} (accepted 2026-12-01)`,
    ]);
  });

  it("checks Electron's line and Playwright's Chromium, and leaves better-sqlite3 to a hand check", async () => {
    const natives = repo("natives", {
      "package.json": "natives.package.json",
      "package-lock.json": "natives.package-lock.json.fixture",
    });
    const s = await serve();
    const r = await run(envFor(s.base), natives);
    await s.close();
    assert.equal(r.code, 1, r.err);
    assert.deepEqual(r.out.split("\n"), [
      `${natives} electron package-lock.json - electron@38.1.0 app out of support since ${day(-20)}`,
      `${natives} chromium package-lock.json - playwright-core@1.60.0 build Chromium 148, 11 majors behind Chrome 159`,
      `unchecked ${natives} package-lock.json better-sqlite3@12.4.1: bundles its own SQLite, check its version by hand`,
    ]);
  });

  it("exits 2 and names the source when one answers 500, and never calls its files clean", async () => {
    const failing = { osv: () => ({ status: 500, body: "{}", type: "application/json" }) };
    const s = await serve(failing);
    const r = await run(envFor(s.base), app);
    const cratesOnly = repo("crates-only", { "Cargo.lock": "Cargo.lock.fixture" });
    const alone = await run(envFor(s.base), cratesOnly);
    await s.close();
    assert.equal(r.code, 2);
    assert.match(r.err, /ERROR .*app OSV host\/Cargo\.lock, py\/requirements\.txt, py\/uv\.lock: .*500/);
    const lines = r.out.split("\n");
    assert.ok(lines.includes(appFindings(app)[2]), "the npm findings are still printed");
    assert.ok(!lines.some((l) => l.includes(" osv ")));
    assert.equal(alone.code, 2);
    assert.equal(alone.out, "");
    assert.match(alone.err, /ERROR .*crates-only OSV Cargo\.lock: /);
  });

  it("exits 2 and names every source it couldn't reach", async () => {
    const s = await serve();
    const closed = s.base;
    await s.close();
    const r = await run(envFor(closed), app);
    assert.equal(r.code, 2);
    for (const source of ["npm", "OSV", "nodejs.org", "endoflife.date"]) {
      assert.match(r.err, new RegExp(`ERROR .*app ${source.replace(".", "\\.")} .*: \\S`), `${source} not named`);
    }
    assert.deepEqual(
      r.out.split("\n").filter((l) => l && !l.startsWith("unchecked ")),
      [],
      "a finding was printed with every source down",
    );
  });

  it("exits 0 with nothing on stdout when every tracked file is clean, ignoring untracked ones", async () => {
    const clean = repo(
      "clean",
      {
        Dockerfile: { text: "FROM node:24.24.0-alpine3.22\n" },
        ".nvmrc": { text: "v24.24.0\n" },
        "mise.toml": { text: '[tools]\nnode = "24.24.0"\n' },
      },
      { "old/Dockerfile": { text: "FROM node:18.0.0-buster\n" }, "package-lock.json": "package-lock.json.fixture" },
    );
    const s = await serve();
    const r = await run(envFor(s.base), clean);
    await s.close();
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, "");
    assert.match(r.err, /0 findings, 0 accepted, 0 unchecked/);
    assert.ok(!s.requests.some((q) => q.url.includes("/npm/")), "an untracked lockfile was audited");
  });

  it("lists an image whose variable has no value as unchecked, and still exits 0", async () => {
    const dockerfile = [
      "ARG NODE_VERSION",
      "ARG ALPINE=3.22",
      "FROM node:${NODE_VERSION} AS build",
      "FROM node:24.24.0-alpine${ALPINE} AS run",
      "FROM build",
    ];
    const compose = ["services:", "  web:", "    image: ${WEB_IMAGE}", "  db:", "    image: ${{ matrix.db }}", "  ok:", "    image: ${OK_IMAGE:-node:24.24.0-alpine3.22}"];
    const dir = repo("variables", {
      Dockerfile: { text: `${dockerfile.join("\n")}\n` },
      "compose.yaml": { text: `${compose.join("\n")}\n` },
    });
    const s = await serve();
    const r = await run(envFor(s.base), dir);
    await s.close();
    const why = "image not checked, its name holds a variable with no value here";
    assert.deepEqual(r.out.split("\n"), [
      `unchecked ${dir} Dockerfile:3 node:\${NODE_VERSION}: ${why}`,
      `unchecked ${dir} compose.yaml:3 \${WEB_IMAGE}: ${why}`,
      `unchecked ${dir} compose.yaml:5 \${{ matrix.db }}: ${why}`,
    ]);
    assert.equal(r.code, 0, r.err);
  });

  const nodeRepo = async (name, files) => {
    const dir = repo(name, Object.fromEntries(Object.entries(files).map(([to, text]) => [to, { text }])));
    const s = await serve();
    const r = await run(envFor(s.base), dir);
    await s.close();
    return { ...r, dir, lines: r.out ? r.out.split("\n") : [] };
  };
  const mise = (node) => `[tools]\nnode = ${node}\n`;
  const behind = (count) => `${count} behind 24.24.0 (${day(-7)})`;

  it("names both numbers when mise.toml and .nvmrc differ, and checks both for security releases", async () => {
    const r = await nodeRepo("mise-differs", { ".nvmrc": "26.15.0\n", "mise.toml": mise('"26.14.0"') });
    assert.equal(r.code, 1, r.err);
    assert.deepEqual(r.lines, [`${r.dir} node mise.toml:2 - node@26.14.0 .nvmrc says 26.15.0`]);
    const old = await nodeRepo("mise-old", { ".nvmrc": "24.24.0\n", "mise.toml": mise('"24.22.1"') });
    assert.deepEqual(old.lines, [
      `${old.dir} node mise.toml:2 - node@24.22.1 .nvmrc says 24.24.0`,
      `${old.dir} node mise.toml:2 - node@24.22.1 2 security releases behind 24.24.0 (${day(-7)})`,
    ]);
  });

  it("checks a Node that stands equal in both files once, in the plain and the table form", async () => {
    for (const [name, node] of [
      ["mise-plain", '"24.22.1" # pinned'],
      ["mise-table", "{ version = '24.22.1' }"],
    ]) {
      const r = await nodeRepo(name, { ".nvmrc": "v24.22.1\n", "mise.toml": mise(node) });
      assert.deepEqual(r.lines, [`${r.dir} node .nvmrc:1 - node@24.22.1 ${behind("2 security releases")}`]);
    }
    const table = await nodeRepo("mise-table-differs", { ".nvmrc": "26.15.0\n", "mise.toml": mise('{ version = "26.14.0" }') });
    assert.deepEqual(table.lines, [`${table.dir} node mise.toml:2 - node@26.14.0 .nvmrc says 26.15.0`]);
  });

  it("reports an .nvmrc with no mise.toml in its folder, and pairs the files folder by folder", async () => {
    const r = await nodeRepo("mise-folders", {
      ".nvmrc": "26.15.0\n",
      "web/.nvmrc": "26.15.0\n",
      "web/mise.toml": mise('"26.14.0"'),
      "api/.nvmrc": "26.14.0\n",
      "api/mise.toml": mise('"26.14.0"'),
    });
    assert.deepEqual(r.lines, [
      `${r.dir} node .nvmrc:1 - node@26.15.0 no mise.toml beside it`,
      `${r.dir} node web/mise.toml:2 - node@26.14.0 .nvmrc says 26.15.0`,
    ]);
  });

  it("checks a mise.toml that has no .nvmrc beside it, and leaves one with no node line alone", async () => {
    const r = await nodeRepo("mise-alone", {
      "mise.toml": mise('"24.22.1"'),
      "web/.nvmrc": "26.15.0\n",
      "web/mise.toml": '[tools]\nrust = "1.100.1"\n\n[env]\nnode = "20.0.0"\n',
    });
    assert.deepEqual(r.lines, [`${r.dir} node mise.toml:2 - node@24.22.1 ${behind("2 security releases")}`]);
  });

  it("lists a floating or unreadable Node in mise.toml as unchecked", async () => {
    const r = await nodeRepo("mise-floating", {
      "mise.toml": mise('"lts"'),
      "a/mise.toml": mise('["26.15.0", "24.24.0"]'),
      "b/mise.toml": '[tools.node]\nversion = "24.22.1"\n',
      "c/.nvmrc": "26\n",
      "c/mise.toml": mise('"26"'),
    });
    assert.equal(r.code, 0, r.err);
    assert.deepEqual(r.lines, [
      `unchecked ${r.dir} a/mise.toml:2 node = ["26.15.0", "24.24.0"]: not a single version`,
      `unchecked ${r.dir} b/mise.toml:1 [tools.node]: not a single version`,
      `unchecked ${r.dir} c/.nvmrc:1 26: floating Node version`,
      `unchecked ${r.dir} mise.toml:2 lts: floating Node version`,
    ]);
  });

  it("prints the usage and exits 2 with no repo, a flag or a folder that isn't a git checkout", async () => {
    const none = await run({});
    assert.equal(none.code, 2);
    assert.match(none.err, /^usage: node scripts\/audit-dependencies\.mjs <repo>\.\.\./);
    assert.equal((await run({}, "--json", app)).code, 2);
    const plain = join(scratch, "plain");
    mkdirSync(plain);
    const r = await run(envFor("http://127.0.0.1:9"), plain);
    assert.equal(r.code, 2);
    assert.match(r.err, /ERROR .*plain git: not a git checkout/);
  });
});

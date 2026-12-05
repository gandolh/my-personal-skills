#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const PLUGIN = ".claude-plugin/plugin.json";
const MARKET = ".claude-plugin/marketplace.json";
const README = "README.md";
const HISTORY = "docs/history.md";

function readText(root, rel, missing) {
  const file = join(root, rel);
  if (!existsSync(file)) {
    missing.push(`${rel}: the file is missing`);
    return undefined;
  }
  return readFileSync(file, "utf8").replace(/\r\n/g, "\n");
}

function readJson(root, rel, missing) {
  const text = readText(root, rel, missing);
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text);
  } catch (e) {
    missing.push(`${rel}: does not parse (${e.message})`);
    return undefined;
  }
}

export function checkVersions(root = repoRoot) {
  const missing = [];
  const found = [];

  const plugin = readJson(root, PLUGIN, missing);
  const reference = plugin?.version;
  if (plugin && typeof reference !== "string") missing.push(`${PLUGIN}: no "version" field`);

  const market = readJson(root, MARKET, missing);
  if (market) {
    const meta = market.metadata?.version;
    if (typeof meta !== "string") missing.push(`${MARKET}: no "metadata.version" field`);
    else found.push({ place: `${MARKET} metadata.version`, version: meta });
    const entry = Array.isArray(market.plugins) ? market.plugins.find((p) => p?.name === "personal-skills") : undefined;
    if (typeof entry?.version !== "string") missing.push(`${MARKET}: no "version" on the personal-skills plugin entry`);
    else found.push({ place: `${MARKET} plugins[personal-skills].version`, version: entry.version });
  }

  const readme = readText(root, README, missing);
  if (readme !== undefined) {
    const status = readme.split("\n").find((l) => l.startsWith("**Status:**"));
    const m = status?.match(/\bVersion (\d+\.\d+\.\d+)\b/);
    if (!status) missing.push(`${README}: no "**Status:**" line`);
    else if (!m) missing.push(`${README}: the "**Status:**" line has no "Version X.Y.Z"`);
    else found.push({ place: `${README} Status line`, version: m[1] });
  }

  const history = readText(root, HISTORY, missing);

  if (missing.length) return { code: 2, lines: missing.map((l) => `MISSING  ${l}`) };

  const lines = [];
  for (const f of found) {
    if (f.version !== reference) lines.push(`DIFFERS  ${f.place} is ${f.version}; ${PLUGIN} is ${reference}`);
  }
  if (!history.split("\n").some((l) => l.startsWith(`v${reference} `))) {
    lines.push(`DIFFERS  ${HISTORY} has no paragraph starting "v${reference} "`);
  }
  if (lines.length) return { code: 1, lines };

  return {
    code: 0,
    lines: [
      `ok    version ${reference} in all five places: ${PLUGIN} version, ${MARKET} metadata.version and its ` +
        `personal-skills entry, the ${README} Status line, and a ${HISTORY} paragraph`,
    ],
  };
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("check-version.mjs")) {
  const { code, lines } = checkVersions(resolve(process.argv[2] ?? repoRoot));
  console.log(lines.join("\n"));
  process.exit(code);
}

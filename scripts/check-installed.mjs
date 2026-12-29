#!/usr/bin/env node
// Is the plugin that Claude Code runs older than this library?
//   node scripts/check-installed.mjs
// Run it from the library's checkout: an installed copy can only compare itself with itself.
// It reads the record Claude Code keeps of installed plugins, and writes nothing.
// Exit 0 level (or not installed from a marketplace), 1 older, 2 when the record can't be read.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PLUGIN = "personal-skills";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function parts(version) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`"${version}" is no version number`);
  return version.split(".").map(Number);
}

function compare(a, b) {
  const [x, y] = [parts(a), parts(b)];
  const i = x.findIndex((n, k) => n !== y[k]);
  return i < 0 ? 0 : x[i] - y[i];
}

/** The oldest installed version, for a plugin installed in several scopes; null when no record names it. */
function installedVersion() {
  const file = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "plugins", "installed_plugins.json");
  const { plugins } = JSON.parse(readFileSync(file, "utf8"));
  if (!plugins || typeof plugins !== "object") throw new Error(`no "plugins" in ${file}`);
  const entries = Object.entries(plugins).filter(([key]) => key.split("@")[0] === PLUGIN).flatMap(([, list]) => list);
  return entries.map((e) => e.version).sort(compare)[0] ?? null;
}

function main() {
  const library = JSON.parse(readFileSync(join(root, ".claude-plugin", "plugin.json"), "utf8")).version;
  try {
    const installed = installedVersion();
    if (installed === null) {
      console.log(`${PLUGIN}: not installed from a marketplace, ${library} in the library`);
      return 0;
    }
    const older = compare(installed, library) < 0;
    console.log(`${PLUGIN}: ${installed} installed, ${library} in the library`);
    return older ? 1 : 0;
  } catch (err) {
    console.error(`${PLUGIN}: can't read the record of installed plugins: ${err.message}`);
    return 2;
  }
}

process.exit(main());

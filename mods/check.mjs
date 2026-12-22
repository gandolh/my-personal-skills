#!/usr/bin/env node
// Every check of the mods in this folder, in one command.
//   npm run check               the static checks, then every test
//   npm run check:fast          the static checks only
//   npm run fix                 formats the files first
//   npm run check -- <words>    only the test files whose path has one of the words
// The tools are house-style's: run `npm ci --prefix ../house-style` once.
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, relative } from "node:path";
import process from "node:process";

const HERE = import.meta.dirname;
const TOOLS = join(HERE, "../house-style");
const BIN = join(TOOLS, "node_modules/.bin");
/** Each test file starts its own Claude Code, so more lanes than this only slow each other down. */
const LANES = 3;
const LAST_LINES = 60;
const TEST_FILE = /\.test\.tsx?$/;
const NOT_NEEDED = new Set(["screens", "docs", "node_modules"]);

const words = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const isFast = process.argv.includes("--fast");
const isFixing = process.argv.includes("--fix");

const mods = readdirSync(HERE).filter((name) => existsSync(join(HERE, name, ".claude-plugin/plugin.json")));

if (!existsSync(BIN)) {
  console.error("check: house-style's tools are missing. Run: npm ci --prefix ../house-style");
  process.exit(2);
}

const format = [
  "--config",
  join(TOOLS, "prettier.config.js"),
  "--log-level",
  "warn",
  isFixing ? "--write" : "--check",
  ".",
];
const failed = [];

if (isFixing) {
  await step("format", join(BIN, "prettier"), format);
}
await Promise.all([
  isFixing ? null : step("format", join(BIN, "prettier"), format),
  step("lint", join(BIN, "eslint"), [".", "--cache", "--cache-location", join(tmpdir(), "claude-mods-eslint")]),
  step("layers", join(BIN, "depcruise"), ["--config", ".dependency-cruiser.cjs", ...mods.map((mod) => `${mod}/hooks`)]),
  step("unused code", join(BIN, "knip"), ["--config", "knip.json"]),
  ...mods.map((mod) => step(`validate ${mod}`, "claude", ["plugin", "validate", mod])),
]);

if (!isFast) {
  const files = mods.flatMap((mod) =>
    testFiles(mod)
      .filter(isChosen)
      .map((file) => ({ mod, file })),
  );
  await Promise.all(Array.from({ length: LANES }, () => testLane(files)));
}

console.log(failed.length === 0 ? "\ncheck passed" : `\ncheck failed: ${failed.join(", ")}`);
process.exit(failed.length === 0 ? 0 : 1);

function testFiles(mod) {
  const root = join(HERE, mod);
  return ["hooks", "tests"]
    .map((folder) => join(root, folder))
    .filter(existsSync)
    .flatMap((folder) => readdirSync(folder, { recursive: true }).map((name) => relative(root, join(folder, name))))
    .filter((file) => TEST_FILE.test(file));
}

function isChosen(file) {
  return words.length === 0 || words.some((word) => file.includes(word));
}

async function testLane(files) {
  for (let next = files.shift(); next !== undefined; next = files.shift()) {
    await testOne(next);
  }
}

/** `claude plugin test` takes a folder, not a file, so each file runs in a copy that holds no other test. */
async function testOne({ mod, file }) {
  const copy = mkdtempSync(join(tmpdir(), "mod-test-"));
  try {
    cpSync(join(HERE, mod), copy, {
      recursive: true,
      filter: (source) =>
        !NOT_NEEDED.has(basename(source)) && (!TEST_FILE.test(source) || relative(join(HERE, mod), source) === file),
    });
    await step(file, "claude", ["plugin", "test", copy]);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
}

async function step(name, command, args) {
  const started = performance.now();
  const { code, output } = await run(command, args);
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  const passed = /(\d+) pass/.exec(output)?.[1];
  console.log(
    `${code === 0 ? "ok  " : "FAIL"} ${name} (${passed === undefined ? "" : `${passed} tests, `}${seconds} s)`,
  );
  if (code !== 0) {
    failed.push(name);
    console.log(output.trimEnd().split("\n").slice(-LAST_LINES).join("\n"));
  }
}

function run(command, args) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd: HERE });
    let output = "";
    child.stdout.on("data", (text) => (output += text));
    child.stderr.on("data", (text) => (output += text));
    child.on("error", (error) => resolve({ code: 1, output: error.message }));
    child.on("close", (code) => resolve({ code: code ?? 1, output }));
  });
}

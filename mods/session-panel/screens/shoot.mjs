#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  findNewLook,
  fontNote,
  hasWindowsFonts,
  measureTree,
  MIRRORED_VERSION,
  PANE_LIMITS,
  renderNewLookPage,
  renderPage,
} from "./vscode-mirror.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const MOD = resolve(HERE, "..");
const OUT = join(HERE, "out");
const WIDTHS = [240, 320, 420];
const WIDTH_RULES = new Set(["label-squeezed", "select-cut"]);
const THEMES = ["dark", "light"];
const NEW_LOOK = "new look";
const SHEET_PADDING = 16;
const SHEET_GAP = 24;
const MEASURE_HEIGHT = 600;
const MAX_SHOT_HEIGHT = 8000;
const MAX_BUFFER = 256 * 1024 * 1024;
const SCREEN_LINE = /^SCREEN (\S+) (\d+) (.+)$/;
const REVIEW_MODEL = "opus";
const EXTENSION_FOLDERS = [".vscode/extensions", ".vscode-server/extensions", ".vscode-server-insiders/extensions"];
const LINUX_CHROMES = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"];
const FAILURE_TAIL = 40;
const CLAUDE_HINT = "Install Claude Code, put `claude` on the PATH, or set CLAUDE to its binary.";
const MAC_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const CLAUDE = process.env.CLAUDE ?? "claude";
const TEST_TIMEOUT_MS = 5 * 60_000;
const CHROME_TIMEOUT_MS = 2 * 60_000;
const REVIEW_TIMEOUT_MS = 30 * 60_000;
const TEMP_DIRS = new Set();
let chromeBinary = "";
let next = "";

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    cleanUp();
    process.exit(130);
  });
}

try {
  main();
} catch (error) {
  console.error(`shoot: ${error.message}`);
  cleanUp();
  process.exitCode = 2;
}

function cleanUp() {
  for (const dir of TEMP_DIRS) {
    removeTemp(dir);
  }
}

function tempDir(prefix, parent = tmpdir()) {
  const dir = mkdtempSync(join(parent, prefix));
  TEMP_DIRS.add(dir);
  return dir;
}

function removeTemp(dir) {
  rmSync(dir, { recursive: true, force: true });
  TEMP_DIRS.delete(dir);
}

function findChrome() {
  if (process.env.CHROME !== undefined) {
    return process.env.CHROME;
  }
  if (process.platform === "darwin" && existsSync(MAC_CHROME)) {
    return MAC_CHROME;
  }
  const found = LINUX_CHROMES.find(isOnPath);
  if (found === undefined) {
    throw new Error(`no Chrome or Chromium was found. ${chromeHint()}`);
  }
  return found;
}

function isOnPath(binary) {
  const run = spawnSync(binary, ["--version"], {
    encoding: "utf8",
    timeout: CHROME_TIMEOUT_MS,
  });
  return run.error === undefined && run.status === 0;
}

function chromeHint() {
  if (process.platform === "darwin") {
    return "Install Google Chrome, or set CHROME to a Chrome or Chromium binary.";
  }
  return "Install google-chrome or chromium in this Linux or WSL system, or set CHROME to its binary. A Windows chrome.exe cannot open the Linux paths this script passes.";
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  chromeBinary = findChrome();
  const installed = newestExtension();
  warnOnVersionDrift(installed);
  const cli = claudeVersion();
  console.log(`Drawing with Claude Code ${cli} (${CLAUDE}).`);
  warnOnCliDrift(cli, installed);
  const newLook = findNewLook(installed.folder);
  const screens = drawScreens();
  next = tempDir(".out-next-", HERE);
  const results = shootAll(screens, newLook);
  const report = writeReport(results, { installed, cli, newLook });
  rmSync(OUT, { recursive: true, force: true });
  renameSync(next, OUT);
  TEMP_DIRS.delete(next);
  console.log(report.summary);
  for (const line of report.failLines) {
    console.log(line);
  }
  console.log(`Screens and report: ${relative(process.cwd(), OUT)}/`);
  if (options.review) {
    review(results, options.model);
  }
  if (report.failures > 0) {
    process.exitCode = 1;
  }
}

function parseArgs(args) {
  const options = { review: false, model: REVIEW_MODEL, hasModel: false };
  for (let at = 0; at < args.length; at += 1) {
    const arg = args[at];
    if (arg === "--review") {
      options.review = true;
      continue;
    }
    if (arg === "--model" && args[at + 1] !== undefined) {
      options.model = args[at + 1];
      options.hasModel = true;
      at += 1;
      continue;
    }
    throw new Error(`unknown argument ${arg}. Use --review, and --model <name> with it.`);
  }
  if (options.hasModel && !options.review) {
    throw new Error("--model picks the review's model, so it needs --review.");
  }
  return options;
}

function claudeVersion() {
  const run = runTool(CLAUDE, ["--version"], { timeout: CHROME_TIMEOUT_MS }, CLAUDE_HINT, "claude --version");
  const found = /\d+\.\d+\.\d+/.exec(run.stdout);
  if (found === null) {
    return "of an unknown version";
  }
  return found[0];
}

function warnOnCliDrift(cli, installed) {
  if (installed.version === "" || cli === installed.version) {
    return;
  }
  const bundled = join(installed.folder, "resources", "native-binary", "claude");
  console.warn(
    `warning: the screens are drawn with Claude Code ${cli}, and the VS Code extension runs ${installed.version}. To draw with the extension's own build, set CLAUDE=${bundled}.`,
  );
}

function shootAll(screens, newLook) {
  const profile = tempDir("session-panel-chrome-");
  try {
    return screens.map((screen) => shoot(screen, newLook, profile));
  } finally {
    removeTemp(profile);
  }
}

function warnOnVersionDrift(installed) {
  if (installed.version === "" || installed.version === MIRRORED_VERSION) {
    return;
  }
  const webview = join(installed.folder, "webview", "index.js");
  console.warn(
    `warning: vscode-mirror.mjs copies the VS Code webview of ${MIRRORED_VERSION}, and ${installed.version} is installed. Compare its element mapping with ${webview} before you trust a pass.`,
  );
}

function newestExtension() {
  const found = EXTENSION_FOLDERS.map((folder) => join(homedir(), folder))
    .filter((folder) => existsSync(folder))
    .flatMap((folder) => readdirSync(folder).map((name) => join(folder, name)))
    .map(extensionOf)
    .filter((extension) => extension !== null)
    .sort(byVersion);
  const newest = found[found.length - 1];
  if (newest === undefined) {
    return { version: "", folder: "" };
  }
  return { version: newest.parts.join("."), folder: newest.folder };
}

function extensionOf(folder) {
  const match = /anthropic\.claude-code-(\d+)\.(\d+)\.(\d+)[^/]*$/.exec(folder);
  if (match === null) {
    return null;
  }
  return { folder, parts: match.slice(1).map(Number) };
}

function byVersion(left, right) {
  for (let at = 0; at < left.parts.length; at += 1) {
    if (left.parts[at] !== right.parts[at]) {
      return left.parts[at] - right.parts[at];
    }
  }
  return 0;
}

function drawScreens() {
  const work = tempDir("session-panel-screens-");
  try {
    for (const part of [".claude-plugin", "hooks", "tests", "types"]) {
      cpSync(join(MOD, part), join(work, part), {
        recursive: true,
        filter: isNotATest,
      });
    }
    cpSync(join(HERE, "fixture.tsx"), join(work, "tests", "screens.test.tsx"));
    const run = runTool(
      CLAUDE,
      ["plugin", "test", work],
      { timeout: TEST_TIMEOUT_MS },
      CLAUDE_HINT,
      "the screen fixture",
    );
    if (run.status !== 0) {
      const output = failureTail(`${run.stdout}\n${run.stderr}`);
      throw new Error(`the screen fixture failed. Its last lines:\n${output}`);
    }
    return parseScreens(`${run.stdout}\n${run.stderr}`);
  } finally {
    removeTemp(work);
  }
}

function isNotATest(source) {
  return !/\.test\.tsx?$/.test(source);
}

function failureTail(output) {
  return output
    .split("\n")
    .filter((line) => !SCREEN_LINE.test(line))
    .slice(-FAILURE_TAIL)
    .join("\n");
}

function parseScreens(output) {
  const byName = new Map();
  for (const line of output.split("\n")) {
    const match = SCREEN_LINE.exec(line);
    if (match === null) {
      continue;
    }
    const trees = byName.get(match[1]) ?? [];
    trees.push({ width: Number(match[2]), tree: JSON.parse(match[3]) });
    byName.set(match[1], trees);
  }
  if (byName.size === 0) {
    throw new Error(`the screen fixture printed no screens:\n${output}`);
  }
  return [...byName].map(([name, trees]) => screenAtWidths(name, trees));
}

function screenAtWidths(name, trees) {
  const drawn = trees.map((entry) => entry.width);
  if (drawn.join(",") !== WIDTHS.join(",")) {
    throw new Error(
      `the screen fixture drew ${name} at ${drawn.join(", ")} px, not at ${WIDTHS.join(", ")} px. Keep COLUMNS_AT_WIDTH in fixture.tsx and WIDTHS in shoot.mjs the same.`,
    );
  }
  return { name, trees };
}

function shoot(screen, newLook, profile) {
  const looks = [shootLook(THEMES, writePages(screen), profile)];
  if (newLook.missing === undefined) {
    looks.push(shootLook([NEW_LOOK], [writeNewLookPage(screen, newLook)], profile));
  }
  return {
    name: screen.name,
    limits: screen.trees.flatMap(({ width, tree }) => limitIssues(width, measureTree(tree))),
    looks,
  };
}

/** The pictures of one look. Its themes differ in colour only, so the first page's layout stands for all of them. */
function shootLook(themes, files, profile) {
  const checks = measure(files[0], profile);
  const fullHeight = sheetHeight(checks.frames);
  const height = Math.min(fullHeight, MAX_SHOT_HEIGHT);
  const images = files.map((file) => {
    const image = file.replace(/\.html$/, ".png");
    chrome(profile, [`--screenshot=${image}`, `--window-size=${sheetWidth()},${height}`, pathToFileURL(file).href]);
    return relative(next, image);
  });
  return { themes: themes.join(" and "), frames: checks.frames, croppedFrom: croppedFrom(fullHeight), images };
}

function croppedFrom(fullHeight) {
  if (fullHeight > MAX_SHOT_HEIGHT) {
    return fullHeight;
  }
  return 0;
}

function writePages({ name, trees }) {
  return THEMES.map((theme) => writePage(`${name}.${theme}`, renderPage({ name, trees, theme })));
}

function writeNewLookPage({ name, trees }, newLook) {
  return writePage(`${name}.new-look`, renderNewLookPage({ name, trees, newLook }));
}

function writePage(name, html) {
  const file = join(next, `${name}.html`);
  writeFileSync(file, html);
  return file;
}

function measure(file, profile) {
  const run = chrome(profile, [
    "--dump-dom",
    "--virtual-time-budget=5000",
    `--window-size=${sheetWidth()},${MEASURE_HEIGHT}`,
    pathToFileURL(file).href,
  ]);
  const found = /data-report="([A-Za-z0-9+/=]+)"/.exec(run.stdout);
  if (found === null) {
    throw new Error(`Chrome returned no layout report for ${file}`);
  }
  return JSON.parse(Buffer.from(found[1], "base64").toString("utf8"));
}

function chrome(profile, args) {
  return runTool(
    chromeBinary,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--no-first-run",
      "--no-default-browser-check",
      "--allow-file-access-from-files",
      "--force-device-scale-factor=1",
      `--user-data-dir=${profile}`,
      ...args,
    ],
    { timeout: CHROME_TIMEOUT_MS },
    chromeHint(),
    "Chrome",
  );
}

function runTool(binary, args, options, hint, what) {
  const run = spawnSync(binary, args, {
    encoding: "utf8",
    maxBuffer: MAX_BUFFER,
    killSignal: "SIGKILL",
    ...options,
  });
  if (run.error?.code === "ENOENT") {
    throw new Error(`${binary} was not found. ${hint}`);
  }
  if (run.error?.code === "ETIMEDOUT") {
    throw new Error(`${what} took longer than ${options.timeout / 1000} s, so it was stopped`);
  }
  if (run.error !== undefined) {
    throw new Error(`${what} did not run: ${run.error.message}`);
  }
  if (run.signal !== null) {
    throw new Error(`${what} was stopped by ${run.signal}`);
  }
  if (run.status !== 0 && binary !== CLAUDE) {
    throw new Error(`${binary} exited ${run.status}: ${run.stderr}`);
  }
  return run;
}

function sheetWidth() {
  const frames = WIDTHS.reduce((total, width) => total + width, 0);
  return frames + SHEET_GAP * (WIDTHS.length - 1) + SHEET_PADDING * 2;
}

function sheetHeight(frames) {
  const tallest = Math.max(...frames.map((frame) => frame.height));
  return tallest + SHEET_PADDING * 2;
}

function limitIssues(width, tally) {
  return Object.entries(PANE_LIMITS)
    .filter(([name, limit]) => tally[name] > limit)
    .map(([name, limit]) => ({
      rule: "pane-limit",
      text: `at ${width} px, ${name} is ${tally[name]}, over the pane limit of ${limit}: VS Code cuts the drawing`,
    }));
}

function writeReport(results, { installed, cli, newLook }) {
  const lines = [
    "# session-panel screens",
    "",
    `Drawn with Claude Code ${cli}. VS Code mapping copied from ${MIRRORED_VERSION}; installed extension: ${installed.version || "not found"}. ${fontNote()}`,
    `Widths: ${WIDTHS.join(", ")} px. Themes: ${themeNames(newLook).join(", ")}.`,
    "",
  ];
  let failures = 0;
  let warnings = 0;
  const failLines = [];
  for (const result of results) {
    lines.push(`## ${result.name}`, "");
    for (const issue of result.limits) {
      failures += 1;
      lines.push(`- FAIL ${issue.rule}: ${issue.text}`);
      failLines.push(`${result.name}: FAIL ${issue.rule}: ${issue.text}`);
    }
    for (const look of result.looks) {
      for (const frame of look.frames) {
        const failing = frame.issues.filter((issue) => !isUnverified(issue));
        warnings += frame.issues.length - failing.length;
        failures += failing.length;
        lines.push(...frameLines(look, frame));
        failLines.push(
          ...failing.map(
            (issue) => `${result.name}, ${look.themes} at ${frame.width} px: FAIL ${issue.rule}: ${issue.text}`,
          ),
        );
      }
      if (look.croppedFrom > 0) {
        lines.push(
          `- The images in ${look.themes} stop at ${MAX_SHOT_HEIGHT} px of ${look.croppedFrom} px; the checks above cover the whole screen.`,
        );
      }
    }
    lines.push("", ...imagesOf(result).map((image) => `![${result.name}](${image})`), "");
  }
  const summary = summaryLine(results, { failures, warnings, newLook });
  lines.splice(4, 0, summary, "");
  writeFileSync(join(next, "report.md"), `${lines.join("\n")}\n`);
  return { failures, summary, failLines };
}

function themeNames(newLook) {
  if (newLook.missing === undefined) {
    return [...THEMES, NEW_LOOK];
  }
  return THEMES;
}

function imagesOf(result) {
  return result.looks.flatMap((look) => look.images);
}

function frameLines(look, frame) {
  const head = `- ${look.themes} at ${frame.width} px: ${frame.issues.length} failing, ${frame.truncated.length} cut with an ellipsis`;
  const issues = frame.issues.map(issueLine);
  const cut = frame.truncated.slice(0, 5).map((text) => `  - cut to ${text.shown} characters: ${text.text}`);
  return [head, ...issues, ...cut];
}

function issueLine(issue) {
  if (isUnverified(issue)) {
    return `  - WARN ${issue.rule}: ${issue.text}`;
  }
  return `  - FAIL ${issue.rule}: ${issue.text}`;
}

function isUnverified(issue) {
  return !hasWindowsFonts() && WIDTH_RULES.has(issue.rule);
}

function summaryLine(results, { failures, warnings, newLook }) {
  return `${verdict(results, { failures, warnings, newLook })}\n${newLookNote(newLook)}`.trim();
}

function verdict(results, { failures, warnings, newLook }) {
  const screens = `${results.length} screens (${themeNames(newLook).join(", ")})`;
  if (failures > 0) {
    return `FAIL: ${failures} layout failures across ${screens}.`;
  }
  if (warnings > 0) {
    return `PASS: ${screens} at ${WIDTHS.join(", ")} px, with ${warnings} width warnings left unverified because Segoe UI was not found.`;
  }
  return `PASS: ${screens}, no layout failure at ${WIDTHS.join(", ")} px.`;
}

function newLookNote(newLook) {
  if (newLook.missing === undefined) {
    return "";
  }
  return `The new look was neither painted nor checked: ${newLook.missing}.`;
}

function review(results, model) {
  const servers = join(tempDir("session-panel-review-"), "no-mcp.json");
  writeFileSync(servers, JSON.stringify({ mcpServers: {} }));
  const prompt = [
    readFileSync(join(HERE, "review-prompt.md"), "utf8"),
    "",
    `Pane widths: ${WIDTHS.join(", ")} px.`,
    `DESIGN.md: ${join(MOD, "DESIGN.md")}`,
    `Layout report: ${join(OUT, "report.md")}`,
    "Screens:",
    ...results.flatMap(screenLines),
  ].join("\n");
  console.log(`Reviewing the screens with ${model}...`);
  const run = runTool(
    CLAUDE,
    [
      "-p",
      prompt,
      "--model",
      model,
      "--setting-sources",
      "project,local",
      "--strict-mcp-config",
      "--mcp-config",
      servers,
      "--no-session-persistence",
      "--allowedTools",
      "Read",
    ],
    { cwd: MOD, timeout: REVIEW_TIMEOUT_MS },
    CLAUDE_HINT,
    "the review",
  );
  if (run.status !== 0) {
    throw new Error(`the review failed: ${run.stderr}`);
  }
  writeFileSync(join(OUT, "review.md"), run.stdout);
  console.log(`Review: ${relative(process.cwd(), join(OUT, "review.md"))}`);
}

function screenLines(result) {
  return result.looks.flatMap((look) => {
    const images = look.images.map((image) => join(OUT, image));
    if (look.croppedFrom === 0) {
      return images;
    }
    return [...images, `(${result.name} in ${look.themes} is cut at ${MAX_SHOT_HEIGHT} px of ${look.croppedFrom} px)`];
  });
}

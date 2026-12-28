import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * The copy follows the pane of the extension's default look. To compare it with a newer version, search
 * `webview/index.js` for "--app-diff-addition-foreground". The object around it is THEME_KEYS, and the functions for a
 * Box's and a Text's style stand right after it. Cut that piece out, run it beside `boxStyle` and `textStyle` on the
 * same props, and compare what they return: names change with each build, results only when the drawing does.
 * "paneNodes" finds the limits, "Drawing cut at" what each element becomes, and "buttonDim_" in `index.css` its rules.
 *
 * The new look (`claudeCode.newLook`) takes the same styles through a second step, found by "--mod-added-background":
 * compare that piece with `newBoxStyle` and `newTextStyle`. Its rules are read from the installed extension at each run.
 * It draws a button with `plain` in a way of its own, which is not copied: the pane has none outside the terminal.
 */
export const MIRRORED_VERSION = "2.1.353";

export const PANE_LIMITS = { nodes: 10_000, depth: 32, stringChars: 262_144 };

const THEME_KEYS = {
  text: "var(--app-primary-foreground)",
  inverseText: "var(--app-primary-background)",
  inactive: "var(--app-secondary-foreground)",
  subtle: "var(--app-disabled-foreground)",
  secondaryText: "var(--app-secondary-foreground)",
  background: "var(--app-primary-background)",
  promptBorder: "var(--app-input-border)",
  error: "var(--app-error-foreground)",
  success: "var(--app-success-foreground)",
  warning: "var(--app-warning-foreground)",
  claude: "var(--app-claude-orange)",
  permission: "var(--app-accent-color)",
  suggestion: "var(--app-accent-color)",
  ide: "var(--app-accent-color)",
  diffAdded: "var(--app-diff-addition-foreground)",
  diffRemoved: "var(--app-diff-deletion-foreground)",
  userMessageBackground: "var(--app-secondary-background)",
  bashMessageBackgroundColor: "var(--app-code-background)",
};

/** The colours that the new look takes for another one. */
const RENAMED_COLORS = new Map([
  ["remember", "suggestion"],
  ["planMode", "suggestion"],
  ["merged", "magenta"],
  ["autoAccept", "magenta"],
  ["bashBorder", "magenta"],
  ["diffAddedWord", "diffAdded"],
  ["diffAddedDimmed", "diffAdded"],
  ["diffRemovedWord", "diffRemoved"],
  ["diffRemovedDimmed", "diffRemoved"],
]);

/** What the new look puts behind an added or a removed line. */
const LINE_BACKGROUNDS = new Map([
  ["diffAdded", "var(--mod-added-background)"],
  ["diffAddedDimmed", "var(--mod-added-background)"],
  ["diffAddedWord", "var(--mod-added-word-background)"],
  ["diffRemoved", "var(--mod-removed-background)"],
  ["diffRemovedDimmed", "var(--mod-removed-background)"],
  ["diffRemovedWord", "var(--mod-removed-word-background)"],
]);

/** On these the new look picks the text's colour by how dark the ground is. */
const GROUND_COLORS = new Set(["error", "success", "warning", "claude", "permission", "suggestion", "ide"]);
const PAGE_COLOR = /-background\)$/;
const LEAF_TYPES = new Set(["Button", "Select", "Input", "Link", "Code", "Markdown"]);

const ANSI_NAMES = new Set(["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white", "gray", "grey"]);
const HEX = /^#[0-9a-fA-F]{3,8}$/;
const RGB = /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/;
const PERCENT = /^\d+(\.\d+)?%$/;
const DIRECTIONS = ["row", "column", "row-reverse", "column-reverse"];
const WRAPS = ["wrap", "nowrap", "wrap-reverse"];
const ALIGNS = ["flex-start", "center", "flex-end", "stretch"];
const JUSTIFIES = ["flex-start", "center", "flex-end", "space-between", "space-around", "space-evenly"];

const THEMES = {
  dark: {
    "--vscode-foreground": "#cccccc",
    "--vscode-descriptionForeground": "#9d9d9d",
    "--vscode-disabledForeground": "#cccccc80",
    "--vscode-sideBar-background": "#181818",
    "--vscode-editor-background": "#1f1f1f",
    "--vscode-panel-border": "#2b2b2b",
    "--vscode-errorForeground": "#f85149",
    "--vscode-menu-foreground": "#cccccc",
    "--vscode-gitDecoration-addedResourceForeground": "#81b88b",
    "--vscode-gitDecoration-deletedResourceForeground": "#c74e39",
    "--vscode-button-foreground": "#ffffff",
    "--vscode-button-background": "#0078d4",
    "--vscode-editorWidget-border": "#cccccc33",
    "--vscode-input-foreground": "#cccccc",
    "--vscode-input-background": "#313131",
    "--vscode-input-border": "#3c3c3c",
    "--vscode-inlineChatInput-border": "#cccccc33",
    "--vscode-textCodeBlock-background": "#2b2b2b",
    "--vscode-toolbar-hoverBackground": "#5a5d5e50",
    "--vscode-textLink-foreground": "#4daafc",
    "--vscode-terminal-ansiBlack": "#000000",
    "--vscode-terminal-ansiRed": "#cd3131",
    "--vscode-terminal-ansiGreen": "#0dbc79",
    "--vscode-terminal-ansiYellow": "#e5e510",
    "--vscode-terminal-ansiBlue": "#2472c8",
    "--vscode-terminal-ansiMagenta": "#bc3fbc",
    "--vscode-terminal-ansiCyan": "#11a8cd",
    "--vscode-terminal-ansiWhite": "#e5e5e5",
    "--vscode-terminal-ansiBrightBlack": "#666666",
  },
  light: {
    "--vscode-foreground": "#3b3b3b",
    "--vscode-descriptionForeground": "#3b3b3b",
    "--vscode-disabledForeground": "#61616180",
    "--vscode-sideBar-background": "#f8f8f8",
    "--vscode-editor-background": "#ffffff",
    "--vscode-panel-border": "#e5e5e5",
    "--vscode-errorForeground": "#f85149",
    "--vscode-menu-foreground": "#3b3b3b",
    "--vscode-gitDecoration-addedResourceForeground": "#587c0c",
    "--vscode-gitDecoration-deletedResourceForeground": "#ad0707",
    "--vscode-button-foreground": "#ffffff",
    "--vscode-button-background": "#005fb8",
    "--vscode-editorWidget-border": "#3b3b3b33",
    "--vscode-input-foreground": "#3b3b3b",
    "--vscode-input-background": "#ffffff",
    "--vscode-input-border": "#cecece",
    "--vscode-inlineChatInput-border": "#3b3b3b33",
    "--vscode-textCodeBlock-background": "#f8f8f8",
    "--vscode-toolbar-hoverBackground": "#b8b8b850",
    "--vscode-textLink-foreground": "#005fb8",
    "--vscode-terminal-ansiBlack": "#000000",
    "--vscode-terminal-ansiRed": "#cd3131",
    "--vscode-terminal-ansiGreen": "#00bc00",
    "--vscode-terminal-ansiYellow": "#949800",
    "--vscode-terminal-ansiBlue": "#0451a5",
    "--vscode-terminal-ansiMagenta": "#bc05bc",
    "--vscode-terminal-ansiCyan": "#0598bc",
    "--vscode-terminal-ansiWhite": "#555555",
    "--vscode-terminal-ansiBrightBlack": "#666666",
  },
};

/** What only the new look reads. */
const NEW_LOOK_COLORS = `
  --vscode-focusBorder: #0078d4;
  --vscode-button-border: #ffffff1a;
`;

const FONT_VARIABLES = `
  --vscode-font-family: "Segoe WPC", "Segoe UI", system-ui, sans-serif;
  --vscode-chat-font-family: var(--vscode-font-family);
  --vscode-editor-font-family: Consolas, "Courier New", monospace;
  --vscode-editor-font-size: 14px;
`;

const APP_VARIABLES = `
  --app-primary-foreground: var(--vscode-foreground);
  --app-secondary-foreground: var(--vscode-descriptionForeground);
  --app-disabled-foreground: var(--vscode-disabledForeground);
  --app-primary-background: var(--vscode-sideBar-background);
  --app-secondary-background: var(--vscode-editor-background);
  --app-error-foreground: var(--vscode-errorForeground);
  --app-success-foreground: var(--vscode-gitDecoration-addedResourceForeground);
  --app-warning-foreground: var(--vscode-menu-foreground);
  --app-accent-color: var(--app-button-background);
  --app-diff-addition-foreground: var(--vscode-gitDecoration-addedResourceForeground);
  --app-diff-deletion-foreground: var(--vscode-gitDecoration-deletedResourceForeground);
  --app-button-foreground: var(--vscode-button-foreground);
  --app-button-background: var(--vscode-button-background);
  --app-widget-border: var(--vscode-editorWidget-border);
  --app-input-foreground: var(--vscode-input-foreground);
  --app-input-background: var(--vscode-input-background);
  --app-input-border: var(--vscode-inlineChatInput-border, var(--vscode-input-border));
  --app-code-background: var(--vscode-textCodeBlock-background);
  --app-ghost-button-hover-background: var(--vscode-toolbar-hoverBackground);
  --app-claude-orange: #d97757;
  --app-link-foreground: var(--vscode-textLink-foreground);
  --app-spacing-small: 4px;
  --app-spacing-medium: 8px;
  --app-monospace-font-family: var(--vscode-editor-font-family, monospace);
  --app-monospace-font-size-small: calc(var(--vscode-editor-font-size, 12px) - 2px);
  --app-ansi-black: var(--vscode-terminal-ansiBlack);
  --app-ansi-red: var(--vscode-terminal-ansiRed);
  --app-ansi-green: var(--vscode-terminal-ansiGreen);
  --app-ansi-yellow: var(--vscode-terminal-ansiYellow);
  --app-ansi-blue: var(--vscode-terminal-ansiBlue);
  --app-ansi-magenta: var(--vscode-terminal-ansiMagenta);
  --app-ansi-cyan: var(--vscode-terminal-ansiCyan);
  --app-ansi-white: var(--vscode-terminal-ansiWhite);
  --app-ansi-gray: var(--vscode-terminal-ansiBrightBlack);
`;

const ELEMENT_CSS = `
.root { font-family: var(--vscode-chat-font-family), "Mod cells"; line-height: 1.4; color: var(--app-primary-foreground); overflow-wrap: break-word; min-width: 0; }
.box { min-width: 0; }
.text { overflow-wrap: break-word; }
.root, .box, .box > .text, .box > .link, .button, .buttonDim, .markdownPlain, .field > span { unicode-bidi: plaintext; }
.text .text { display: inline !important; white-space: inherit !important; }
.cut { color: var(--app-secondary-foreground); font-style: italic; }
.link { color: var(--app-link-foreground); text-decoration: underline; cursor: pointer; }
.code { padding: var(--app-spacing-small); background: var(--app-code-background); border: 1px solid var(--app-widget-border); white-space: pre-wrap; font-family: var(--app-monospace-font-family); font-size: var(--app-monospace-font-size-small); border-radius: 4px; margin: 0; }
.button { white-space: nowrap; font-family: inherit; font-size: inherit; color: var(--app-button-foreground); background: var(--app-button-background); border: 1px solid var(--app-widget-border); padding: 0 var(--app-spacing-medium); cursor: pointer; border-radius: 4px; flex-shrink: 0; align-self: flex-start; }
.buttonDim { white-space: nowrap; font-family: inherit; font-size: inherit; color: var(--app-secondary-foreground); border: 1px solid var(--app-widget-border); padding: 0 var(--app-spacing-medium); cursor: pointer; background: 0 0; border-radius: 4px; flex-shrink: 0; align-self: flex-start; }
.markdownPlain { white-space: pre-wrap; overflow-wrap: anywhere; }
.field { display: flex; gap: var(--app-spacing-small); flex-wrap: wrap; flex: auto; align-items: center; min-width: 0; max-width: 100%; }
.field > span { flex: none; }
.input, .select { font-family: inherit; font-size: inherit; color: var(--app-input-foreground); background: var(--app-input-background); border: 1px solid var(--app-input-border); padding: 0 var(--app-spacing-small); border-radius: 4px; flex: 16ch; min-width: 8ch; max-width: 100%; }
`;

// The content of a docked pane starts 13 px from its side: 4 px around the frame, its line of 1 px and 8 px in the box.
// Here it is the line of .frame and the 12 px at the sides of .pane.
const SHEET_CSS = `
html, body { margin: 0; }
body { background: var(--vscode-editor-background); font-family: var(--vscode-font-family); font-size: 13px; color: var(--vscode-foreground); }
.sheet { display: flex; gap: 24px; align-items: flex-start; padding: 16px; }
.frame { flex: none; box-sizing: border-box; background: var(--vscode-sideBar-background); border: 1px solid var(--vscode-panel-border); }
.frame-title { padding: 4px 12px; font-size: 11px; color: var(--vscode-descriptionForeground); border-bottom: 1px solid var(--vscode-panel-border); }
.pane { padding: 8px 12px 12px; overflow-x: auto; }
`;

// The new look takes the 4 px away and has 11 px in the box, 3 px above the content and 8 px under it. The frame is
// drawn here too, so the box keeps only the variables of the extension's frame. Its stylesheet makes the page as high
// as the window, which would cut the sheet.
const NEW_LOOK_SHEET_CSS = `
html, body { display: block; height: auto; }
.pane { display: block; border: 0; padding: 3px 11px 8px; }
`;

const NEW_LOOK_FILE = join("webview", "newLook.css");
const CLASS_NAMES = [
  "root",
  "box",
  "text",
  "link",
  "code",
  "button",
  "buttonDim",
  "markdownPlain",
  "field",
  "input",
  "select",
  "cut",
];
/** Without its rule for one of these a picture would not show the new look. */
const NEEDED_CLASSES = ["root", "box", "text", "button", "buttonDim"];

const DEFAULT_LOOK = {
  classOf: (name) => name,
  box: (node) => boxStyle(node.props ?? {}),
  text: (node) => textStyle(node.props ?? {}),
};

// The rules of the new look read the text of an element's style as the browser writes it, and a copy of that text.
const STYLE_COPY_SCRIPT = `
for (const element of document.querySelectorAll(".pane [style]")) {
  const text = element.style.cssText;
  element.setAttribute("style", text);
  element.setAttribute("data-style", text);
}
`;

const CHECK_SCRIPT = `
const SELECT_ARROW = 20;
function visible(element) {
  const box = element.getBoundingClientRect();
  if (box.width === 0 && box.height === 0) {
    return false;
  }
  return !isClippedAway(element, box);
}
function isClippedAway(element, box) {
  for (let parent = element.parentElement; parent !== null; parent = parent.parentElement) {
    if (getComputedStyle(parent).overflow !== "hidden") {
      continue;
    }
    const room = parent.getBoundingClientRect();
    if (box.top >= room.bottom - 1 || box.left >= room.right - 1) {
      return true;
    }
  }
  return false;
}
function lineOf(element) {
  return parseFloat(getComputedStyle(element).lineHeight) || 18;
}
function charWidth(element) {
  const probe = document.createElement("span");
  probe.textContent = "0000000000";
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre";
  element.appendChild(probe);
  const width = probe.getBoundingClientRect().width / 10;
  probe.remove();
  return width || 7;
}
function snippet(element) {
  return element.textContent.replace(/\\s+/g, " ").trim().slice(0, 90);
}
function rowIssues(row, issues) {
  const kids = [...row.children].filter(visible);
  if (kids.length > 1 && row.dataset.wrap !== "asked") {
    const boxes = kids.map((kid) => kid.getBoundingClientRect());
    const lowestTop = Math.max(...boxes.map((box) => box.top));
    const highestBottom = Math.min(...boxes.map((box) => box.bottom));
    if (lowestTop >= highestBottom - 1) {
      issues.push({ rule: "row-breaks", text: "a row breaks onto more than one line: " + snippet(row) });
    }
  }
  for (const kid of kids) {
    if (kid.matches(".box[data-column]") || kid.querySelector(".box[data-column]") || kid.dataset.wrap === "asked") {
      continue;
    }
    if (kid.getBoundingClientRect().height > lineOf(kid) * 1.6) {
      issues.push({ rule: "text-wraps-in-row", text: "text wraps inside a row: " + snippet(kid) });
    }
  }
}
function clipEdge(element) {
  for (let parent = element.parentElement; parent !== null; parent = parent.parentElement) {
    if (getComputedStyle(parent).overflow === "hidden") {
      return parent.getBoundingClientRect().right;
    }
  }
  return Infinity;
}
function endsWithEllipsis(style) {
  return style.textOverflow === "ellipsis" || (style.webkitLineClamp !== undefined && style.webkitLineClamp !== "none");
}
function insideEllipsis(element) {
  const parent = element.parentElement && element.parentElement.closest(".text");
  return parent !== null && endsWithEllipsis(getComputedStyle(parent));
}
function selectIssues(select, issues, truncated) {
  const option = select.options[select.selectedIndex];
  if (option === undefined || !visible(select)) {
    return;
  }
  const probe = document.createElement("span");
  probe.textContent = option.textContent;
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre;font:" + getComputedStyle(select).font;
  document.body.appendChild(probe);
  const needed = probe.getBoundingClientRect().width;
  probe.remove();
  const style = getComputedStyle(select);
  const room = select.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - SELECT_ARROW;
  if (needed <= room + 1) {
    return;
  }
  const shown = Math.floor(room / charWidth(select));
  truncated.push({ text: option.textContent.slice(0, 90), shown });
  if (shown < 8) {
    issues.push({ rule: "select-cut", text: "a picker shows only " + shown + " characters of its chosen label: " + option.textContent.slice(0, 90) });
  }
}
function textIssues(text, issues, truncated) {
  if (!visible(text)) {
    return;
  }
  const style = getComputedStyle(text);
  if (!endsWithEllipsis(style) && !insideEllipsis(text) && text.getBoundingClientRect().right > clipEdge(text) + 1) {
    issues.push({ rule: "clipped", text: "text is cut at an edge with no ellipsis: " + snippet(text) });
  }
  if (style.textOverflow !== "ellipsis" || text.scrollWidth <= text.clientWidth + 1) {
    return;
  }
  const shown = Math.floor(text.clientWidth / charWidth(text));
  truncated.push({ text: snippet(text), shown });
  if (shown < 8) {
    issues.push({ rule: "label-squeezed", text: "a label shows only " + shown + " characters: " + snippet(text) });
  }
}
function check() {
  const frames = [];
  for (const frame of document.querySelectorAll(".frame")) {
    const pane = frame.querySelector(".pane");
    const issues = [];
    const truncated = [];
    if (pane.scrollWidth > pane.clientWidth + 1) {
      issues.push({ rule: "overflow", text: "content is " + pane.scrollWidth + "px wide in a " + pane.clientWidth + "px pane" });
    }
    for (const row of pane.querySelectorAll(".box[data-row]")) {
      rowIssues(row, issues);
    }
    for (const text of pane.querySelectorAll(".text")) {
      textIssues(text, issues, truncated);
    }
    for (const select of pane.querySelectorAll("select")) {
      selectIssues(select, issues, truncated);
    }
    frames.push({ width: Number(frame.dataset.width), issues, truncated, height: Math.ceil(frame.getBoundingClientRect().height) });
  }
  const report = { frames, height: Math.ceil(document.documentElement.scrollHeight) };
  document.body.dataset.report = btoa(unescape(encodeURIComponent(JSON.stringify(report))));
}
document.fonts.ready.then(check);
`;

/**
 * The new look of the extension in `folder`: its stylesheet, and the classes of a pane's elements in it. Each element
 * has two, one with the rules of every look and one with the new look's, and their endings change with each build.
 */
export function findNewLook(folder) {
  const file = join(folder, NEW_LOOK_FILE);
  if (folder === "" || !existsSync(file)) {
    return { missing: `${NEW_LOOK_FILE} of the VS Code extension was not found` };
  }
  const css = readFileSync(file, "utf8");
  const shared = /\.markdownPlain_([\w-]+)/.exec(css)?.[1];
  const own = /\[data-look="?new"?\] \.buttonDim_([\w-]+)/.exec(css)?.[1];
  const isWhole = NEEDED_CLASSES.every((name) => css.includes(`.${name}_${shared}`) && css.includes(`.${name}_${own}`));
  const frame = /\[data-look="?new"?\] \.(marked_[\w-]+)/.exec(css)?.[1];
  if (!isWhole || frame === undefined) {
    return { missing: `the classes of a pane's elements were not found in ${NEW_LOOK_FILE}` };
  }
  const classes = new Map(CLASS_NAMES.map((name) => [name, [name, `${name}_${shared}`, `${name}_${own}`].join(" ")]));
  classes.set("pane", `pane ${frame}`);
  return { file, look: { classOf: (name) => classes.get(name), box: newBoxStyle, text: newTextStyle } };
}

/** A page in the new look, in the dark colours: it is there for the layout, which does not depend on them. */
export function renderNewLookPage({ name, trees, newLook }) {
  const frames = trees.map(({ width, tree }) => frameHtml(name, tree, width, newLook.look)).join("");
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${escapeHtml(name)} new look</title>
<link rel="stylesheet" href="${escapeHtml(pathToFileURL(newLook.file).href)}">
<style>${fontFaces()}
:root {${themeVariables("dark")}${NEW_LOOK_COLORS}${FONT_VARIABLES}}
${SHEET_CSS}${NEW_LOOK_SHEET_CSS}</style></head>
<body data-look="new" class="vscode-dark"><div class="sheet">${frames}</div><script>${STYLE_COPY_SCRIPT}${CHECK_SCRIPT}</script></body></html>`;
}

export function renderPage({ name, trees, theme }) {
  const frames = trees.map(({ width, tree }) => frameHtml(name, tree, width, DEFAULT_LOOK)).join("");
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${escapeHtml(name)} ${theme}</title>
<style>${fontFaces()}
:root {${themeVariables(theme)}${FONT_VARIABLES}${APP_VARIABLES}}
${ELEMENT_CSS}${SHEET_CSS}</style></head>
<body><div class="sheet">${frames}</div><script>${CHECK_SCRIPT}</script></body></html>`;
}

export function measureTree(tree) {
  const tally = { nodes: 0, depth: 0, stringChars: 0 };
  walk(tree, 1, tally);
  return tally;
}

function walk(node, depth, tally) {
  if (typeof node === "string") {
    tally.stringChars += node.length;
    return;
  }
  if (node === null || typeof node !== "object") {
    return;
  }
  tally.nodes += 1;
  tally.depth = Math.max(tally.depth, depth);
  for (const child of node.children ?? []) {
    walk(child, depth + 1, tally);
  }
}

function frameHtml(name, tree, width, look) {
  return `<div class="frame" data-width="${width}" style="width:${width}px"><div class="frame-title">${escapeHtml(name)} · ${width} px</div><div class="${look.classOf("pane")}" data-engine-site="Pane" data-engine-pane><div class="${look.classOf("root")}">${element(tree, look)}</div></div></div>`;
}

function themeVariables(theme) {
  return Object.entries(THEMES[theme])
    .map(([name, value]) => `${name}: ${value};`)
    .join("\n");
}

/** Where WSL shows the fonts of Windows. */
const FONT_FOLDER = join("/mnt", "c", "Windows", "Fonts");

const WINDOWS_FONTS = [
  ["Segoe UI", 400, join(FONT_FOLDER, "segoeui.ttf")],
  ["Segoe UI", 700, join(FONT_FOLDER, "segoeuib.ttf")],
  ["Consolas", 400, join(FONT_FOLDER, "consola.ttf")],
];

export function hasWindowsFonts() {
  return WINDOWS_FONTS.every(([, , path]) => existsSync(path));
}

export function fontNote() {
  if (hasWindowsFonts()) {
    return "Fonts: Segoe UI and Consolas from Windows, as VS Code on Windows.";
  }
  return "Fonts: the system UI font, because Segoe UI was not found. Widths differ from VS Code on Windows, so the width checks (label-squeezed, select-cut) only warn.";
}

function fontFaces() {
  return WINDOWS_FONTS.filter(([, , path]) => existsSync(path))
    .map(
      ([family, weight, path]) =>
        `@font-face { font-family: "${family}"; font-weight: ${weight}; src: url("${pathToFileURL(path).href}"); }`,
    )
    .join("\n");
}

function element(node, look) {
  if (typeof node === "string") {
    return escapeHtml(node);
  }
  if (node === null || typeof node !== "object") {
    return "";
  }
  const props = node.props ?? {};
  const inner = (node.children ?? []).map((child) => element(child, look)).join("");
  switch (node.type) {
    case "Box":
      return boxHtml(node, inner, look);
    case "Text":
      return `<span class="${look.classOf("text")}" style="${styleText(look.text(node))}">${inner}</span>`;
    case "Button":
      return buttonHtml(props, inner, look);
    case "Select":
      return selectHtml(props, look);
    case "Input":
      return inputHtml(props, look);
    case "Link":
      return linkHtml(props, inner, look);
    case "Code":
      return `<pre class="${look.classOf("code")}"><code>${escapeHtml(String(props.source ?? ""))}</code></pre>`;
    case "Markdown":
      return `<div class="${look.classOf("text")} ${look.classOf("markdownPlain")}">${escapeHtml(String(props.text ?? ""))}</div>`;
    default:
      return inner;
  }
}

function boxHtml(node, inner, look) {
  const style = look.box(node);
  const marks = [];
  if (style.flexDirection.startsWith("row")) {
    marks.push("data-row");
  } else {
    marks.push("data-column");
  }
  if (node.props?.flexWrap === "wrap") {
    marks.push('data-wrap="asked"');
  }
  return `<div class="${look.classOf("box")}" ${marks.join(" ")} style="${styleText(style)}">${inner}</div>`;
}

function buttonHtml(props, inner, look) {
  const kind = when(props.dimColor === true, "buttonDim") ?? "button";
  const label = when(props.label !== undefined, escapeHtml(String(props.label))) ?? inner;
  const primary = when(props.variant === "primary", " data-primary") ?? "";
  return `<button type="button" class="${look.classOf(kind)}"${primary} data-key="${escapeHtml(String(props.key ?? ""))}">${label}</button>`;
}

function selectHtml(props, look) {
  const options = (props.options ?? [])
    .map((option) => {
      const selected = when(option.value === props.value, " selected") ?? "";
      return `<option value="${escapeHtml(option.value)}"${selected}>${escapeHtml(option.label ?? option.value)}</option>`;
    })
    .join("");
  return `<label class="${look.classOf("field")}">${fieldLabel(props.label)}<select class="${look.classOf("select")}">${options}</select></label>`;
}

function inputHtml(props, look) {
  const submit =
    when(
      props.submitLabel !== undefined,
      `<button type="submit" class="${look.classOf("button")}">${escapeHtml(props.submitLabel)}</button>`,
    ) ?? "";
  return `<label class="${look.classOf("field")}">${fieldLabel(props.label)}<input class="${look.classOf("input")}" placeholder="${escapeHtml(props.placeholder ?? "")}" value="${escapeHtml(props.value ?? "")}">${submit}</label>`;
}

function linkHtml(props, inner, look) {
  const text = inner || escapeHtml(String(props.label ?? props.href ?? ""));
  if (props.href === undefined) {
    return `<span class="${look.classOf("text")}">${text}</span>`;
  }
  return `<a class="${look.classOf("link")}" href="${escapeHtml(props.href)}">${text}</a>`;
}

function fieldLabel(label) {
  if (label === undefined || label === "") {
    return "";
  }
  return `<span>${escapeHtml(label)}</span>`;
}

function paint(value) {
  if (typeof value !== "string" || value === "") {
    return undefined;
  }
  if (Object.hasOwn(THEME_KEYS, value)) {
    return THEME_KEYS[value];
  }
  const bare = value.replace(/^ansi:/, "");
  const base = when(bare === "blackBright", "gray") ?? bare.replace(/Bright$/, "");
  if (ANSI_NAMES.has(base)) {
    return `var(--app-ansi-${base.replace("grey", "gray")})`;
  }
  if (HEX.test(value) || RGB.test(value)) {
    return value;
  }
  return undefined;
}

function finite(props, name) {
  const value = props[name];
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  return undefined;
}

function length(props, name, unit) {
  const value = props[name];
  if (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 10_000) {
    return `${value}${unit}`;
  }
  if (typeof value === "string" && PERCENT.test(value)) {
    return value;
  }
  return undefined;
}

function firstLength(props, names, unit) {
  for (const name of names) {
    const found = length(props, name, unit);
    if (found !== undefined) {
      return found;
    }
  }
  return undefined;
}

function oneOf(props, name, allowed) {
  const value = props[name];
  if (typeof value === "string" && allowed.includes(value)) {
    return value;
  }
  return undefined;
}

function boxStyle(props) {
  const flexDirection = oneOf(props, "flexDirection", DIRECTIONS) ?? "row";
  return {
    display: when(props.display === "none", "none") ?? "flex",
    flexDirection,
    flexGrow: finite(props, "flexGrow"),
    flexShrink: finite(props, "flexShrink"),
    flexWrap: oneOf(props, "flexWrap", WRAPS) ?? when(flexDirection.startsWith("row"), "wrap"),
    alignItems: oneOf(props, "alignItems", ALIGNS),
    justifyContent: oneOf(props, "justifyContent", JUSTIFIES),
    rowGap: length(props, "rowGap", "lh") ?? length(props, "gap", "lh"),
    columnGap: length(props, "columnGap", "ch") ?? length(props, "gap", "ch"),
    width: length(props, "width", "ch"),
    height: length(props, "height", "lh"),
    minWidth: length(props, "minWidth", "ch"),
    minHeight: length(props, "minHeight", "lh"),
    marginTop: firstLength(props, ["marginTop", "marginY", "margin"], "lh"),
    marginBottom: firstLength(props, ["marginBottom", "marginY", "margin"], "lh"),
    marginLeft: firstLength(props, ["marginLeft", "marginX", "margin"], "ch"),
    marginRight: firstLength(props, ["marginRight", "marginX", "margin"], "ch"),
    paddingTop: firstLength(props, ["paddingTop", "paddingY", "padding"], "lh"),
    paddingBottom: firstLength(props, ["paddingBottom", "paddingY", "padding"], "lh"),
    paddingLeft: firstLength(props, ["paddingLeft", "paddingX", "padding"], "ch"),
    paddingRight: firstLength(props, ["paddingRight", "paddingX", "padding"], "ch"),
    border: when(
      typeof props.borderStyle === "string",
      `1px solid ${paint(props.borderColor) ?? "var(--app-widget-border)"}`,
    ),
    borderRadius: when(props.borderStyle === "round", "6px"),
    backgroundColor: paint(props.backgroundColor),
    overflow: when(props.overflow === "hidden", "hidden"),
  };
}

function textStyle(props) {
  const wraps = props.wrap === undefined || props.wrap === "wrap";
  const maxLines = when(wraps, finite(props, "maxLines"));
  const style = {
    ...textColors(props),
    opacity: when(props.dimColor === true, 0.65),
    fontWeight: when(props.bold === true, 700),
    fontStyle: when(props.italic === true, "italic"),
    textDecoration: decoration(props),
    whiteSpace: when(wraps, "pre-wrap") ?? "pre",
    overflow: when(!wraps || maxLines !== undefined, "hidden"),
    textOverflow: when(!wraps && props.wrap !== "clip", "ellipsis"),
  };
  if (maxLines !== undefined) {
    Object.assign(style, {
      display: "-webkit-box",
      WebkitBoxOrient: "vertical",
      WebkitLineClamp: maxLines,
    });
  }
  return style;
}

function textColors(props) {
  const color = paint(props.color);
  const background = paint(props.backgroundColor);
  if (props.inverse !== true) {
    return { color, backgroundColor: background };
  }
  return {
    color: background ?? "var(--app-primary-background)",
    backgroundColor: color ?? "var(--app-primary-foreground)",
  };
}

function newBoxStyle(node) {
  return withLineBackground(node, boxStyle);
}

function newTextStyle(node) {
  const style = withLineBackground(node, textStyle);
  const { color = "text", backgroundColor, inverse } = node.props ?? {};
  if (color === "text" && inverse !== true && GROUND_COLORS.has(backgroundColor)) {
    return { ...style, color: undefined, "--ground": style.backgroundColor };
  }
  const isPageColored = PAGE_COLOR.test(style.color ?? "") && style.backgroundColor?.startsWith("var(") === true;
  if (isPageColored && (node.children ?? []).every((child) => typeof child === "string")) {
    return { ...style, "--inverse": 1 };
  }
  return style;
}

/** The first step with the new look's names of colours, and its own background behind an added or a removed line. */
function withLineBackground(node, firstStep) {
  const props = node.props ?? {};
  const style = firstStep({
    ...props,
    color: newName(props.color),
    backgroundColor: newName(props.backgroundColor),
    borderColor: newName(props.borderColor),
  });
  const isLine = LINE_BACKGROUNDS.has(props.backgroundColor) || RENAMED_COLORS.has(props.backgroundColor);
  if (!isLine || (node.type === "Text" && props.inverse === true) || !readsOnATint(node)) {
    return style;
  }
  return { ...style, backgroundColor: LINE_BACKGROUNDS.get(props.backgroundColor) };
}

function newName(color) {
  return RENAMED_COLORS.get(color) ?? color;
}

/** Whether the words in it have a colour of the theme, and none has the colour of the page. */
function readsOnATint(node) {
  const inks = inksOf(node, "theme");
  return inks.includes("theme") && !inks.includes("page");
}

function inksOf(node, around) {
  if (typeof node === "string") {
    return when(/\S/.test(node), [around]) ?? [];
  }
  if (LEAF_TYPES.has(node.type)) {
    return [around];
  }
  const ink = when(node.type === "Text", inkOf(node.props?.color)) ?? around;
  return (node.children ?? []).flatMap((child) => inksOf(child, ink));
}

function inkOf(color) {
  const painted = paint(color);
  if (painted === undefined) {
    return undefined;
  }
  if (PAGE_COLOR.test(painted)) {
    return "page";
  }
  return when(painted.startsWith("var("), "theme") ?? "mixed";
}

function when(condition, value) {
  if (condition) {
    return value;
  }
  return undefined;
}

function decoration(props) {
  const parts = [];
  if (props.underline === true) {
    parts.push("underline");
  }
  if (props.strikethrough === true) {
    parts.push("line-through");
  }
  if (parts.length === 0) {
    return undefined;
  }
  return parts.join(" ");
}

function styleText(style) {
  return Object.entries(style)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => `${cssName(name)}:${value}`)
    .join(";");
}

function cssName(name) {
  const kebab = name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
  if (kebab.startsWith("webkit-")) {
    return `-${kebab}`;
  }
  return kebab;
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

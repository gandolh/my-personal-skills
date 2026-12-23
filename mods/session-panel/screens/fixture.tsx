import type { AgentInfo, On, ToolCallInput, ToolCallResult } from "claude-code";
import type { Engine } from "claude-code/testing";
import { mock, test } from "claude-code/testing";

import { listedAgent, paneOf, showNetwork, showTab, spawnInput } from "../tests/support";

declare const console: { log: (line: string) => void };

type Picker = {
  select: (target: { key: string; value: string }) => Promise<unknown>;
  press: (target: { key: string }) => Promise<unknown>;
  find: (query: { type: string; text: RegExp }) => Promise<{ text: string } | undefined>;
  drawn: () => Promise<unknown>;
};

type Screen = {
  name: string;
  view: string;
  net: string;
  open: string;
  isRaw: boolean;
};

type DrawnNode = {
  type?: unknown;
  props?: { key?: unknown; value?: unknown; dimColor?: unknown };
  children?: unknown[];
};

const ROOT = "/work/shop";

const MOD = ".worktrees/pane-tabs/mods/session-panel";

const STALE_EDIT =
  "<tool_use_error>File has been modified since read, either by the user or by a linter. Read it again before you try to write to it.</tool_use_error>";

const FAILED_TEST = "FAIL tests/pane.test.tsx > the body store: a third answer drops the oldest\nexpected 2 to be 3";

const REFRESH =
  "curl -s -X POST localhost:3000/api/v1/inventory-stock-reports/refresh-all-figures -H 'Content-Type: application/json' -d @new.json";

const STATUS = "curl -s localhost:3000/api/v1/inventory-stock-reports/42";

const ISSUE_TOOL = "mcp__claude_ai_Atlassian__getJiraIssue";

const AGENT = "a41c9e7f2b";

const REVIEW = "ae83ebda69";

const DOCS = "ae10d9e5cb";

const CLAIMS = "a7d2c4e1f0";

const TESTS = "a5b6c7d8e9";

const ISSUE = '{"key":"AB-1234","fields":{"status":{"name":"In Review"}}}';

const PAIR = "GET localhost:3000/api/v1/inventory-stock-reports/42";

const REVIEW_PROMPT = [
  "You review a Claude Code mod read-only, as a senior reviewer doing the last pass",
  "before a draft pull request is offered for review. Return findings only.",
  "",
  "## Context",
  "session-panel records every tool call of a session and shows it in a pane.",
  "Root: mods/session-panel/. Read DESIGN.md first.",
  "",
  "## Your scope",
  "1. The diff of round 2: the splitter, masking, trimOldest and session.end.",
  '2. Call the staging API with --header "PRIVATE-TOKEN: abc123placeholder" only to read.',
  "3. Report each finding with file:line, impact, effort and a fix sketch.",
  "",
  "## Hard rules",
  "Never write a repo file. Never reproduce a secret value.",
].join("\n");

const QUESTIONS = [
  {
    question: "Should the export keep cancelled orders, or leave them out?",
    suggestion: "Leave them out, as today's report does",
  },
  { question: "May I delete the old staging database?" },
];

const SERVERS = [
  { name: "claude.ai Atlassian", scope: "claudeai", state: "connected" },
  { name: "claude.ai Slack", scope: "claudeai", state: "connected" },
  {
    name: "plugin:browser-tools:agent-browser",
    scope: "plugin",
    state: "connected",
  },
  { name: "claude.ai Google Calendar", scope: "claudeai", state: "pending" },
  { name: "claude.ai Linear", scope: "claudeai", state: "needs-auth" },
  { name: "search", scope: "user", state: "failed" },
] as const;

/** Characters a token of a result stands for, as the mod counts them. */
const CHARS_PER_TOKEN = 2.4;

const LONG_LINE = "  at the fixed session of the screens, one line of a long result\n";

const SCREENS: readonly Screen[] = [
  screen("agents", "agents", "activity"),
  { ...screen("main", "agents", "activity"), open: "main" },
  { ...screen("agent-working", "agents", "activity"), open: REVIEW },
  { ...screen("agent-done", "agents", "activity"), open: TESTS },
  screen("files", "files", "activity"),
  screen("network-activity", "network", "activity"),
  screen("network-writes", "network", "writes"),
  screen("network-diff", "network", "diff"),
  { ...screen("network-diff-raw", "network", "diff"), isRaw: true },
  screen("mcp", "mcp", "activity"),
  screen("questions", "questions", "activity"),
];

const EMPTY_SCREENS: readonly Screen[] = [
  screen("empty-agents", "agents", "activity"),
  screen("empty-files", "files", "activity"),
  screen("empty-network-diff", "network", "diff"),
  screen("empty-mcp", "mcp", "activity"),
  screen("empty-questions", "questions", "activity"),
];

function screen(name: string, view: string, net: string): Screen {
  return { name, view, net, open: "", isRaw: false };
}

const PANE_ROWS = 60;

const COLUMNS_AT_WIDTH: readonly (readonly [number, number])[] = [
  [240, 30],
  [320, 40],
  [420, 55],
];

function answer(on: On, answers: Record<string, ToolCallResult[]>) {
  on("tool.call", (_$, e) => answers[keyOf(e)]?.shift() ?? ok("ok"));
}

function keyOf(e: ToolCallInput): string {
  if ("command" in e && typeof e.command === "string") {
    return e.command;
  }
  if ("file_path" in e && typeof e.file_path === "string") {
    return `${String(e.tool)} ${e.file_path}`;
  }
  return String(e.tool);
}

function ok(text: string): ToolCallResult {
  return { result: text, text };
}

function failed(text: string): ToolCallResult {
  return { result: text, text, isError: true };
}

function denied(text: string): ToolCallResult {
  return { deny: text };
}

function modPath(file: string): string {
  return `${ROOT}/${MOD}/${file}`;
}

/** The answers of the reads of `hooks/file-0.ts` to `hooks/file-8.ts`. */
function sourceFiles(): Record<string, ToolCallResult[]> {
  const names = Array.from({ length: 9 }, (_, index) => modPath(`hooks/file-${index}.ts`));
  return Object.fromEntries(names.map((name) => [`Read ${name}`, Array.from({ length: 23 }, () => ok(long("", 460)))]));
}

/** Text of a size in tokens. */
function long(first: string, tokens: number): string {
  const length = Math.round(tokens * CHARS_PER_TOKEN);
  return `${first}\n${LONG_LINE.repeat(Math.ceil(length / LONG_LINE.length))}`.slice(0, length);
}

/** A conversation of so many tokens, compacted at 367,000 of a window of 400,000. */
function useContext(on: On, tokens: number, isWarm: boolean) {
  const context = { window: 1_000_000, tokens, percent: Math.round(tokens / 10_000) };
  const breakdown = {
    categories: [
      { id: "system_prompt", name: "System prompt", kind: "used", tokens: 9000 },
      { id: "system_tools", name: "System tools", kind: "used", tokens: 22_000 },
      { id: "messages", name: "Messages", kind: "used", tokens: tokens - 31_000 },
    ],
    totalTokens: tokens,
    rawMaxTokens: 400_000,
    autoCompactThreshold: 367_000,
  };
  on("session.measure", (_$, e) => ({ changed: e.changed }));
  on("session.usage", (_$, e) => ({
    value: {
      startedAt: 0,
      context: e.breakdown === undefined ? context : { ...context, breakdown },
      rateLimits: [
        limit("five_hour", 23, Date.UTC(2026, 10, 26, 15, 10, 0)),
        limit("seven_day", 78, Date.UTC(2026, 10, 29, 21, 0, 0)),
      ],
      promptCache: { isWarm, ttl: "1h" },
    } as never,
  }));
  return { context, rateLimits: [], changed: ["context" as const] };
}

function limit(kind: string, percentUsed: number, resetsAt: number) {
  return { kind, percentUsed, resetsAt: new Date(resetsAt).toISOString() };
}

async function seed($: Engine, on: On) {
  const clock = mock.clock(on, { now: Date.UTC(2026, 10, 26, 13, 0, 0) });
  on("session.root", () => ({ value: ROOT }));
  let listed: AgentInfo[] = [];
  const spawnIds = [TESTS, AGENT, REVIEW, DOCS, CLAIMS];
  on("agent.list", () => ({ value: listed }));
  on("state.get", { plugin: "engine", key: "servers" }, () => ({
    value: { value: SERVERS, version: 1 } as never,
  }));
  const measured = useContext(on, 228_000, true);
  on("agent.spawn", (_$, e) => ({
    model: modelFor(e.subagentType),
    agentId: spawnIds.shift() ?? "spare",
  }));
  on("classic.SubagentStop", () => ({}));
  answer(on, {
    ...sourceFiles(),
    [`Edit ${modPath("tests/pane.test.tsx")}`]: [failed(STALE_EDIT), ok("ok")],
    [`Read ${modPath("tests/pane.test.tsx")}`]: [ok(long("", 12_000))],
    "npm test": [failed(long(FAILED_TEST, 9000)), ok("34 pass"), ok(long("34 pass", 16_000))],
    "git status": [ok(long("", 5000))],
    [ISSUE_TOOL]: [ok(ISSUE)],
    WebFetch: [ok(long("", 8000))],
    "rm -rf node_modules": [denied("Denied by the session's permission rules")],
    [REFRESH]: [ok('{"accepted":3}')],
    [STATUS]: [ok('{"id":42,"status":"PENDING","done":0}'), ok('{"id":42,"status":"DONE","done":3}')],
  });

  await $.tool.call({
    tool: "mcp__session-panel__open_questions",
    questions: QUESTIONS,
  } as never);
  for (let index = 0; index < 200; index += 1) {
    await $.tool.call({
      tool: "Read",
      file_path: modPath(`hooks/file-${index % 9}.ts`),
    });
    await clock.advance(2000);
  }
  await $.tool.call({
    tool: "Read",
    file_path: modPath("tests/pane.test.tsx"),
  });
  await $.tool.call({
    tool: "Edit",
    file_path: modPath("tests/pane.test.tsx"),
    old_string: "a",
    new_string: "b",
  });
  await clock.advance(30_000);
  for (const file of [
    "components.tsx",
    "views.tsx",
    "trace-views.tsx",
    "format.ts",
    "uses.ts",
    "bodies.ts",
    "register.tsx",
  ]) {
    await $.tool.call({
      tool: "Edit",
      file_path: modPath(`hooks/${file}`),
      old_string: "a",
      new_string: "b",
    });
    await clock.advance(45_000);
  }
  await $.tool.call({
    tool: "Write",
    file_path: modPath("tests/capture.test.ts"),
    content: "x",
  });
  await $.tool.call({
    tool: "Write",
    file_path: `${ROOT}/README.md`,
    content: "x",
  });
  await $.agent.spawn(
    spawnInput({
      prompt: "Read the tests under tests/ and the pane views. List what the tests do not cover.",
      description: "Round 2: tests and remaining areas",
      subagentType: "general-purpose",
    }),
  );
  await clock.advance(60_000);
  await $.tool.call({ tool: "Bash", command: "git status" });
  await $.tool.call({ tool: "Bash", command: "rm -rf node_modules" });
  await $.tool.call({ tool: "Bash", command: "npm test" });
  await $.tool.call({
    tool: "Bash",
    command: "npx -y prettier@3.8.3 --write mods/session-panel/hooks/*.tsx mods/session-panel/tests/*.tsx",
  });
  await $.tool.call({ tool: "Bash", command: "npm test" });
  await $.tool.call({ tool: "Bash", command: STATUS });
  await clock.advance(1000);
  await $.tool.call({ tool: "Bash", command: REFRESH });
  await clock.advance(5000);
  await $.tool.call({ tool: "Bash", command: STATUS });
  await $.tool.call({ tool: ISSUE_TOOL, issueIdOrKey: "AB-1234" });
  await $.tool.call({
    tool: "WebFetch",
    url: "https://code.claude.com/docs/en/plugins-reference",
    prompt: "x",
  });
  await $.tool.call({
    tool: "Agent",
    description: "find every Box row in the views",
    prompt: "x",
    subagent_type: "Explore",
  });
  await $.agent.spawn(
    spawnInput({
      prompt: "Find every Box that draws a row in hooks/pane/views.",
      description: "find every Box row in the views",
      subagentType: "Explore",
      background: false,
    }),
  );
  await $.tool.call({ tool: "Skill", skill: "unslop" });
  for (const file of ["pane.view.tsx", "components.tsx", "use-rows.ts"]) {
    await $.tool.call({
      tool: "Read",
      file_path: modPath(`hooks/pane/${file}`),
      agentId: AGENT,
    });
    await clock.advance(15_000);
  }
  await $.classic.SubagentStop({
    agent_id: AGENT,
    agent_type: "Explore",
    agent_transcript_path: "/tmp/explore.jsonl",
    stop_hook_active: false,
    last_assistant_message: "The rows are drawn by UseRow, StatLine and the section heading in components.tsx.",
  });
  await clock.advance(20_000);
  await $.agent.spawn(
    spawnInput({
      prompt: REVIEW_PROMPT,
      description: "Round 3: review round 2's diff",
      subagentType: "general-purpose",
    }),
  );
  await $.agent.spawn(
    spawnInput({
      prompt: "Check DESIGN.md and README.md against the code.",
      description: "Round 3: docs drift and final pass",
      subagentType: "general-purpose",
    }),
  );
  await $.agent.spawn(
    spawnInput({
      prompt: "List every claim in DESIGN.md that names a file or a number.",
      description: "check DESIGN.md claims",
      subagentType: "Explore",
      parentAgentId: DOCS,
    }),
  );
  for (const file of ["network-calls.ts", "bodies.ts", "capture.repository.ts"]) {
    await $.tool.call({
      tool: "Read",
      file_path: modPath(`hooks/capture/${file}`),
      agentId: REVIEW,
    });
    await clock.advance(30_000);
  }
  await $.tool.call({
    tool: "Read",
    file_path: modPath("DESIGN.md"),
    agentId: DOCS,
  });
  await $.tool.call({
    tool: "Bash",
    command: "claude plugin test .",
    agentId: REVIEW,
  });
  listed = [
    listedAgent({
      id: TESTS,
      description: "Round 2: tests and remaining areas",
      status: "completed",
      taskStatus: "completed",
      tokenCount: 344_100,
      contextWindowSize: 1_000_000,
    }),
  ];
  await clock.advance(8 * 60_000);
  await $.classic.SubagentStop({
    agent_id: TESTS,
    agent_type: "general-purpose",
    agent_transcript_path: "/tmp/tests.jsonl",
    stop_hook_active: false,
    last_assistant_message:
      "Three gaps: no test drives the diff view on a phone, the cap test does not check the dropped note, and the widget has no empty state.",
  });
  listed = [
    listedAgent({
      id: REVIEW,
      description: "Round 3: review round 2's diff",
      label: "Running Read how a network row names a call",
      tokenCount: 300_900,
      contextWindowSize: 1_000_000,
    }),
    listedAgent({
      id: DOCS,
      description: "Round 3: docs drift and final pass",
      label: "Reading DESIGN.md",
      tokenCount: 237_200,
      contextWindowSize: 1_000_000,
    }),
    listedAgent({
      id: CLAIMS,
      type: "Explore",
      parentId: DOCS,
      description: "check DESIGN.md claims",
      status: "waiting",
      taskStatus: "running",
      tokenCount: 41_900,
      contextWindowSize: 1_000_000,
      model: "claude-sonnet-5-5",
    }),
  ];
  await clock.advance(4 * 60_000);
  await clock.advance(5_000);
  await $.tool.call({ tool: "Bash", command: "npm test" });
  await $.tool.call({
    tool: "Read",
    file_path: modPath("hooks/pane/views/mcp.view.tsx"),
    agentId: REVIEW,
  });
  await clock.advance(20_000);
  await $.session.measure(measured);
}

function modelFor(type: string): string {
  if (type === "Explore") {
    return "claude-sonnet-5-5";
  }
  return "claude-opus-5-5";
}

async function show(ui: Picker, screen: Screen) {
  await showTab(ui, "agents");
  await ui.press({ key: "agents:back" }).catch(ignore);
  if (screen.open !== "") {
    await ui.press({ key: `agent:${screen.open}` });
  }
  if (screen.view === "network") {
    await showNetwork(ui, screen.net);
  } else {
    await showTab(ui, screen.view);
  }
  if (screen.net === "diff" && screen.name.startsWith("network")) {
    await ui.select({ key: "pair", value: PAIR });
  }
  if (screen.isRaw) {
    await ui.press({ key: "diff:raw" });
  }
}

async function drawAtEveryWidth($: Engine, screen: Screen) {
  let isShown = false;
  for (const [width, columns] of COLUMNS_AT_WIDTH) {
    const ui = await $.ui.mount({ ...paneOf(columns, PANE_ROWS), surface: "vscode" });
    if (!isShown) {
      await show(ui, screen);
      isShown = true;
    }
    await print(ui, screen, width);
    await ui.unmount();
  }
}

async function print(ui: Picker, screen: Screen, width: number) {
  const tree = await ui.drawn();
  expectTab(tree, `tab:${screen.view}`, screen.name);
  if (screen.view === "network") {
    expectTab(tree, `net:${screen.net}`, screen.name);
  }
  if (screen.net === "diff" && screen.name.startsWith("network")) {
    expectChosen(tree, "pair", PAIR, screen.name);
  }
  console.log(`SCREEN ${screen.name} ${width} ${JSON.stringify(tree)}`);
}

function expectTab(tree: unknown, key: string, name: string) {
  const tab = findKeyed(tree, "Button", key);
  if (tab === undefined || tab.props?.dimColor !== false) {
    throw new Error(`${name}: the ${key} tab is not the chosen one`);
  }
}

function findKeyed(node: unknown, type: string, key: string): DrawnNode | undefined {
  if (node === null || typeof node !== "object") {
    return undefined;
  }
  const drawn: DrawnNode = node;
  if (drawn.type === type && drawn.props?.key === key) {
    return drawn;
  }
  for (const child of drawn.children ?? []) {
    const found = findKeyed(child, type, key);
    if (found !== undefined) {
      return found;
    }
  }
  return undefined;
}

function ignore(): void {}

function expectChosen(tree: unknown, key: string, value: string, name: string) {
  const chosen = selectValue(tree, key);
  if (chosen !== value) {
    throw new Error(`${name}: the ${key} picker shows ${String(chosen)}, not ${value}`);
  }
}

function selectValue(node: unknown, key: string): unknown {
  if (node === null || typeof node !== "object") {
    return undefined;
  }
  const drawn: DrawnNode = node;
  if (drawn.type === "Select" && drawn.props?.key === key) {
    return drawn.props.value;
  }
  for (const child of drawn.children ?? []) {
    const found = selectValue(child, key);
    if (found !== undefined) {
      return found;
    }
  }
  return undefined;
}

test("screens: one drawn tree per view, for the screenshot harness", { timeoutMs: 60_000 }, async ($, on) => {
  await seed($, on);
  for (const screen of SCREENS) {
    await drawAtEveryWidth($, screen);
  }
});

test("screens: nearly full with a cold cache, for the screenshot harness", async ($, on) => {
  mock.clock(on, { now: Date.UTC(2026, 10, 26, 13, 0, 0) });
  await $.session.measure(useContext(on, 341_000, false));
  await drawAtEveryWidth($, screen("context-cold", "agents", "activity"));
});

test("screens: the empty states, for the screenshot harness", async ($, on) => {
  mock.clock(on, { now: Date.UTC(2026, 10, 26, 13, 0, 0) });
  for (const screen of EMPTY_SCREENS) {
    await drawAtEveryWidth($, screen);
  }
});

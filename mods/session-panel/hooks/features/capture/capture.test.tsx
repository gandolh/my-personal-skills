import { expect, mock, test } from "claude-code/testing";

import { BODY_LIMIT_BYTES, cutToBytes, pushBody, toStoredBody } from "./stored-bodies";

import {
  SURFACES,
  answerInTurn,
  answerTools,
  eachSurface,
  paneOf,
  showNetwork,
  showTab,
  stateWrites,
  listedAgent,
  openCall,
} from "../../../tests/support";

const PANE = paneOf(90, 60);

const ISSUE_TOOL = "mcp__claude_ai_Atlassian__getJiraIssue";

type Pressable = {
  findAll: (query: { type: string }) => Promise<readonly { props: Record<string, unknown> }[]>;
  press: (target: { key: string }) => Promise<unknown>;
  drawn: () => Promise<unknown>;
};

/** The keys of the rows in the list of Activity. */
async function callRows(ui: Pressable): Promise<string[]> {
  const buttons = await ui.findAll({ type: "Button" });
  return buttons.map((button) => String(button.props.key)).filter((key) => key.startsWith("row:"));
}

/** The rows whose page has an answer to show. There has to be a row at least. */
async function answeredCalls(ui: Pressable): Promise<string[]> {
  const rows = await callRows(ui);
  expect(rows.length).toBeGreaterThan(0);
  const answered: string[] = [];
  for (const key of rows) {
    await ui.press({ key });
    if (!JSON.stringify(await ui.drawn()).includes("No answer kept.")) {
      answered.push(key);
    }
    await ui.press({ key: "call:back" });
  }
  return answered;
}

test("the body store: a third answer drops the oldest", async ($, on) => {
  const kept = pushBody(
    pushBody(pushBody([], toStoredBody("a", 1, "1")), toStoredBody("b", 2, "2")),
    toStoredBody("c", 3, "3"),
  );
  expect(kept.map((body) => body.callId)).toEqual(["b", "c"]);

  const clock = mock.clock(on, { now: 1_000_000 });
  answerInTurn(on, { "curl https://a.example/x": ['{"n":1}', '{"n":2}', '{"n":3}'] });
  for (let i = 0; i < 3; i++) {
    await $.tool.call({ tool: "Bash", command: "curl https://a.example/x" });
    await clock.advance(1000);
  }
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await openCall(ui, "GET a.example/x");
  expect(await ui.find({ type: "Text", text: /^- {2}2\s*$/ })).toBeDefined();
  expect(await ui.find({ type: "Text", text: /^\+ {2}3\s*$/ })).toBeDefined();
  expect(await ui.find({ type: "Text", text: /^- {2}1\s*$/ })).toBeUndefined();
  await ui.unmount();
});

test("the body store: an answer over 64 KB is cut and marked as cut", async ($, on) => {
  const big = "x".repeat(BODY_LIMIT_BYTES + 5000);
  const body = toStoredBody("a", 1, big);
  expect(body).toMatchObject({ isCut: true, bytes: BODY_LIMIT_BYTES + 5000 });
  expect(body.text.length).toBe(BODY_LIMIT_BYTES);
  expect(cutToBytes("é".repeat(10), 5)).toEqual({ text: "éé", isCut: true });

  const clock = mock.clock(on, { now: 1_000_000 });
  const written = stateWrites(on);
  answerInTurn(on, { "curl https://a.example/big": [big, `${big}y`] });
  await $.tool.call({ tool: "Bash", command: "curl https://a.example/big" });
  await clock.advance(1000);
  await $.tool.call({ tool: "Bash", command: "curl https://a.example/big" });
  expect(written.some((line) => line.includes('"isCut":true'))).toBe(true);
  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await openCall(ui, "GET a.example/big");
  expect(await ui.find({ type: "Text", text: /^Cut at 64 KB/ })).toBeDefined();
  await ui.unmount();
});

eachSurface("a masked value never reaches the state or the screen", async ($, on, surface) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  const written = stateWrites(on);
  const secret = "glpat-abc123placeholder";
  const curl = `curl -H "PRIVATE-TOKEN: ${secret}" "https://gitlab.com/api/v4/user?private_token=${secret}"`;
  const login = "curl -s -X POST https://login.example/oauth/token";
  answerInTurn(on, {
    [curl]: [`{"token":"${secret}","name":"a"}`, `{"token":"${secret}","name":"b"}`],
    [login]: [`{"access_token":"abc123placeholder${"a".repeat(140)}","token_type":"Bearer"}`],
  });
  await $.tool.call({ tool: "Bash", command: curl });
  await clock.advance(1000);
  await $.tool.call({ tool: "Bash", command: curl });
  await $.tool.call({ tool: "Bash", command: login });
  await $.tool.call({
    tool: "Bash",
    command: "GITLAB_TOKEN=abc123placeholder glab api user",
  });
  await $.tool.call({
    tool: "Bash",
    command: "mysql -uroot -pabc123placeholder shop",
  });

  expect(written.length).toBeGreaterThan(0);
  for (const line of written) {
    expect(line).not.toContain("abc123placeholder");
  }
  const ui = await $.ui.mount({ ...PANE, surface });
  for (const view of ["writes", "activity"]) {
    await showNetwork(ui, view);
    expect(JSON.stringify(await ui.drawn())).not.toContain("abc123placeholder");
  }
  const pages: string[] = [];
  for (const key of await callRows(ui)) {
    await ui.press({ key });
    pages.push(JSON.stringify(await ui.drawn()));
    if ((await ui.find({ key: "call:raw" })) !== undefined) {
      await ui.press({ key: "call:raw" });
      pages.push(JSON.stringify(await ui.drawn()));
    }
    await ui.press({ key: "call:back" });
  }
  expect(pages.filter((page) => page.includes('"name"') || page.includes("call:raw"))).toHaveLength(2);
  expect(pages.join("\n")).not.toContain("abc123placeholder");
  for (const view of ["files", "agents"]) {
    await ui.press({ key: `tab:${view}` });
    expect(JSON.stringify(await ui.drawn())).not.toContain("abc123placeholder");
  }
  await ui.unmount();
});

test("step 8's four calls land in the right group with the right R or W", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  answerInTurn(on, {});
  await $.tool.call({
    tool: "WebFetch",
    url: "https://github.com/data-goblin/claude-code-filetree",
    prompt: "x",
  });
  await $.tool.call({
    tool: "Bash",
    command: "glab api projects/:id/merge_requests/4321/discussions",
  });
  await $.tool.call({
    tool: "Bash",
    command: "curl -X POST localhost:3000/api/v1/inventory-stock-reports/refresh-all-figures -d @new.json",
  });
  await $.tool.call({
    tool: ISSUE_TOOL,
    cloudId: "example.atlassian.net",
    issueIdOrKey: "AB-1234",
  });

  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await ui.press({ key: "tab:network" });
  const rows = [
    ["group:github.com", "row:GET github.com/data-goblin/claude-code-filetree", "R"],
    ["group:gitlab.com", "row:GET gitlab.com/api/v4/projects/:id/merge_requests/4321/discussions", "R"],
    ["group:localhost:3000", "row:POST localhost:3000/api/v1/inventory-stock-reports/refresh-all-figures", "W"],
    ["group:claude.ai Atlassian", `row:${ISSUE_TOOL} AB-1234`, "R"],
  ] as const;
  for (const [group, row, kind] of rows) {
    expect(await ui.find({ key: group })).toBeDefined();
    expect((await ui.find({ key: row }))?.text.trim().startsWith(`${kind} `)).toBe(true);
  }
  await ui.unmount();
});

test("a JSON answer under 64 KB is stored as it came, and diffs field by field", () => {
  const items = Array.from({ length: 160 }, (_, index) => ({
    iid: index,
    state: "opened",
    title: "x".repeat(300),
  }));
  const before = toStoredBody("a", 1, JSON.stringify(items));
  const changed = items.map((item) => ({
    ...item,
    state: item.iid === 3 ? "merged" : item.state,
  }));
  const after = toStoredBody("b", 2, JSON.stringify(changed));
  expect(before.isCut).toBe(false);
  expect(after.text).toBe(JSON.stringify(changed));
});

test("an endpoint's two answers keep the order their calls started in", () => {
  const later = toStoredBody("b", 2000, '{"n":2}');
  const earlier = toStoredBody("a", 1000, '{"n":1}');
  expect(pushBody([later], earlier).map((body) => body.callId)).toEqual(["a", "b"]);
});

test("a webhook URL, a chained secret read and a cookie answer never reach the state", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  const written = stateWrites(on);
  const hook = "curl -X POST https://hooks.slack.com/services/T0ABCDEF1/B0ABCDEF1/abc123placeholder -d x";
  const chained = "glab variable get DB_PASSWORD && curl -s https://api.example.com/health";
  const wrapped = "sudo -E aws secretsmanager get-secret-value --secret-id x --query SecretString --output text";
  const cookies = "mcp__agent-browser__agent_browser_cookies_get";
  answerInTurn(on, {
    [hook]: ["ok"],
    [chained]: ["abc123placeholder\nok", "abc123placeholder\nok"],
    [wrapped]: ["abc123placeholder", "abc123placeholder"],
    [cookies]: ['[{"name":"sid","value":"abc123placeholder"}]', '[{"name":"sid","value":"abc123placeholder"}]'],
  });
  await $.tool.call({ tool: "Bash", command: hook });
  for (let round = 0; round < 2; round += 1) {
    await clock.advance(1000);
    await $.tool.call({ tool: "Bash", command: chained });
    await $.tool.call({ tool: "Bash", command: wrapped });
    await $.tool.call({ tool: cookies } as never);
  }

  expect(written.length).toBeGreaterThan(0);
  for (const line of written) {
    expect(line).not.toContain("abc123placeholder");
  }
  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await showTab(ui, "network");
  expect(await answeredCalls(ui)).toEqual(["row:POST hooks.slack.com/services/****"]);
  await ui.unmount();
});

test("a variables fetch whose path is longer than the kept target still keeps no answer", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  const project = "group%2F".repeat(40);
  const url = `https://gitlab.example.com/api/v4/projects/${project}app/variables`;
  const answer = '[{"key":"DEPLOY_HOST","value":"abc123placeholder"}]';
  answerInTurn(on, { WebFetch: [answer, answer] });
  await $.tool.call({ tool: "WebFetch", url, prompt: "List them." });
  await clock.advance(1000);
  await $.tool.call({ tool: "WebFetch", url, prompt: "List them." });

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await showTab(ui, "network");
  expect(await answeredCalls(ui)).toEqual([]);
  await ui.unmount();
});

test("a call run in the background keeps no answer", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  const command = "curl -s https://api.example.com/x";
  answerInTurn(on, { [command]: ["Command running in background", "started"] });
  await $.tool.call({ tool: "Bash", command, run_in_background: true });
  await clock.advance(1000);
  await $.tool.call({ tool: "Bash", command, run_in_background: true });

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await showTab(ui, "network");
  expect(await answeredCalls(ui)).toEqual([]);
  await ui.unmount();
});

test("two MCP searches with the same arguments share one endpoint, whatever their call ids", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  const search = "mcp__claude_ai_Atlassian__searchJiraIssuesUsingJql";
  answerInTurn(on, { [search]: ['{"total":1}', '{"total":2}'] });
  for (const id of ["toolu_1", "toolu_2"]) {
    await $.tool.call({
      tool: search,
      tool_use_id: id,
      cloudId: "c",
      jql: "project = VV",
    });
    await clock.advance(1000);
  }

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await showTab(ui, "network");
  const rows = await callRows(ui);
  expect(rows).toHaveLength(1);
  await ui.press({ key: rows[0] ?? "" });
  expect(await ui.find({ type: "Text", text: /^- {2}1$/ })).toBeDefined();
  expect(await ui.find({ type: "Text", text: /^\+ {2}2$/ })).toBeDefined();
  await ui.press({ key: "call:back" });
  await ui.unmount();
});

test(
  "answers past the state limit drop the oldest endpoints, and no call shows as failed",
  { timeoutMs: 120_000 },
  async ($, on) => {
    const clock = mock.clock(on, { now: 1_000_000 });
    const big = "x".repeat(60 * 1024);
    on("tool.call", () => ({ result: big, text: big }));
    for (let round = 0; round < 2; round += 1) {
      for (let index = 0; index < 40; index += 1) {
        await clock.advance(1000);
        await $.tool.call({
          tool: "WebFetch",
          url: `https://a.example/page/${index}`,
          prompt: "x",
        });
      }
    }

    const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
    expect(JSON.stringify(await ui.drawn())).not.toContain("Needs a look");
    await openCall(ui, "GET a.example/page/39");
    expect(await ui.find({ type: "Text", text: /^(\d\d:){2}\d\d · 60\.0 KB$/ })).toBeDefined();
    await ui.press({ key: "call:back" });
    await openCall(ui, "GET a.example/page/5");
    expect(await ui.find({ key: "call:raw" })).toBeDefined();
    await ui.press({ key: "call:back" });
    await openCall(ui, "GET a.example/page/0");
    expect(await ui.find({ type: "Text", text: /^No answer kept/ })).toBeDefined();
    await ui.unmount();
  },
);

test("past 100 endpoints with answers, the oldest endpoint's pair goes", { timeoutMs: 60_000 }, async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  answerInTurn(on, {});
  const fetch = (path: string) =>
    $.tool.call({
      tool: "WebFetch",
      url: `https://a.example/${path}`,
      prompt: "x",
    });
  for (let round = 0; round < 2; round += 1) {
    await clock.advance(1000);
    await fetch("first");
  }
  const before = await $.ui.mount({ ...PANE, surface: "vscode" });
  await openCall(before, "GET a.example/first");
  expect(await before.find({ key: "call:raw" })).toBeDefined();
  await before.unmount();

  for (let index = 0; index < 100; index += 1) {
    await clock.advance(1000);
    await fetch(`page/${index}`);
  }
  const after = await $.ui.mount({ ...PANE, surface: "vscode" });
  expect(await after.find({ type: "Text", text: /^No answer kept/ })).toBeDefined();
  await after.unmount();
});

test("past the caps, old reads go first and a write stays", { timeoutMs: 60_000 }, async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  on("session.root", () => ({ value: "/repo" }));
  answerTools(on);
  await $.tool.call({
    tool: "Bash",
    command: "curl -X POST https://a.example/x",
  });
  for (let index = 0; index < 500; index += 1) {
    await $.tool.call({
      tool: "WebFetch",
      url: `https://a.example/page/${index}`,
      prompt: "x",
    });
  }

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    await showTab(ui, "network");
    await ui.press({ key: "net:writes" });
    expect(await ui.find({ type: "Text", text: /^1 write$/ })).toBeDefined();
    await ui.press({ key: "net:activity" });
    await ui.unmount();
  }
});

test("an agent named by its description keeps no secret in state", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const written: string[] = [];
  on("state.set", (_$, e, next) => {
    written.push(JSON.stringify(e));
    return next(e);
  });
  on("agent.list", () => ({
    value: [
      {
        ...listedAgent({ id: "a1", type: "" }),
        description: "TOKEN=abc123placeholder",
      },
    ],
  }));
  answerTools(on);
  await $.tool.call({ tool: "Read", file_path: "/repo/a.ts", agentId: "a1" });

  expect(written.some((line) => line.includes("TOKEN="))).toBe(true);
  for (const line of written) {
    expect(line).not.toContain("abc123placeholder");
  }
});

test("a recording the state refuses goes to the debug log, and the tool's answer stays as it came", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const lines: string[] = [];
  on("ui.log", (_$, e) => {
    lines.push(`${e.to} ${e.text}`);
    return { value: undefined };
  });
  on("state.set", (_$, e, next) => {
    if (e.key === "bodies" || e.key === "runs") {
      return { deny: "over the limit" };
    }
    return next(e);
  });
  answerTools(on);
  on("agent.spawn", () => ({ model: "claude-opus-5-5", agentId: "a1" }));

  const ran = await $.tool.call({
    tool: "WebFetch",
    url: "https://a.example/x",
    prompt: "x",
  });
  await $.agent.spawn({
    tool_use_id: "",
    provider: { plugin: "engine", tier: "core" },
    parentModel: "claude-opus-5-5",
    background: false,
    fork: false,
    prompt: "Check it.",
    description: "Check it",
    subagentType: "general-purpose",
  });

  expect(ran).toMatchObject({ text: "ok" });
  expect(ran.isError).not.toBe(true);
  expect(lines).toHaveLength(2);
  for (const line of lines) {
    expect(line).toMatch(/^debug recording failed: .*over the limit$/);
  }
});

test("a recording the state refuses at its start goes to the debug log, and the call it added still finishes", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const lines: string[] = [];
  on("ui.log", (_$, e) => {
    lines.push(`${e.to} ${e.text}`);
    return { value: undefined };
  });
  let refusals = 1;
  on("state.set", (_$, e, next) => {
    if (e.key === "uses" && refusals > 0) {
      refusals -= 1;
      return { deny: "over the limit" };
    }
    return next(e);
  });
  answerTools(on);

  const ran = await $.tool.call({
    tool: "Bash",
    command: "curl -s https://a.example/x",
  });

  expect(ran).toMatchObject({ text: "ok" });
  expect(lines).toHaveLength(1);
  expect(lines[0]).toMatch(/^debug recording failed: .*over the limit$/);
  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await showTab(ui, "network");
  const drawn = JSON.stringify(await ui.drawn());
  expect(drawn).toContain("a.example");
  expect(drawn).not.toContain('"runs"');
  await ui.unmount();
});

test("long command bodies stay out of the state limit, so later calls are still recorded", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const lines: string[] = [];
  on("ui.log", (_$, e) => {
    lines.push(e.text);
    return { value: undefined };
  });
  answerTools(on);
  const body = "word ".repeat(20_000);

  for (let index = 0; index < 25; index += 1) {
    await $.tool.call({
      tool: "Bash",
      command: `twg jira workitem comment create --issue-id AB-${index} --body "${body}"`,
    });
  }
  await $.tool.call({ tool: "Bash", command: "curl -s https://a.example/x" });

  expect(lines).toEqual([]);
  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await showTab(ui, "network");
  expect(JSON.stringify(await ui.drawn())).toContain("a.example");
  await ui.unmount();
});

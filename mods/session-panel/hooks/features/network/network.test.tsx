import { expect, mock, test } from "claude-code/testing";

import type { Drawn } from "../../../tests/support";
import {
  answerInTurn,
  answerTools,
  drawnText,
  eachSurface,
  keptFromBefore,
  openCall,
  paneOf,
  showNetwork,
  showTab,
  toolKey,
} from "../../../tests/support";

const PANE = paneOf(70, 40);

const ISSUE_TOOL = "mcp__claude_ai_Atlassian__getJiraIssue";

type Drawing = Drawn & { drawn: () => Promise<unknown> };

/** Presses the newest write in the list of Writes. */
async function openWrite(ui: Drawing) {
  await showNetwork(ui, "writes");
  await ui.press({ key: /"key":"(write:[^"]+)"/.exec(JSON.stringify(await ui.drawn()))?.[1] ?? "no write" });
}

async function shows(ui: Drawing, text: string): Promise<boolean> {
  return drawnText(await ui.drawn()).includes(text);
}

eachSurface(
  "activity: calls are grouped by host, with R and W, on the terminal and in VS Code",
  async ($, on, surface) => {
    const clock = mock.clock(on, { now: 1_000_000 });
    answerInTurn(on, {});
    await $.tool.call({
      tool: "Bash",
      command: "glab api projects/1/merge_requests/4321/discussions",
    });
    await $.tool.call({
      tool: "Bash",
      command: "curl -X POST localhost:3000/api/v1/x -d @a.json",
    });
    await $.tool.call({ tool: ISSUE_TOOL, issueIdOrKey: "AB-1234" });
    await clock.advance(60_000);

    const ui = await $.ui.mount({ ...PANE, surface });
    await showNetwork(ui, "activity");
    if (surface === "terminal") {
      expect(await ui.find({ key: "group:gitlab.com" })).toBeDefined();
      expect(await ui.find({ key: "group:localhost:3000" })).toBeDefined();
      expect(await ui.find({ key: "group:claude.ai Atlassian" })).toBeDefined();
      const write = await ui.find({ key: "row:POST localhost:3000/api/v1/x" });
      expect(write?.text).toMatch(/^\s*W POST/);
      expect((await ui.find({ key: `row:${ISSUE_TOOL} AB-1234` }))?.text).toMatch(/^\s*R getJiraIssue AB-1234/);
    } else {
      for (const group of [/^gitlab\.com$/, /^localhost:3000$/]) {
        expect(await ui.find({ type: "Text", text: group })).toBeDefined();
      }
      expect(
        await ui.find({
          type: "Box",
          text: /^WPOST x\/api\/v1/,
        }),
      ).toBeDefined();
      expect(await ui.find({ type: "Box", text: /^RgetJiraIssue AB-1234/ })).toBeDefined();
    }
    await ui.unmount();
  },
);

eachSurface("writes: only the writes and the unsure calls show, with what came back", async ($, on, surface) => {
  mock.clock(on, { now: 1_000_000 });
  answerInTurn(on, {
    "curl -X POST localhost:3000/api/v1/x -d @a.json": ["201 · report created"],
  });
  await $.tool.call({
    tool: "Bash",
    command: "glab api projects/1/merge_requests/4321",
  });
  await $.tool.call({
    tool: "Bash",
    command: "curl -X POST localhost:3000/api/v1/x -d @a.json",
  });
  await $.tool.call({
    tool: "Bash",
    command: "aws sqs purge-queue --queue-url q",
  });

  const ui = await $.ui.mount({ ...PANE, surface });
  await showNetwork(ui, "writes");
  expect(
    await ui.find({
      type: "Text",
      text: /^1 write · 1 unsure$/,
    }),
  ).toBeDefined();
  expect(await ui.find({ type: "Text", text: /201 · report created/ })).toBeDefined();
  expect(await ui.find({ type: "Text", text: /the tool cannot say/ })).toBeDefined();
  expect(await ui.find({ key: "group:gitlab.com" })).toBeUndefined();
  expect(drawnText(await ui.drawn())).not.toMatch(/gitlab\.com|reads? only|hidden/);
  await ui.unmount();
});

eachSurface(
  "a call with two answers shows what changed field by field, with the writes made between them",
  async ($, on, surface) => {
    const clock = mock.clock(on, { now: 1_000_000 });
    const answers = ["In Progress", "In Review"];
    on("tool.call", { tool: ISSUE_TOOL }, () => {
      const text = JSON.stringify({
        key: "AB-1234",
        fields: { status: { name: answers.shift() } },
      });
      return { result: text, text };
    });
    answerInTurn(on, {});
    await $.tool.call({ tool: ISSUE_TOOL, issueIdOrKey: "AB-1234" });
    await clock.advance(1000);
    await $.tool.call({
      tool: "mcp__claude_ai_Atlassian__transitionJiraIssue",
      issueIdOrKey: "AB-1234",
      transition: { id: "31" },
    });
    await clock.advance(1000);
    await $.tool.call({ tool: ISSUE_TOOL, issueIdOrKey: "AB-1234" });

    const ui = await $.ui.mount({ ...PANE, surface });
    await openCall(ui, `${ISSUE_TOOL} AB-1234`);
    expect(await ui.find({ type: "Text", text: /^getJiraIssue AB-1234$/ })).toBeDefined();
    expect(await ui.find({ type: "Text", text: /^claude\.ai Atlassian$/ })).toBeDefined();
    expect(await ui.find({ type: "Text", text: /^(\d\d:){2}\d\d → (\d\d:){2}\d\d · 60 B → 58 B$/ })).toBeDefined();
    expect(await ui.find({ type: "Text", text: /^fields\.status\.name$/ })).toBeDefined();
    expect(await ui.find({ type: "Text", text: /^- {2}"In Progress"/ })).toBeDefined();
    expect(await ui.find({ type: "Text", text: /^\+ {2}"In Review"/ })).toBeDefined();
    expect(await ui.find({ type: "Text", text: /^Writes between the two$/ })).toBeDefined();
    expect(await ui.find({ type: "Text", text: /transitionJiraIssue AB-1234/ })).toBeDefined();
    expect(await ui.find({ key: "net:activity" })).toBeUndefined();
    await ui.press({ key: "call:back" });
    expect(await ui.find({ key: "net:activity" })).toBeDefined();
    await ui.unmount();
  },
);

test("a call with one answer shows that answer, and no Raw button", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  answerInTurn(on, {
    "curl https://a.example/x": ['{"n":1}', '{"n":2}'],
    "curl https://b.example/y": ['{"m":1}'],
  });
  await $.tool.call({ tool: "Bash", command: "curl https://a.example/x" });
  await clock.advance(1000);
  await $.tool.call({ tool: "Bash", command: "curl https://a.example/x" });
  await $.tool.call({ tool: "Bash", command: "curl https://b.example/y" });

  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await openCall(ui, "GET b.example/y");
  expect(await ui.find({ type: "Text", text: /^GET \/y$/ })).toBeDefined();
  expect(await ui.find({ type: "Text", text: /^b\.example$/ })).toBeDefined();
  expect(await ui.find({ type: "Text", text: /^(\d\d:){2}\d\d · 7 B$/ })).toBeDefined();
  expect(await ui.find({ type: "Text", text: /^ {2}"m": 1$/ })).toBeDefined();
  expect(await ui.find({ key: "call:raw" })).toBeUndefined();
  await ui.unmount();
});

test("a call that kept no answer says so", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  answerTools(on, { "curl https://a.example/x": { text: "502 Bad Gateway", isError: true } });
  await $.tool.call({ tool: "Bash", command: "curl https://a.example/x" });
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await openCall(ui, "GET a.example/x");
  expect(await ui.find({ type: "Text", text: /^GET \/x$/ })).toBeDefined();
  expect(await ui.find({ type: "Text", text: /^No answer kept\.$/ })).toBeDefined();
  expect(await ui.find({ key: "call:raw" })).toBeUndefined();
  await ui.unmount();
});

test("Raw shows the last answer whole and reads Fields, and the next call opens on its changes", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  answerInTurn(on, {
    "curl https://a.example/x": ['{"n":1,"same":true}', '{"n":2,"same":true}'],
    "curl https://a.example/y": ["same words", "same words"],
  });
  for (const path of ["x", "y", "x", "y"]) {
    await clock.advance(1000);
    await $.tool.call({ tool: "Bash", command: `curl https://a.example/${path}` });
  }
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await openCall(ui, "GET a.example/x");
  expect(await ui.find({ key: "call:raw" })).toMatchObject({ text: "Raw", props: { hotkey: "r" } });
  expect(await shows(ui, "same")).toBe(false);
  await ui.press({ key: "call:raw" });
  expect(await ui.find({ key: "call:raw" })).toMatchObject({ text: "Fields" });
  expect(await ui.find({ type: "Text", text: /^ {2}"n": 2,$/ })).toBeDefined();
  expect(await ui.find({ type: "Text", text: /^ {2}"same": true$/ })).toBeDefined();
  expect(await ui.find({ type: "Text", text: /^- {2}1$/ })).toBeUndefined();

  await ui.press({ key: "call:back" });
  await openCall(ui, "GET a.example/y");
  expect(await ui.find({ key: "call:raw" })).toMatchObject({ text: "Raw" });
  expect(await ui.find({ type: "Text", text: /^No change\.$/ })).toBeDefined();
  await ui.unmount();
});

test("Back leads to the list the press came from, and another tab keeps the page open", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  answerInTurn(on, { "curl -X POST https://a.example/x": ['{"made":1}'] });
  await $.tool.call({ tool: "Bash", command: "curl -X POST https://a.example/x" });
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await openWrite(ui);
  expect(await ui.find({ key: "net:writes" })).toBeUndefined();
  await showTab(ui, "files");
  expect(await shows(ui, '"made": 1')).toBe(false);
  await showTab(ui, "network");
  expect(await shows(ui, '"made": 1')).toBe(true);

  expect(await ui.find({ key: "call:back" })).toMatchObject({ text: "‹ Back", props: { hotkey: "b" } });
  await ui.press({ key: "call:back" });
  expect(await ui.find({ key: "net:writes" })).toMatchObject({ props: { dimColor: false } });
  expect(await shows(ui, "1 write")).toBe(true);
  await openCall(ui, "POST a.example/x");
  await ui.press({ key: "call:back" });
  expect(await ui.find({ key: "net:activity" })).toMatchObject({ props: { dimColor: false } });
  await ui.unmount();
});

test("/http opens the tab on its list, also when a call's page was open", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  answerInTurn(on, {});
  on("ui.panes", () => ({ value: [] }));
  on("ui.open", () => ({ value: { isPlaced: true } }));
  await $.tool.call({ tool: "Bash", command: "curl https://a.example/x" });
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await openCall(ui, "GET a.example/x");
  await showTab(ui, "agents");
  await $.command.run({
    command: "http",
    args: "",
    origin: { kind: "composer" },
    presentation: { isFullscreen: true, columns: 160 },
  });
  expect(await ui.find({ key: "row:GET a.example/x" })).toBeDefined();
  await ui.unmount();
});

test("a session that had the Diff view of 1.7.0 or the MCP tab open comes up on a list", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  answerInTurn(on, {});
  keptFromBefore(on, {
    pane: { shape: "pane-7", value: { tab: "mcp", folded: ["mcp:open"] } },
    network: { view: "diff", endpoint: "GET a.example/x", isRaw: true },
  });
  await $.tool.call({ tool: "Bash", command: "curl https://a.example/x" });
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  expect(await ui.find({ key: "tab:agents" })).toMatchObject({ props: { dimColor: false } });
  await showTab(ui, "network");
  expect(await ui.find({ key: "net:activity" })).toMatchObject({ props: { dimColor: false } });
  expect(await ui.find({ key: "row:GET a.example/x" })).toBeDefined();
  await ui.unmount();
});

eachSurface("a denied write is not counted and shows ⊘, a failed write shows ✗", async ($, on, surface) => {
  mock.clock(on, { now: 1_000_000 });
  on("tool.call", (_$, e) => {
    const command = toolKey(e);
    if (command.includes("/deny")) {
      return { deny: "Denied by a hook" };
    }
    if (command.includes("/fail")) {
      return { result: "502", text: "502 Bad Gateway", isError: true };
    }
    return { result: "ok", text: "ok" };
  });
  await $.tool.call({
    tool: "Bash",
    command: "curl -X POST https://a.example/deny",
  });
  await $.tool.call({
    tool: "Bash",
    command: "curl -X POST https://a.example/fail",
  });

  const ui = await $.ui.mount({ ...PANE, surface });
  await showNetwork(ui, "writes");
  expect(await ui.find({ type: "Text", text: /^1 write$/ })).toBeDefined();
  await ui.press({ key: "net:activity" });
  expect(await ui.find({ type: "Text", text: /^⊘ ?$/ })).toBeDefined();
  expect(await ui.find({ type: "Text", text: /^✗ ?$/ })).toBeDefined();
  await ui.unmount();
});

test("a call's page lists a write made by another agent between its two answers, with the agent named", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  answerInTurn(on, {
    "curl https://a.example/x": ['{"state":"open"}', '{"state":"done"}'],
  });
  await $.tool.call({ tool: "Bash", command: "curl https://a.example/x" });
  await clock.advance(1000);
  await $.tool.call({
    tool: "Bash",
    command: "curl -X POST https://a.example/x/close",
    agentId: "sub1",
  });
  await clock.advance(1000);
  await $.tool.call({ tool: "Bash", command: "curl https://a.example/x" });

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await openCall(ui, "GET a.example/x");
  expect(await ui.find({ type: "Text", text: /^Writes between the two$/ })).toBeDefined();
  const drawn = JSON.stringify(await ui.drawn());
  expect(drawn).toContain("POST close");
  expect(drawn).toContain('"sub1"');
  await ui.unmount();
});

eachSurface("a failed unsure call shows its error under it in Writes", async ($, on, surface) => {
  mock.clock(on, { now: 1_000_000 });
  on("tool.call", () => ({
    result: "AccessDenied",
    text: "An error occurred (AccessDenied) when calling the PurgeQueue operation",
    isError: true,
  }));
  await $.tool.call({
    tool: "Bash",
    command: "aws sqs purge-queue --queue-url https://sqs.example/q",
  });

  const ui = await $.ui.mount({ ...PANE, surface });
  await showNetwork(ui, "writes");
  expect(await ui.find({ type: "Text", text: /^error · An error occurred/ })).toBeDefined();
  await ui.unmount();
});

test("a row named from a cut path ends in … so it does not read as the whole name", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  answerInTurn(on, {});
  const file = "a".repeat(400);
  await $.tool.call({
    tool: "Bash",
    command: `curl -s https://gitlab.example.com/api/v4/projects/1/repository/files/${file}/raw`,
  });

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await showNetwork(ui, "activity");
  expect(await ui.find({ type: "Text", text: /^GET a+…$/ })).toBeDefined();
  await ui.unmount();
});

eachSurface(
  "writes: a denied write shows under its host with ⊘, counted as denied and not as a read",
  async ($, on, surface) => {
    mock.clock(on, { now: 1_000_000 });
    on("tool.call", () => ({ deny: "Denied by a hook" }));
    await $.tool.call({
      tool: "Bash",
      command: "curl -X POST https://a.example/deny",
    });

    const ui = await $.ui.mount({ ...PANE, surface });
    await showNetwork(ui, "writes");
    const drawn = JSON.stringify(await ui.drawn());
    expect(await ui.find({ type: "Text", text: /^0 writes · 1 denied$/ })).toBeDefined();
    expect(await ui.find({ type: "Text", text: /^⊘ ?$/ })).toBeDefined();
    expect(drawn).not.toContain("hidden");
    expect(drawn).not.toContain("reads only");
    expect(drawn).toContain("Denied by a hook");
    if (surface === "terminal") {
      expect(await ui.find({ key: "group:a.example" })).toBeDefined();
    }
    await ui.unmount();
  },
);

test("a failed call's name is red, and its error under a write is full strength", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  on("tool.call", () => ({
    result: "502",
    text: "502 Bad Gateway",
    isError: true,
  }));
  await $.tool.call({
    tool: "Bash",
    command: "curl -X POST https://a.example/api/annotate",
  });

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await showNetwork(ui, "writes");
  const name = await ui.find({ type: "Text", text: /^POST annotate$/ });
  expect(name?.props.color).toBe("error");
  const error = await ui.find({
    type: "Text",
    text: /^error · 502 Bad Gateway$/,
  });
  expect(error?.props.dimColor).not.toBe(true);
  await ui.unmount();
});

test("a write opens the page of a read on its path, which lists only the writes to that path", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  answerInTurn(on, {
    "curl https://h.example/api/issues/7": ['{"notes":1}', '{"notes":2}'],
    "curl https://h.example/api/user": ['{"n":"a"}', '{"n":"b"}'],
  });
  for (const command of [
    "curl https://h.example/api/issues/7",
    "curl https://h.example/api/user",
    "curl -X POST https://h.example/api/issues/7/notes -d body=x",
    "curl https://h.example/api/issues/7",
    "curl https://h.example/api/user",
  ]) {
    await clock.advance(1000);
    await $.tool.call({ tool: "Bash", command });
  }

  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await openWrite(ui);
  expect(await ui.find({ type: "Text", text: /^GET issues\/7$/ })).toBeDefined();
  expect(await ui.find({ type: "Text", text: /^h\.example · \/api$/ })).toBeDefined();
  expect(await ui.find({ type: "Text", text: /^Writes between the two$/ })).toBeDefined();
  await ui.press({ key: "call:back" });
  await openCall(ui, "GET h.example/api/user");
  expect(await ui.find({ type: "Text", text: /^GET user$/ })).toBeDefined();
  expect(await shows(ui, "Writes")).toBe(false);
  await ui.unmount();
});

test("a narrow terminal drops a heading's tool and a row's agent before it cuts a name below 10 characters", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  answerInTurn(on, {});
  await $.tool.call({
    tool: "WebFetch",
    url: "https://code.claude.com/docs/en/hooks",
    prompt: "x",
    agentId: "reviewer-one",
  });
  await $.tool.call({
    tool: "Read",
    file_path: "/repo/a.ts",
    agentId: "reviewer-two",
  });

  const ui = await $.ui.mount({
    ...PANE,
    props: { ...PANE.props, bodyColumns: 30 },
    surface: "terminal",
  });
  await showNetwork(ui, "activity");
  const heading = await ui.find({ key: "group:code.claude.com" });
  expect(heading?.text).toMatch(/code\.clau/);
  expect(heading?.text).not.toContain("WebFetch");
  const row = await ui.find({ key: "row:GET code.claude.com/docs/en/hooks" });
  expect(row?.text).not.toContain("reviewer");
  expect(row?.text).toMatch(/^\s*R \S.{9}/);
  await ui.unmount();
});

test("a path of a name and an id keeps both in the row's name", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  answerInTurn(on, {});
  await $.tool.call({
    tool: "Bash",
    command: "curl -s https://api.example.com/users/42",
  });

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await showNetwork(ui, "activity");
  expect(await ui.find({ type: "Text", text: /^GET \/users\/42$/ })).toBeDefined();
  await ui.unmount();
});

test("an open page stays when the call cap lets its calls go", { timeoutMs: 60_000 }, async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  on("tool.call", (_$, e) => {
    const text = "url" in e && String(e.url).endsWith("/first") ? "a" : "";
    return { result: text, text };
  });
  const fetch = (path: string) => $.tool.call({ tool: "WebFetch", url: `https://a.example/${path}`, prompt: "x" });
  for (let round = 0; round < 2; round += 1) {
    await clock.advance(1000);
    await fetch("first");
  }
  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await openCall(ui, "GET a.example/first");
  for (let index = 0; index < 500; index += 1) {
    await fetch(`page/${index}`);
  }
  expect(await ui.find({ type: "Text", text: /^GET a\.example\/first$/ })).toBeDefined();
  expect(await ui.find({ type: "Text", text: /^No change\.$/ })).toBeDefined();
  await ui.press({ key: "call:back" });
  expect(await ui.find({ key: "row:GET a.example/first" })).toBeUndefined();
  await ui.unmount();
});

test("pressing a write that kept no answer says so", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  on("tool.call", (_$, e) => {
    if (toolKey(e).includes("/fail")) {
      return { result: "502", text: "502 Bad Gateway", isError: true };
    }
    return { result: "ok", text: "ok" };
  });
  for (const command of [
    "curl https://a.example/x",
    "curl https://a.example/x",
    "curl -X POST https://b.example/fail",
  ]) {
    await clock.advance(1000);
    await $.tool.call({ tool: "Bash", command });
  }

  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await openWrite(ui);
  expect(await ui.find({ type: "Text", text: /^No answer kept\.$/ })).toBeDefined();
  await ui.unmount();
});

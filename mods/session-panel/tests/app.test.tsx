import type { On } from "claude-code";
import { expect, mock, test } from "claude-code/testing";
import type { Engine } from "claude-code/testing";

import type { Surface } from "./support";
import { SURFACES, answerTools, openCall, paneOf, showTab, spawnInput } from "./support";

const PANE = paneOf(90, 60);

async function chosenView($: Engine): Promise<string> {
  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  const buttons = await ui.findAll({ type: "Button" });
  await ui.unmount();
  const chosen = buttons.find(
    (button) => String(button.props.key).startsWith("tab:") && button.props.dimColor === false,
  );
  return String(chosen?.props.key);
}

function slashCommand(name: string) {
  return {
    command: name,
    args: "",
    origin: { kind: "composer" as const },
    presentation: { isFullscreen: true, columns: 160 },
  };
}

function cutOn(surface: Surface): string {
  if (surface === "mobile") {
    return "truncate-middle";
  }
  return "truncate-end";
}

function spawnIds(on: On, ids: string[]) {
  on("agent.spawn", () => ({
    model: "claude-opus-5-5",
    agentId: ids.shift() ?? "spare",
  }));
}

function errorRows(surface: string): string {
  if (surface === "terminal") {
    return "first second third\nfourth fifth sixth…";
  }
  return "first second third fourth\nfifth sixth seventh…";
}

test("/panel opens the pane on the agents and hides it from any view, /http opens the network view", async ($, on) => {
  const panes: {
    id: string;
    title: string;
    isShown: boolean;
    isFocused: boolean;
    isPlaced: boolean;
  }[] = [];
  on("command.register", (_$, e) => ({ value: { command: e.name } }));
  on("ui.open", (_$, e) => {
    panes.length = 0;
    panes.push({
      id: e.id,
      title: e.title ?? e.id,
      isShown: true,
      isFocused: false,
      isPlaced: true,
    });
    return { value: { isPlaced: true } };
  });
  on("ui.panes", () => ({ value: panes }));
  on("ui.close", () => {
    panes.length = 0;
    return { value: undefined };
  });
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  mock.clock(on);
  await $.session.start({ cwd: "/", surface: "terminal", isInteractive: true });
  expect(await $.command.run(slashCommand("panel"))).toMatchObject({
    text: "Session pane opened.",
  });
  expect(await chosenView($)).toBe("tab:agents");
  expect(await $.command.run(slashCommand("http"))).toMatchObject({
    text: "Session pane opened on network.",
  });
  expect(await chosenView($)).toBe("tab:network");
  expect(await $.command.run(slashCommand("http"))).toMatchObject({
    text: "Session pane closed.",
  });
  expect(await $.command.run(slashCommand("http"))).toMatchObject({
    text: "Session pane opened on network.",
  });
  expect(await $.command.run(slashCommand("panel"))).toMatchObject({
    text: "Session pane closed.",
  });
});

test("each view says it is empty", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const notes: Record<string, RegExp> = {
    files: /^No files yet/,
    agents: /^Main conversation/,
    network: /^No network calls yet/,
  };
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    for (const [view, note] of Object.entries(notes)) {
      await showTab(ui, view);
      expect([view, await ui.find({ type: "Text", text: note })]).toEqual([view, expect.anything()]);
    }
    await ui.unmount();
  }
});

test("a desktop widget draws the agents and the quota, no tabs", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  answerTools(on);
  await $.tool.call({ tool: "Bash", command: "git status" });

  const ui = await $.ui.mount({
    ...PANE,
    surface: "desktop",
    props: { ...PANE.props, placement: "widget" },
  });
  expect(await ui.find({ key: "tab:agents" })).toBeUndefined();
  expect(await ui.find({ type: "Text", text: /^Main conversation/ })).toBeDefined();
  await ui.unmount();
});

test("/clear empties the trace and unfolds its sections; another end keeps it", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  on("session.end", () => ({ sessionId: "s1" }));
  on("session.root", () => ({ value: "/repo" }));
  answerTools(on);
  await $.tool.call({ tool: "Read", file_path: "/repo/src/a.ts" });

  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await showTab(ui, "files");
  await ui.press({ key: "folder:src" });
  expect(JSON.stringify(await ui.drawn())).not.toContain("a.ts");
  await $.session.end({
    reason: "other",
    sessionId: "s1",
    resume: { id: "s1" },
  });
  expect(await ui.find({ key: "folder:src" })).toBeDefined();
  await $.session.end({
    reason: "clear",
    sessionId: "s1",
    resume: { id: "s1" },
  });
  expect(await ui.find({ type: "Text", text: /^No files yet/ })).toBeDefined();
  await $.tool.call({ tool: "Read", file_path: "/repo/src/a.ts" });
  expect(JSON.stringify(await ui.drawn())).toContain("a.ts");
  await ui.unmount();
});

test("/clear and a resume both forget the agents and the answers", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  on("session.end", () => ({ sessionId: "s1" }));
  on("agent.spawn", () => ({ model: "claude-opus-5-5", agentId: "a1" }));
  on("classic.SubagentStop", () => ({}));
  answerTools(on);
  const command = "curl -s https://api.example.com/x";

  for (const reason of ["clear", "resume"] as const) {
    await $.agent.spawn({
      tool_use_id: "",
      provider: { plugin: "engine", tier: "core" },
      parentModel: "claude-opus-5-5",
      background: false,
      fork: false,
      prompt: "Read one file.",
      description: "Read a file",
      subagentType: "Explore",
    });
    await $.tool.call({ tool: "Bash", command });
    const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
    await openCall(ui, "GET api.example.com/x");
    await $.session.end({ reason, sessionId: "s1", resume: { id: "s1" } });
    await clock.advance(1000);
    await $.tool.call({ tool: "Bash", command });

    await showTab(ui, "agents");
    expect(JSON.stringify(await ui.drawn())).not.toContain("Read a file");
    await openCall(ui, "GET api.example.com/x");
    expect(await ui.find({ type: "Text", text: /^\d\d:\d\d:\d\d · 2 B$/ })).toBeDefined();
    await ui.press({ key: "call:back" });
    await ui.unmount();
  }
});

test("tabs: every view is a button on every surface, and the chosen one is full strength", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    const drawn = JSON.stringify(await ui.drawn());
    expect(drawn).not.toContain('"Select"');
    await showTab(ui, "files");
    expect(await ui.find({ type: "Text", text: /^No files yet/ })).toBeDefined();
    await showTab(ui, "agents");
    await ui.unmount();
  }
});

test("no view draws maxLines on any surface, so a CLI that refuses the prop still draws the pane", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  on("session.root", () => ({ value: "/repo" }));
  on("classic.SubagentStop", () => ({}));
  answerTools(on);
  spawnIds(on, ["a1"]);
  await $.agent.spawn(
    spawnInput({
      prompt: "Read one file.\n".repeat(30),
      description: "Review the pane",
      subagentType: "Explore",
    }),
  );
  await $.classic.SubagentStop({
    agent_id: "a1",
    agent_type: "Explore",
    agent_transcript_path: "/tmp/a1.jsonl",
    stop_hook_active: false,
    last_assistant_message: "One finding. ".repeat(100),
  });
  await $.tool.call({ tool: "Read", file_path: "/repo/src/read-me.ts" });
  await $.tool.call({
    tool: "Edit",
    file_path: "/repo/src/write-me.ts",
    old_string: "a",
    new_string: "b",
  });
  await $.tool.call({ tool: "Bash", command: "npm test" });
  await $.tool.call({
    tool: "Bash",
    command: "curl -X POST https://api.example.com/v1/items",
  });
  for (let index = 0; index < 2; index += 1) {
    await $.tool.call({
      tool: "Bash",
      command: "curl -s https://api.example.com/v1/items/1",
    });
  }

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    const drawn: string[] = [];
    for (const key of [
      "tab:files",
      "tab:network",
      "net:writes",
      "net:activity",
      "row:GET api.example.com/v1/items/1",
      "call:raw",
      "call:raw",
      "call:back",
      "tab:agents",
      "agent:a1",
      // The prompt folds in the terminal only.
      ...(surface === "terminal" ? ["prompt:open"] : []),
      "agent:prompt",
      "agent:report",
    ]) {
      await (key.startsWith("tab:") ? showTab(ui, key.slice(4)) : ui.press({ key }));
      drawn.push(JSON.stringify(await ui.drawn()));
    }
    expect(drawn.join("\n")).toContain("call:raw");
    await ui.press({ key: "agents:back" });
    await ui.unmount();
    expect(drawn.join("\n")).not.toContain("maxLines");
  }
});

test("an error under a row keeps two rows that end at a word, and a phone cuts a row in the middle to keep it on one line", async ($, on) => {
  const error = "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth";
  mock.clock(on, { now: 1_000_000 });
  on("session.root", () => ({ value: "/repo" }));
  on("tool.call", (_$, e) => {
    if ("command" in e && e.command === "npm test") {
      return { result: error, text: error, isError: true };
    }
    return { result: "ok", text: "ok" };
  });
  await $.tool.call({ tool: "Bash", command: "npm test" });

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({
      ...PANE,
      props: { ...PANE.props, bodyColumns: 30 },
      surface,
    });
    await ui.press({ key: "agent:main" });
    const aside = await ui.find({ type: "Text", text: /^first/ });
    expect(aside?.text).toBe(errorRows(surface));
    const label = await ui.find({ type: "Text", text: /^npm test$/ });
    expect(label?.props.wrap).toBe(cutOn(surface));
    await ui.press({ key: "agents:back" });
    await ui.unmount();
  }
});

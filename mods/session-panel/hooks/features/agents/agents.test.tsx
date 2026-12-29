import type { AgentInfo, On } from "claude-code";
import { expect, mock, test } from "claude-code/testing";
import type { Engine } from "claude-code/testing";

import { SURFACES, answerTools, listedAgent, paneOf, showTab, spawnInput } from "../../../tests/support";

const PANE = paneOf(90, 60);

function spawnIds(on: On, ids: string[]) {
  on("agent.spawn", () => ({
    model: "claude-opus-5-5",
    agentId: ids.shift() ?? "spare",
  }));
}

function parentOf(index: number): string | undefined {
  if (index === 0) {
    return undefined;
  }
  return "a0";
}

function stopInput(agentId: string, message: string) {
  return {
    agent_id: agentId,
    agent_type: "general-purpose",
    agent_transcript_path: `/tmp/${agentId}.jsonl`,
    stop_hook_active: false,
    last_assistant_message: message,
  };
}

async function drawnAgents($: Engine, open: string): Promise<string> {
  const ui = await $.ui.mount(VSCODE);
  await showTab(ui, "agents");
  if (open !== "") {
    await ui.press({ key: `agent:${open}` });
  }
  const drawn = JSON.stringify(await ui.drawn());
  await ui.unmount();
  return drawn;
}

const VSCODE = { ...PANE, surface: "vscode" } as const;

test("agents: two agents of one type get numbered names on the map", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  on("session.root", () => ({ value: "/repo" }));
  on("agent.list", () => ({
    value: [listedAgent({ id: "a1", type: "Explore" }), listedAgent({ id: "a2", type: "Explore" })],
  }));
  answerTools(on);
  await $.tool.call({ tool: "Read", file_path: "/repo/a.ts", agentId: "a1" });
  await $.tool.call({ tool: "Read", file_path: "/repo/b.ts", agentId: "a2" });

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await showTab(ui, "agents");
  const drawn = JSON.stringify(await ui.drawn());
  expect(drawn).toContain("Explore 1");
  expect(drawn).toContain("Explore 2");
  await ui.unmount();
});

test("agents: each stands under its state with the one that started it, and › opens its details", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  on("session.root", () => ({ value: "/repo" }));
  on("classic.SubagentStop", () => ({}));
  answerTools(on);
  spawnIds(on, ["a1", "b1", "a2"]);
  await $.agent.spawn(
    spawnInput({
      prompt: "Review the diff. Use TOKEN=abc123placeholder to call the API.",
      description: "Review round 2",
      subagentType: "general-purpose",
    }),
  );
  await $.tool.call({
    tool: "Read",
    file_path: "/repo/src/x.ts",
    agentId: "a1",
  });
  await $.agent.spawn(
    spawnInput({
      prompt: "Check the tests.",
      description: "Unrelated check",
      subagentType: "Explore",
    }),
  );
  await $.agent.spawn(
    spawnInput({
      prompt: "Find the pane code.",
      description: "Find pane code",
      subagentType: "Explore",
      parentAgentId: "a1",
    }),
  );
  await clock.advance(65_000);
  await $.classic.SubagentStop({
    agent_id: "a2",
    agent_type: "Explore",
    agent_transcript_path: "/tmp/a2.jsonl",
    stop_hook_active: false,
    last_assistant_message: "Found it in hooks/pane.",
  });

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    await showTab(ui, "agents");
    let drawn = JSON.stringify(await ui.drawn());
    expect(drawn).toContain("Review round 2");
    expect(drawn).toContain("Find pane code");
    expect(drawn.indexOf("Working")).toBeLessThan(drawn.indexOf("Review round 2"));
    expect(drawn.indexOf("Review round 2")).toBeLessThan(drawn.indexOf('"Done"'));
    expect(drawn.indexOf('"Done"')).toBeLessThan(drawn.indexOf("Find pane code"));
    // Its row says it outside the terminal only.
    expect(drawn.includes("by Review round 2")).toBe(surface !== "terminal");

    await ui.press({ key: "agent:a1" });
    if (surface === "terminal") {
      await ui.press({ key: "prompt:open" });
    }
    drawn = JSON.stringify(await ui.drawn());
    expect(drawn).toContain("Opus 5.5");
    expect(drawn).toContain("Review the diff.");
    expect(drawn).not.toContain("abc123placeholder");

    await ui.press({ key: "agents:back" });
    await ui.press({ key: "agent:a2" });
    drawn = JSON.stringify(await ui.drawn());
    expect(drawn).toContain("Found it in hooks/pane.");
    expect(drawn).toContain("1m 5s");
    expect(drawn).toContain("by Review round 2");

    await ui.press({ key: "agents:back" });
    await ui.unmount();
  }
});

test("agents: a long report opens in full, and the map counts only the agents it leaves out", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  on("classic.SubagentStop", () => ({}));
  answerTools(on);
  const ids = Array.from({ length: 61 }, (_, index) => `a${index}`);
  spawnIds(on, [...ids]);
  for (const [index, id] of ids.entries()) {
    await $.agent.spawn(
      spawnInput({
        prompt: "Check one file.",
        description: `Check file ${index}`,
        subagentType: "Explore",
        parentAgentId: parentOf(index),
      }),
    );
    expect(id).toBe(`a${index}`);
  }
  const report = `The report starts here. ${"Each finding has a line. ".repeat(40)}The report ends here.`;
  await $.classic.SubagentStop({
    agent_id: "a0",
    agent_type: "Explore",
    agent_transcript_path: "/tmp/a0.jsonl",
    stop_hook_active: false,
    last_assistant_message: report,
  });

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await showTab(ui, "agents");
  expect(JSON.stringify(await ui.drawn())).not.toContain("not drawn");
  await ui.press({ key: "agent:a0" });
  const closed = await ui.find({ type: "Text", text: /^The report starts/ });
  expect(closed?.text.split("\n")).toHaveLength(8);
  expect(closed?.text).toMatch(/line\.…$/);
  expect(closed?.text).not.toContain("The report ends here.");
  await ui.press({ key: "agent:report" });
  const open = await ui.find({ type: "Text", text: /^The report starts/ });
  expect(open?.text).toBe(report);
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("an agent's prompt and report are masked before they are cut, so no part of a key that crosses the cut is kept", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const written: string[] = [];
  on("state.set", (_$, e, next) => {
    written.push(JSON.stringify(e));
    return next(e);
  });
  on("classic.SubagentStop", () => ({}));
  spawnIds(on, ["a1"]);
  await $.agent.spawn(
    spawnInput({
      prompt: `${"Read one file. ".repeat(399)}ab glpat-abc123placeholder`,
      description: "Long prompt",
      subagentType: "Explore",
    }),
  );
  await $.classic.SubagentStop({
    agent_id: "a1",
    agent_type: "Explore",
    agent_transcript_path: "/tmp/a1.jsonl",
    stop_hook_active: false,
    last_assistant_message: `${"One finding. ".repeat(152)}abcdefghijk glpat-abc123placeholder`,
  });

  expect(written.some((line) => line.includes("Read one file."))).toBe(true);
  expect(written.some((line) => line.includes("One finding."))).toBe(true);
  for (const line of written) {
    expect(line).not.toContain("abc123");
  }
});

test("agents: an ended agent's run time stays as it was while the clock moves on", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  on("classic.SubagentStop", () => ({}));
  spawnIds(on, ["a1"]);
  await $.agent.spawn(
    spawnInput({
      prompt: "Audit the docs.",
      description: "Audit the docs",
      subagentType: "general-purpose",
    }),
  );
  await clock.advance(65_000);
  await $.classic.SubagentStop(stopInput("a1", "Done."));
  await clock.advance(600_000);

  const drawn = await drawnAgents($, "");
  expect(drawn).toContain("ran 1m 5s");
  expect(drawn).toContain("10m ago");
  expect(drawn).not.toContain("11m");
});

test(
  "agents: past 400 agents the newest 400 stay, and a stop for one already let go adds none",
  { timeoutMs: 60_000 },
  async ($, on) => {
    const clock = mock.clock(on, { now: 1_000_000 });
    on("classic.SubagentStop", () => ({}));
    const ids = Array.from({ length: 401 }, (_, index) => `a${index}`);
    spawnIds(on, [...ids]);
    for (const [index, id] of ids.entries()) {
      await clock.advance(1000);
      await $.agent.spawn(
        spawnInput({
          prompt: "Check one file.",
          description: `Check file ${index}`,
          subagentType: "Explore",
        }),
      );
      expect(id).toBe(`a${index}`);
    }
    await $.classic.SubagentStop(stopInput("a0", "Done."));

    const drawn = await drawnAgents($, "");
    expect(drawn).toContain('" 400"');
    expect(drawn).toContain("Check file 400");
    expect(drawn).toContain("340 older agents not shown");
  },
);

test("agents: the map draws the newest 60 top-level agents and counts the older ones it leaves out", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  const ids = Array.from({ length: 61 }, (_, index) => `a${index}`);
  spawnIds(on, [...ids]);
  for (const index of ids.keys()) {
    await clock.advance(1000);
    await $.agent.spawn(
      spawnInput({
        prompt: "Check one file.",
        description: `Check file ${index}`,
        subagentType: "Explore",
      }),
    );
  }

  const drawn = await drawnAgents($, "");
  expect(drawn).toContain('"agent:a60"');
  expect(drawn).not.toContain('"agent:a0"');
  expect(drawn).toContain("1 older agent not shown");
});

test("agents: a stop with no spawn record takes its start, task and parent from the agent list", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  on("classic.SubagentStop", () => ({}));
  const lists: AgentInfo[][] = [
    [
      listedAgent({
        id: "x1",
        description: "Audit the docs",
        startTime: 970_000,
      }),
    ],
  ];
  on("agent.list", () => ({ value: lists.shift() ?? [] }));
  await $.classic.SubagentStop(stopInput("x1", "Done."));

  const drawn = await drawnAgents($, "");
  expect(drawn).toContain("Audit the docs");
  expect(drawn).toContain("ran 30.0s");
});

test("agents: an agent that Claude Code started for itself has no row", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  on("classic.SubagentStop", () => ({}));
  await $.classic.SubagentStop({ ...stopInput("f00dfeed1234", "Write the tests next"), agent_type: "" });

  const drawn = await drawnAgents($, "");
  expect(drawn).toContain("Main conversation");
  expect(drawn).not.toContain("f00dfeed");
  expect(drawn).not.toContain("Done");
});

test("agents: a stop that names no type ends an agent the pane knows", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  on("classic.SubagentStop", () => ({}));
  spawnIds(on, ["a1"]);
  await $.agent.spawn(
    spawnInput({
      prompt: "Fix it.",
      description: "Fix it",
      subagentType: "general-purpose",
    }),
  );
  await $.classic.SubagentStop({ ...stopInput("a1", "It works now."), agent_type: "" });

  const drawn = await drawnAgents($, "a1");
  expect(drawn).toContain("Done");
  expect(drawn).toContain("It works now.");
});

test("agents: a report that names no type still makes a row for an agent the pane doesn't know", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  on("agent.report", (_$, e) => ({ text: e.text }));
  const lists = [[listedAgent({ id: "x1", type: "", description: "Audit the docs" })]];
  on("agent.list", () => ({ value: lists.shift() ?? [] }));
  await $.agent.report({
    agentId: "x1",
    status: "completed",
    subagentType: "",
    provider: { plugin: "engine", tier: "core" },
    text: "Two pages are out of date.",
  });

  const drawn = await drawnAgents($, "x1");
  expect(drawn).toContain("Audit the docs");
  expect(drawn).toContain("Two pages are out of date.");
});

test("agents: a resumed agent keeps its first prompt, and its report shows again once it ended", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  on("classic.SubagentStop", () => ({}));
  spawnIds(on, ["r1", "r1"]);
  await $.agent.spawn(
    spawnInput({
      prompt: "Find the bug.",
      description: "Find the bug",
      subagentType: "general-purpose",
    }),
  );
  await clock.advance(5000);
  await $.classic.SubagentStop(stopInput("r1", "Found it in pane.ts."));
  await clock.advance(5000);
  await $.agent.spawn(
    spawnInput({
      prompt: "Now fix it.",
      description: "",
      subagentType: "general-purpose",
      resume: { agentId: "r1" },
    }),
  );

  const drawn = await drawnAgents($, "r1");
  expect(drawn).toContain("Find the bug.");
  expect(drawn).not.toContain("Now fix it.");
  expect(drawn).not.toContain("Found it in pane.ts.");
  expect(drawn).toContain("Working");
  await $.classic.SubagentStop(stopInput("r1", ""));
  // Its page is still open.
  expect(await drawnAgents($, "")).toContain("Found it in pane.ts.");
});

test("agents: a stop that lands before its spawn is recorded keeps its report and its end", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  on("classic.SubagentStop", () => ({}));
  const stopsFirst = (agentId: string, report: string) => async () => {
    await clock.advance(2000);
    await $.classic.SubagentStop(stopInput(agentId, report));
    return { model: "claude-opus-5-5", agentId };
  };
  const answers = [
    stopsFirst("a1", "Finished at once."),
    stopsFirst("r1", "First run."),
    stopsFirst("r1", "Second run."),
  ];
  on("agent.spawn", () => answers.shift()?.() ?? { deny: "no more" });
  await $.agent.spawn(
    spawnInput({
      prompt: "Check it.",
      description: "Check it",
      subagentType: "general-purpose",
    }),
  );
  await $.agent.spawn(
    spawnInput({
      prompt: "Find the bug.",
      description: "Find the bug",
      subagentType: "general-purpose",
    }),
  );
  await clock.advance(5000);
  await $.agent.spawn(
    spawnInput({
      prompt: "Now fix it.",
      description: "",
      subagentType: "general-purpose",
      resume: { agentId: "r1" },
    }),
  );

  const ui = await $.ui.mount(VSCODE);
  await showTab(ui, "agents");
  const map = JSON.stringify(await ui.drawn());
  expect(map).toContain("ran 2.0s");
  expect(map).not.toContain("Working");
  await ui.press({ key: "agent:a1" });
  const fresh = JSON.stringify(await ui.drawn());
  expect(fresh).toContain("Check it.");
  expect(fresh).toContain("Finished at once.");
  await ui.press({ key: "agents:back" });
  await ui.press({ key: "agent:r1" });
  const resumed = JSON.stringify(await ui.drawn());
  expect(resumed).toContain("Find the bug.");
  expect(resumed).toContain("Second run.");
  await ui.unmount();
});

test("agents: a stop another hook blocks keeps the agent working, and the next stop ends it", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  const answers: { block?: string }[] = [{ block: "Run the tests first." }];
  on("classic.SubagentStop", () => answers.shift() ?? {});
  spawnIds(on, ["a1"]);
  await $.agent.spawn(
    spawnInput({
      prompt: "Fix it.",
      description: "Fix it",
      subagentType: "general-purpose",
    }),
  );
  await clock.advance(2000);
  await $.classic.SubagentStop(stopInput("a1", "Done, I think."));

  const blocked = await drawnAgents($, "");
  expect(blocked).toContain("Working");
  expect(blocked).not.toContain("Done");
  await clock.advance(3000);
  await $.classic.SubagentStop(stopInput("a1", "The tests pass now."));
  expect(await drawnAgents($, "")).toContain("ran 5.0s");
  expect(await drawnAgents($, "a1")).toContain("The tests pass now.");
});

test("agents: past 400 agents, ended agents go before a working one", { timeoutMs: 60_000 }, async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  on("classic.SubagentStop", () => ({}));
  const ids = Array.from({ length: 402 }, (_, index) => `a${index}`);
  spawnIds(on, [...ids]);
  for (const [index, id] of ids.entries()) {
    await clock.advance(1000);
    await $.agent.spawn(
      spawnInput({
        prompt: "Check one file.",
        description: `Check file ${index}`,
        subagentType: "Explore",
      }),
    );
    if (index > 0) {
      await $.classic.SubagentStop(stopInput(id, "Done."));
    }
  }

  const ui = await $.ui.mount(VSCODE);
  const drawn = JSON.stringify(await ui.drawn());
  await ui.unmount();
  expect(drawn).toContain('"Check file 0"');
});

test("agents: a listed agent's task and what it is doing now are masked", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const token = "glpat-abc123placeholder";
  on("agent.list", () => ({
    value: [
      listedAgent({
        id: "x1",
        status: "running",
        taskStatus: "running",
        description: `Call the API with ${token}`,
        label: `Sending ${token} to the API`,
        startTime: 990_000,
      }),
    ],
  }));

  const drawn = await drawnAgents($, "");
  expect(drawn).not.toContain("abc123placeholder");
  expect(drawn).toContain("Sending glpat-**** to the API");
});

test("agents: a report cut at 2,000 characters says so", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  on("classic.SubagentStop", () => ({}));
  spawnIds(on, ["a1"]);
  await $.agent.spawn(
    spawnInput({
      prompt: "Review it.",
      description: "Review it",
      subagentType: "general-purpose",
    }),
  );
  await $.classic.SubagentStop(stopInput("a1", "One finding. ".repeat(200)));

  expect(await drawnAgents($, "a1")).toContain("Cut at 2,000 characters.");
});

test("agents: a short report draws one blank row for each run of blank lines", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  on("classic.SubagentStop", () => ({}));
  spawnIds(on, ["a1"]);
  await $.agent.spawn(
    spawnInput({
      prompt: "Review it.",
      description: "Review it",
      subagentType: "general-purpose",
    }),
  );
  await $.classic.SubagentStop(stopInput("a1", "\n\nFirst.\n\n\n\nSecond.\n\n"));

  const ui = await $.ui.mount(VSCODE);
  await showTab(ui, "agents");
  await ui.press({ key: "agent:a1" });
  const report = await ui.find({ type: "Text", text: /^First\./ });
  expect(report?.text).toBe("First.\n\nSecond.");
  expect(await ui.find({ key: "agent:report" })).toBeUndefined();
  await ui.unmount();
});

test("a pane narrower than 240 px cuts a prompt into rows of its real width", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  spawnIds(on, ["a1"]);
  await $.agent.spawn(
    spawnInput({
      prompt: "word ".repeat(40),
      description: "Review it",
      subagentType: "general-purpose",
    }),
  );

  const ui = await $.ui.mount({
    ...VSCODE,
    props: { ...PANE.props, bodyColumns: 24 },
  });
  await showTab(ui, "agents");
  await ui.press({ key: "agent:a1" });
  const prompt = await ui.find({ type: "Text", text: /^word/ });
  const rows = prompt?.text.split("\n") ?? [];
  expect(rows.length).toBeGreaterThan(1);
  for (const row of rows) {
    expect(row.length).toBeLessThanOrEqual(20);
  }
  await ui.unmount();
});

import type { On } from "claude-code";
import { expect, mock, test } from "claude-code/testing";

import { drawnText, eachSurface, paneOf, showNetwork, showTab } from "../../../tests/support";

const PANE = paneOf(60, 60);

const HEADING = /▸ MCP servers {2}\d$/;

const SERVERS = [
  { name: "claude.ai Slack", scope: "claudeai", state: "connected" },
  { name: "claude.ai Figma", scope: "claudeai", state: "connected" },
  { name: "plugin:tools:browser", scope: "plugin", state: "pending" },
  { name: "claude.ai Linear", scope: "claudeai", state: "needs-auth" },
  { name: "search", scope: "user", state: "failed" },
  { name: "old", scope: "user", state: "disabled" },
  { name: "session-panel", scope: "plugin", state: "connected" },
] as const;

function serveServers(on: On, servers: readonly unknown[]) {
  on("state.get", { plugin: "engine", key: "servers" }, () => ({
    value: { value: servers, version: 1 },
  }));
}

type Drawing = { findAll: (query: { type: string }) => Promise<readonly { text: string }[]> };

/** The rows of servers, from top to bottom: a mark, a name and what stands at the right edge. */
async function serverRows(ui: Drawing): Promise<string[]> {
  const boxes = await ui.findAll({ type: "Box" });
  return boxes.map((box) => box.text).filter((text) => /^[✗○●…](?!Main)[^✗○●…]+$/.test(text));
}

eachSurface("mcp: the servers stand at the end of Activity, what needs a look first", async ($, on, surface) => {
  mock.clock(on, { now: 1_000_000 });
  serveServers(on, SERVERS);
  on("tool.call", () => ({ result: "ok", text: "ok" }));
  await $.tool.call({ tool: "mcp__claude_ai_Slack__slack_search_channels" });
  await $.tool.call({ tool: "mcp__claude_ai_Slack__slack_search_channels" });

  const ui = await $.ui.mount({ ...PANE, surface });
  await showNetwork(ui, "activity");
  if (surface === "terminal") {
    await ui.press({ key: "mcp:open" });
  }
  expect(await serverRows(ui)).toEqual([
    "✗searchfailed",
    "○Linearsign in",
    "●Slack×2",
    "●Figma",
    "…browserconnecting",
    "○oldoff",
  ]);
  const drawn = drawnText(await ui.drawn());
  expect(drawn.indexOf("MCP servers")).toBeGreaterThan(drawn.indexOf("slack_search_channels"));
  await ui.unmount();
});

test("mcp: folded, only a server that failed or needs a sign-in shows", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  serveServers(on, SERVERS);
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await showTab(ui, "network");
  expect(await ui.find({ type: "Text", text: /^No network calls yet\.$/ })).toBeDefined();
  expect((await ui.find({ key: "mcp:open" }))?.text).toMatch(HEADING);
  expect(await serverRows(ui)).toEqual(["✗searchfailed", "○Linearsign in"]);
  await ui.press({ key: "mcp:open" });
  expect(await serverRows(ui)).toHaveLength(6);
  await ui.press({ key: "mcp:open" });
  expect(await serverRows(ui)).toHaveLength(2);
  await ui.unmount();
});

test("mcp: Writes has no servers, and with none there is no section", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  let servers: readonly unknown[] = SERVERS;
  on("state.get", { plugin: "engine", key: "servers" }, () => ({ value: { value: servers, version: 1 } }));
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await showNetwork(ui, "writes");
  expect(await ui.find({ key: "mcp:open" })).toBeUndefined();
  expect(await serverRows(ui)).toEqual([]);
  await showNetwork(ui, "activity");
  expect(await ui.find({ key: "mcp:open" })).toBeDefined();

  servers = SERVERS.filter((server) => server.name === "session-panel");
  await showTab(ui, "files");
  await showNetwork(ui, "activity");
  expect(await ui.find({ key: "mcp:open" })).toBeUndefined();
  expect(drawnText(await ui.drawn())).not.toContain("MCP");
  await ui.unmount();
});

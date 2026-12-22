import type { On } from "claude-code";
import { expect, mock, test } from "claude-code/testing";

import { SURFACES, paneOf } from "../../../tests/support";

const PANE = paneOf(60, 60);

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

test("mcp: the connected servers come first, the most used on top, with their calls", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  serveServers(on, SERVERS);
  on("tool.call", () => ({ result: "ok", text: "ok" }));
  await $.tool.call({ tool: "mcp__claude_ai_Slack__slack_search_channels" });
  await $.tool.call({ tool: "mcp__claude_ai_Slack__slack_search_channels" });

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    await ui.press({ key: "tab:mcp" });
    const drawn = JSON.stringify(await ui.drawn());
    expect(await ui.find({ type: "Box", text: /^●Slack×2$/ })).toBeDefined();
    expect(await ui.find({ type: "Box", text: /^●Figma$/ })).toBeDefined();
    expect(await ui.find({ type: "Text", text: /^session-panel$/ })).toBeUndefined();
    expect(drawn.indexOf('"Slack"')).toBeLessThan(drawn.indexOf('"Figma"'));
    expect(await ui.find({ type: "Text", text: /^browser$/ })).toBeDefined();
    await ui.unmount();
  }
});

test("mcp: the servers that are not connected stay folded until asked for", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  serveServers(on, SERVERS);
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await ui.press({ key: "tab:mcp" });
  expect((await ui.find({ key: "mcp:open" }))?.text).toMatch(/▸ Not connected {2}3/);
  expect(await ui.find({ type: "Text", text: /^Linear$/ })).toBeUndefined();
  await ui.press({ key: "mcp:open" });
  expect(await ui.find({ type: "Box", text: /^✗searchfailed$/ })).toBeDefined();
  expect(await ui.find({ type: "Box", text: /^○Linearsign in$/ })).toBeDefined();
  expect(await ui.find({ type: "Box", text: /^○oldoff$/ })).toBeDefined();
  await ui.unmount();
});

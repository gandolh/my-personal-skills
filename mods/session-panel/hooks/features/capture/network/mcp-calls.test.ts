import { expect, test } from "claude-code/testing";

import { mcpAnswersPrivately } from "./mcp-calls";

test("MCP: a browser's saved state keeps no answer", () => {
  expect(mcpAnswersPrivately("agent_browser_state_show")).toBe(true);
  expect(mcpAnswersPrivately("agent_browser_snapshot")).toBe(false);
});

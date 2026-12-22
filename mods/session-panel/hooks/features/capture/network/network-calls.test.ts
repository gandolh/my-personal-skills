import { expect, test } from "claude-code/testing";

import { settleKind, shapeToolCall } from "./network-calls";

test("WebFetch and WebSearch read", () => {
  expect(
    shapeToolCall("WebFetch", {
      url: "https://github.com/data-goblin/claude-code-filetree",
      prompt: "x",
    })[0],
  ).toMatchObject({
    group: "github.com",
    via: "WebFetch",
    kind: "R",
  });
  expect(shapeToolCall("WebSearch", { query: "claude code mods" })[0]).toMatchObject({
    group: "web search",
    kind: "R",
  });
});

test("MCP: a get tool reads, a transition tool writes, the server is the group, the id is the subject", () => {
  const read = shapeToolCall("mcp__claude_ai_Atlassian__getJiraIssue", {
    cloudId: "x",
    issueIdOrKey: "AB-1234",
  })[0];
  expect(read).toMatchObject({
    group: "claude.ai Atlassian",
    via: "MCP",
    target: "getJiraIssue AB-1234",
    kind: "R",
    subject: "AB-1234",
  });
  const write = shapeToolCall("mcp__claude_ai_Atlassian__transitionJiraIssue", {
    issueIdOrKey: "AB-1234",
    transition: { id: "31" },
  })[0];
  expect(write).toMatchObject({ kind: "W", subject: "AB-1234" });
  expect(
    shapeToolCall("mcp__claude_ai_Slack__slack_send_message", {
      channel_id: "C1",
      message: "hi",
    })[0]?.kind,
  ).toBe("W");
  expect(shapeToolCall("mcp__claude_ai_Atlassian__atlassianUserInfo", {})[0]?.kind).toBe("?");
});

test("the engine says read-only: that wins over the rules", () => {
  expect(settleKind("?", true)).toBe("R");
  expect(settleKind("W", false)).toBe("W");
});

test("MCP: a thread id is the subject, and a call with no id pairs by its arguments", () => {
  expect(shapeToolCall("mcp__claude_ai_Gmail__get_thread", { thread_id: "t1" })[0]).toMatchObject({
    subject: "t1",
    target: "get_thread t1",
  });
  const search = (jql: string) =>
    shapeToolCall("mcp__claude_ai_Atlassian__searchJiraIssuesUsingJql", {
      cloudId: "c",
      jql,
      fields: ["summary"],
    })[0]?.endpoint;
  expect(search("project = VV")).toBe(search("project = VV"));
  expect(search("project = VV")).not.toBe(search("assignee = me"));
});

test("MCP: a call with no id keeps its argument values out of the endpoint", () => {
  const fill = (args: Record<string, unknown>) => shapeToolCall("mcp__chrome-devtools__fill", args)[0]?.endpoint ?? "";
  const typed = fill({ uid: "e1", value: "abc123placeholder" });
  expect(typed).not.toContain("abc123placeholder");
  expect(typed).toBe(fill({ value: "abc123placeholder", uid: "e1" }));
  expect(typed).not.toBe(fill({ uid: "e1", value: "other" }));
  const search = (fields: string[]) =>
    shapeToolCall("mcp__claude_ai_Atlassian__searchJiraIssuesUsingJql", {
      jql: "project = VV",
      fields,
    })[0]?.endpoint;
  expect(search(["summary"])).not.toBe(search(["status"]));
});

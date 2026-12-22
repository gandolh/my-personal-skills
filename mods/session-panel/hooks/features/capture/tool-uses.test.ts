import { expect, test } from "claude-code/testing";

import { folderOf, outcomeOf, relativePath, shapeUse } from "./tool-uses";

const ROOT = "/repo";

test("Read and Edit are a file read and a file write, with the path made relative to the project root", () => {
  expect(shapeUse("Read", { file_path: "/repo/src/a.ts" }, ROOT)).toEqual({
    kind: "file",
    op: "read",
    target: "src/a.ts",
    folder: "src",
    label: "a.ts",
  });
  expect(shapeUse("Edit", { file_path: "/repo/src/a.ts", old_string: "x" }, ROOT)).toMatchObject({
    kind: "file",
    op: "write",
    target: "src/a.ts",
  });
  expect(shapeUse("NotebookEdit", { notebook_path: "/tmp/n.ipynb" }, ROOT)).toMatchObject({
    op: "write",
    target: "/tmp/n.ipynb",
    folder: "/tmp",
    label: "n.ipynb",
  });
});

test("Grep and Glob read the folder they search", () => {
  expect(shapeUse("Grep", { pattern: "TODO", path: "/repo/src" }, ROOT)).toEqual({
    kind: "file",
    op: "read",
    target: "src",
    folder: "src",
    label: "grep TODO",
  });
  expect(shapeUse("Glob", { pattern: "**/*.ts" }, ROOT)).toMatchObject({
    folder: ".",
    label: "glob **/*.ts",
  });
});

test("Bash is a command on one line, with token values masked", () => {
  const use = shapeUse(
    "Bash",
    {
      command: 'curl -H "PRIVATE-TOKEN: glpat-abc123placeholder"\n  https://gitlab.com/api/v4/user',
    },
    ROOT,
  );
  expect(use).toMatchObject({ kind: "command", op: "exec" });
  expect(use?.label).not.toContain("abc123placeholder");
  expect(use?.label).not.toContain("\n");
});

test("web, MCP, agent and skill calls each get their own kind", () => {
  expect(shapeUse("WebFetch", { url: "https://example.com/a" }, ROOT)).toMatchObject({
    kind: "net",
    label: "https://example.com/a",
  });
  expect(shapeUse("WebSearch", { query: "knip" }, ROOT)).toMatchObject({
    kind: "net",
    label: "search knip",
  });
  expect(shapeUse("mcp__claude_ai_Atlassian__getJiraIssue", {}, ROOT)).toMatchObject({
    kind: "mcp",
    label: "claude.ai Atlassian getJiraIssue",
  });
  expect(shapeUse("Agent", { subagent_type: "Explore", description: "find the pane code" }, ROOT)).toMatchObject({
    kind: "agent",
    label: "Explore: find the pane code",
  });
  expect(shapeUse("Skill", { skill: "unslop" }, ROOT)).toMatchObject({
    kind: "skill",
    label: "unslop",
  });
});

test("a tool with nothing to show stays out", () => {
  expect(shapeUse("TodoWrite", { todos: [] }, ROOT)).toBe(null);
  expect(shapeUse("Read", {}, ROOT)).toBe(null);
  expect(shapeUse("Skill", {}, ROOT)).toBe(null);
});

test("a deny is denied, an error result is an error, anything else is ok", () => {
  expect(outcomeOf({ deny: "no" })).toBe("denied");
  expect(outcomeOf({ isError: true })).toBe("error");
  expect(outcomeOf({})).toBe("ok");
});

test("paths: the root itself is the dot folder, a path outside the root stays absolute", () => {
  expect(relativePath(ROOT, "/repo")).toBe(".");
  expect(relativePath(ROOT, "/repository/a")).toBe("/repository/a");
  expect(relativePath("", "/repo/a")).toBe("/repo/a");
  expect(folderOf("a.ts")).toBe(".");
  expect(folderOf("/a.ts")).toBe("/");
});

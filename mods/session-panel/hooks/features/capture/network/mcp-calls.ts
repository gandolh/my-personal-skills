import type { CallKind } from "../../../../types";
import type { CallShape } from "./call-shape";
import { fingerprint } from "./call-shape";

const MCP_READ_WORDS = [
  "get",
  "list",
  "search",
  "read",
  "fetch",
  "find",
  "lookup",
  "query",
  "describe",
  "view",
  "show",
];

const MCP_WRITE_WORDS = [
  "create",
  "add",
  "edit",
  "update",
  "delete",
  "remove",
  "send",
  "post",
  "publish",
  "transition",
  "move",
  "set",
  "upload",
  "assign",
  "archive",
  "put",
  "write",
  "reply",
  "schedule",
  "close",
  "merge",
];

/** The id arguments that name what an MCP call is about, in the order tried. */
const MCP_ID_ARGS = [
  "issueIdOrKey",
  "pageId",
  "mergeRequestIid",
  "mr_iid",
  "iid",
  "channel_id",
  "channel",
  "thread_id",
  "threadId",
  "message_id",
  "messageId",
  "fileKey",
  "id",
  "key",
];

const MCP_PRIVATE_WORDS = new Set([
  "auth",
  "cookie",
  "cookies",
  "credential",
  "credentials",
  "password",
  "passwords",
  "secret",
  "secrets",
  "state",
  "storage",
  "token",
  "tokens",
]);

/** `mcp__claude_ai_Atlassian__getJiraIssue` -> server and tool, as people read them. */
export const mcpNames = (tool: string): { server: string; name: string } | undefined => {
  const match = /^mcp__(.+?)__(.+)$/.exec(tool);
  if (!match) return undefined;
  const server = (match[1] ?? "").replace(/^claude_ai_/, "claude.ai ").replace(/_/g, " ");
  return { server, name: match[2] ?? "" };
};

/** Splits `getJiraIssue` or `slack_send_message` into lower-case words. */
const nameWords = (name: string) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[\s_-]+/)
    .map((word) => word.toLowerCase())
    .filter(Boolean);

const mcpKind = (name: string): CallKind => {
  const words = nameWords(name);
  // The first word that is a verb decides: `slack_send_message` has `slack` first.
  for (const word of words) {
    if (MCP_WRITE_WORDS.includes(word)) return "W";
    if (MCP_READ_WORDS.includes(word)) return "R";
  }
  return "?";
};

const mcpSubject = (args: Record<string, unknown>): string => {
  for (const key of MCP_ID_ARGS) {
    const value = args[key];
    if (typeof value === "string" || typeof value === "number") return String(value);
  }
  return "";
};

export const shapeMcpCall = (tool: string, args: Record<string, unknown>): CallShape | undefined => {
  const names = mcpNames(tool);
  if (!names) return undefined;
  const subject = mcpSubject(args);
  return {
    group: names.server,
    via: "MCP",
    method: names.name,
    target: subject ? `${names.name} ${subject}` : names.name,
    endpoint: `${tool} ${mcpEndpointKey(subject, args)}`,
    kind: mcpKind(names.name),
    subject,
  };
};

function mcpEndpointKey(subject: string, args: Record<string, unknown>): string {
  if (subject !== "") {
    return subject;
  }
  return `#${fingerprint(JSON.stringify(args, withSortedKeys))}`;
}

function withSortedKeys(_key: string, value: unknown): unknown {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }
  return Object.fromEntries(Object.entries(value).sort(byKeyName));
}

function byKeyName(a: [string, unknown], b: [string, unknown]): number {
  if (a[0] < b[0]) {
    return -1;
  }
  if (a[0] > b[0]) {
    return 1;
  }
  return 0;
}

export const mcpAnswersPrivately = (name: string): boolean =>
  nameWords(name).some((word) => MCP_PRIVATE_WORDS.has(word));

import type { ToolCallInput } from "claude-code";

export type ToolCall = {
  tool: string;
  args: Readonly<Record<string, unknown>>;
  toolUseId: string;
  agentId: string;
};

const ENVELOPE_KEYS: ReadonlySet<string> = new Set(["tool", "tool_use_id", "agentId", "consent", "requestMeta"]);

export function parseToolCall(e: ToolCallInput): ToolCall {
  return {
    tool: String(e.tool),
    args: Object.fromEntries(Object.entries(e).filter(isToolArgument)),
    toolUseId: e.tool_use_id ?? "",
    agentId: e.agentId ?? "",
  };
}

function isToolArgument(entry: [string, unknown]): boolean {
  return !ENVELOPE_KEYS.has(entry[0]);
}

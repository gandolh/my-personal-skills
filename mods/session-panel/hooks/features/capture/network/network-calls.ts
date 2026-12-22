import type { CallKind } from "../../../../types";
import type { CallShape } from "./call-shape";
import { parseUrl, urlShape } from "./call-shape";
import { shapeBashCalls } from "./cli-calls";
import { shapeMcpCall } from "./mcp-calls";

/** The calls one tool call makes, as the pane shows them; empty for a tool it ignores. */
export const shapeToolCall = (tool: string, args: Record<string, unknown>): CallShape[] => {
  if (tool === "WebFetch") {
    const url = parseUrl(typeof args.url === "string" ? args.url : "");
    return url ? [urlShape("WebFetch", "GET", url)] : [];
  }
  if (tool === "WebSearch") {
    const query = typeof args.query === "string" ? args.query : "";
    return [
      {
        group: "web search",
        via: "WebSearch",
        method: "GET",
        target: query,
        endpoint: `search ${query}`,
        kind: "R",
        subject: "",
      },
    ];
  }
  if (tool === "Bash" || tool === "PowerShell") {
    return typeof args.command === "string" ? shapeBashCalls(args.command) : [];
  }
  const mcp = shapeMcpCall(tool, args);
  return mcp ? [mcp] : [];
};

/**
 * The final kind once the call ran: the engine's `isReadOnly` wins, then the
 * rules. A failed call keeps its kind: it may have changed something.
 */
export const settleKind = (ruled: CallKind, isReadOnly: boolean): CallKind => (isReadOnly ? "R" : ruled);

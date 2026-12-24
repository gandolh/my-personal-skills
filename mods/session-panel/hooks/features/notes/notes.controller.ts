import type { On } from "claude-code";

import { parseToolCall } from "../capture/tool-call";
import { callLines, drawNothing, drawNotesCall } from "./notes-call.view";
import { answerNotesCall } from "./notes.service";

const TOOL = /^mcp__session-panel__notes$/;

export function registerNotes(on: On): void {
  on("tool.offer", { tool: TOOL }, async ($, e, next) => {
    const surfaces = await $.session.surfaces();
    if (e.agentId !== undefined || surfaces.length === 0) {
      return { isOffered: false };
    }
    return next(e);
  });

  on("tool.call", { tool: TOOL }, async ($, e) => answerNotesCall($, parseToolCall(e).args));

  on("ui.render", { component: "ToolUse" }, async ($, e, next) => {
    const { tool, input, isErrored, isExpanded } = e.props;
    if (!TOOL.test(tool) || isErrored || isExpanded === true) {
      return next(e);
    }
    const lines = callLines(input);
    return lines.length === 0 ? next(e) : drawNotesCall($, e, lines);
  });

  on("ui.render", { component: "ToolResult" }, async ($, e, next) => {
    const { tool, isErrored, isExpanded } = e.props;
    if (!TOOL.test(tool) || isErrored || isExpanded === true) {
      return next(e);
    }
    return drawNothing($, e);
  });
}

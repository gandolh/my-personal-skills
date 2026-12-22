import type { On } from "claude-code";

import { parseToolCall } from "../capture/tool-call";
import { drawNothing, drawQuestionsCall } from "./questions-call.view";
import { answerQuestionsCall } from "./questions.service";

const TOOL = /^mcp__session-panel__open_questions$/;

export function registerQuestions(on: On): void {
  on("tool.offer", { tool: TOOL }, async ($, e, next) => {
    const surfaces = await $.session.surfaces();
    if (e.agentId !== undefined || surfaces.length === 0) {
      return { isOffered: false };
    }
    return next(e);
  });

  on("tool.call", { tool: TOOL }, async ($, e) => answerQuestionsCall($, parseToolCall(e).args.questions));

  on("ui.render", { component: "ToolUse" }, async ($, e, next) => {
    if (!TOOL.test(e.props.tool) || e.props.isExpanded === true) {
      return next(e);
    }
    return drawQuestionsCall($, e);
  });

  on("ui.render", { component: "ToolResult" }, async ($, e, next) => {
    const { tool, isErrored, isExpanded } = e.props;
    if (!TOOL.test(tool) || isErrored || isExpanded === true) {
      return next(e);
    }
    return drawNothing($, e);
  });
}

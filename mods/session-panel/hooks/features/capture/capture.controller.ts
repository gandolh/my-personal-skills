import type { On, ToolCallResult } from "claude-code";

import { failRecording, finishRecording, startRecording } from "./capture.service";
import { parseToolCall } from "./tool-call";

const RECORDED_TOOLS = [
  "Read",
  "Write",
  "Edit",
  "NotebookEdit",
  "Bash",
  "WebFetch",
  "WebSearch",
  "Agent",
  "Skill",
  /^mcp__(?!session-panel__)/,
  /^(Grep|Glob|MultiEdit|PowerShell|Task)$/,
] as const;

export function registerCapture(on: On): void {
  on("tool.call", { tool: RECORDED_TOOLS }, async ($, e, next) => {
    const recording = await startRecording($, parseToolCall(e));
    if (recording === null) {
      return next(e);
    }
    let ran: ToolCallResult;
    try {
      ran = await next(e);
    } catch (error) {
      await failRecording($, recording, error);
      throw error;
    }
    await finishRecording($, recording, ran);
    return ran;
  }).catch(($, e, next) => next(e));
}

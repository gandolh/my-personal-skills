import type { On } from "claude-code";

import { recordSpawn, recordStop } from "./agents.service";

export function registerAgents(on: On): void {
  on("agent.spawn", async ($, e, next) => {
    const requestedAt = await $.clock.now();
    const result = await next(e);
    await recordSpawn($, { input: e, result, requestedAt });
    return result;
  });

  on("agent.report", async ($, e, next) => {
    await recordStop($, {
      agentId: e.agentId,
      type: e.subagentType,
      text: e.text,
      outcome: e.status,
      endsNow: false,
    });
    return next(e);
  });

  on("classic.SubagentStop", async ($, e, next) => {
    const result = await next(e);
    if (result.block !== undefined) {
      return result;
    }
    await recordStop($, {
      agentId: e.agent_id,
      type: e.agent_type,
      text: e.last_assistant_message ?? "",
      outcome: "completed",
      endsNow: true,
    });
    return result;
  });
}

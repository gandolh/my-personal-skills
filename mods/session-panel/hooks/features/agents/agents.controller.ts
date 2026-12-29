import type { On } from "claude-code";

import { isPaneShown } from "../../pane/pane.service";
import { settings } from "../../settings";
import { isClaudeCodesOwn, recordSpawn, recordStop } from "./agents.service";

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
    if (result.block !== undefined || (await isClaudeCodesOwn($, e.agent_id, e.agent_type))) {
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

  // Claude Code's own list under the prompt says what the pane says, so it goes while the pane is there.
  on("ui.render", { component: "AgentRow", surface: "terminal" }, async ($, e, next) => {
    const isHidden = e.props.isHidden || (settings().hasOneAgentList && (await isPaneShown($)));
    return next({ ...e, props: { ...e.props, isHidden } });
  });
}

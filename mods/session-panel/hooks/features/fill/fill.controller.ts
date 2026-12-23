import type { On } from "claude-code";

import { readTokens, recordTokens } from "./fill.service";

export function registerFill(on: On): void {
  on("session.measure", { changed: "context" }, async ($, e, next) => {
    await recordTokens($, e.context.tokens).catch(ignoreFailure);
    return next(e);
  });

  // The engine measures a turn when it ends, and one turn can take hours.
  on("tool.call", async ($, e, next) => {
    if (e.agentId === undefined) {
      await readTokens($).catch(ignoreFailure);
    }
    return next(e);
  }).catch(($, e, next) => next(e));
}

function ignoreFailure(): void {}

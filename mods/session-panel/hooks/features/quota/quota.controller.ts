import type { On } from "claude-code";

import { recordQuota } from "./quota.service";

export function registerQuota(on: On): void {
  on("session.measure", { changed: "rateLimits" }, async ($, e, next) => {
    await recordQuota($, e.rateLimits).catch(ignoreFailure);
    return next(e);
  });
}

function ignoreFailure(): void {}

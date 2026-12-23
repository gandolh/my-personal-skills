import type { EngineInterface } from "claude-code";

import type { ContextFill, ContextLimits } from "../../../types";
import { areLimitsOld, limitsOf, withReading } from "./fill-share";
import { changeFill, clearFill, readFill } from "./fill.repository";

/** How full the main conversation is, once an answer and the engine's limits have told. */
export type Fill = {
  tokens: number;
  /** The tokens at which it is compacted. */
  limit: number;
  /** What stood in it before the first message. */
  fixed: number;
  /** When it was last compacted; 0 for never. */
  compactedAt: number;
};

let isAskingLimits = false;

/** Takes the tokens in use, as the last answer reported them. */
export async function recordTokens($: EngineInterface, tokens: number | undefined): Promise<void> {
  if (tokens === undefined) {
    return;
  }
  const fill = await recordReading($, tokens);
  if (!isAskingLimits && areLimitsOld(fill, await $.clock.now())) {
    isAskingLimits = true;
    await recordLimits($).finally(() => {
      isAskingLimits = false;
    });
  }
}

/** Reads them in the middle of a turn. */
export async function readTokens($: EngineInterface): Promise<void> {
  await recordTokens($, (await $.session.usage()).context.tokens);
}

export function forgetFill($: EngineInterface): Promise<void> {
  return clearFill($);
}

export async function loadFill($: EngineInterface): Promise<Fill | null> {
  const { tokens, compactedAt, limits } = await readFill($);
  if (tokens === 0 || limits === null) {
    return null;
  }
  return { tokens, limit: limits.compactsAt, fixed: limits.fixed, compactedAt };
}

export async function loadLimits($: EngineInterface): Promise<ContextLimits | null> {
  return (await readFill($)).limits;
}

/** Whether the next message has to write the whole conversation into the cache again. */
export async function isCacheCold($: EngineInterface): Promise<boolean> {
  const usage = await $.session.usage().catch(() => undefined);
  return usage?.promptCache?.isWarm === false;
}

async function recordReading($: EngineInterface, tokens: number): Promise<ContextFill> {
  const at = await $.clock.now();
  const known = await readFill($);
  if (withReading(known, tokens, at) === known) {
    return known;
  }
  return changeFill($, (fill) => withReading(fill, tokens, at));
}

/** Slow, 290 ms on a long conversation: `recordTokens` decides when. */
async function recordLimits($: EngineInterface): Promise<void> {
  const { breakdown } = (await $.session.usage({ breakdown: "summary" })).context;
  if (breakdown === undefined) {
    return;
  }
  const limits = limitsOf(breakdown, await $.clock.now());
  await changeFill($, (fill) => ({ ...fill, limits }));
}

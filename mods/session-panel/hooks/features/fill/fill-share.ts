import type { SessionContextBreakdown } from "claude-code";

import type { ContextFill, ContextLimits, UseRecord } from "../../../types";

/** A result with its size in tokens, an estimate. */
export type SizedResult = {
  use: UseRecord;
  tokens: number;
};

export type ContextParts = {
  /** What stood in it before the first message. */
  fixed: number;
  results: number;
  /** The rest: messages, thinking, tool calls, attachments. */
  talk: number;
};

/** Measured over 1,065 results of agents on this library's own work. */
const CHARS_PER_TOKEN = 2.4;

/** Every fall past this in two weeks of sessions was a compaction, the smallest of 24%. */
const COMPACTED_SHARE = 0.9;

/** An answer that asked another model can report two passes as one sum. */
const DOUBLED_SHARE = 1.8;

const LIMITS_LAST_MS = 600_000;

const PERCENT = 100;

const THOUSAND = 1000;

const MILLION = 1_000_000;

/** The fill after one more reading. The same object when the reading says nothing new. */
export function withReading(fill: ContextFill, tokens: number, at: number): ContextFill {
  if (tokens === fill.doubted || (tokens === fill.tokens && fill.doubted === 0)) {
    return fill;
  }
  const isFarOver = fill.tokens > 0 && tokens > fill.tokens * DOUBLED_SHARE;
  if (isFarOver && fill.doubted === 0) {
    return { ...fill, doubted: tokens };
  }
  const isCompacted = tokens < fill.tokens * COMPACTED_SHARE;
  return { ...fill, tokens, doubted: 0, compactedAt: isCompacted ? at : fill.compactedAt };
}

/** Whether the slow breakdown has to be asked for again. */
export function areLimitsOld({ limits, compactedAt }: ContextFill, now: number): boolean {
  return limits === null || limits.readAt < compactedAt || now - limits.readAt > LIMITS_LAST_MS;
}

export function limitsOf(breakdown: SessionContextBreakdown, readAt: number): ContextLimits {
  const window = breakdown.rawMaxTokens;
  const fixed = breakdown.categories.filter((row) => row.kind === "used" && row.id !== "messages");
  return {
    compactsAt: breakdown.autoCompactThreshold ?? window,
    window,
    fixed: fixed.reduce((sum, row) => sum + row.tokens, 0),
    readAt,
  };
}

/** An agent's count as task 108's rule takes it: one that jumps far waits until the next is as high. */
export function heldReading(samples: readonly number[]): number {
  const readings = samples.filter((tokens, index) => tokens !== samples[index - 1]);
  const last = readings.at(-1) ?? 0;
  const before = readings.at(-2) ?? 0;
  return before > 0 && last > before * DOUBLED_SHARE ? before : last;
}

/**
 * Where an agent is compacted: as far under its own window as the session is under its.
 * The list does not say whether an agent has an `autoCompactWindow` of its own.
 */
export function agentLimit(window: number | undefined, limits: ContextLimits | null): number | null {
  if (window === undefined || limits === null) {
    return null;
  }
  return Math.min(window, limits.window) - (limits.window - limits.compactsAt);
}

/** 100 is the moment it is compacted. */
export function sharePercent(tokens: number, limit: number): number {
  return Math.round((tokens / limit) * PERCENT);
}

/** The main conversation's results that came back since a time, the largest first. */
export function resultsSince(uses: readonly UseRecord[], since: number): SizedResult[] {
  return uses
    .filter((use) => use.agent === "" && use.endedAt >= since)
    .map((use) => ({ use, tokens: Math.round((use.size ?? 0) / CHARS_PER_TOKEN) }))
    .filter((result) => result.tokens > 0)
    .sort((a, b) => b.tokens - a.tokens);
}

export function contextParts(tokens: number, before: number, sized: readonly SizedResult[]): ContextParts {
  const fixed = Math.min(before, tokens);
  const results = Math.min(
    sized.reduce((sum, result) => sum + result.tokens, 0),
    tokens - fixed,
  );
  return { fixed, results, talk: tokens - fixed - results };
}

/** `228k`: these are estimates, so nothing finer. */
export function kiloText(tokens: number): string {
  const thousands = Math.round(tokens / THOUSAND);
  if (thousands >= THOUSAND) {
    return `${(tokens / MILLION).toFixed(1).replace(".0", "")}M`;
  }
  if (thousands === 0 && tokens > 0) {
    return "<1k";
  }
  return `${thousands}k`;
}

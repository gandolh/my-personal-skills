import type { EngineInterface, SessionRateLimit } from "claude-code";

import type { QuotaWindow } from "../../../types";
import { readQuota, saveQuota } from "./quota.repository";

const KIND_ORDER: readonly string[] = ["five_hour", "seven_day"];

/** Keeps what an answer just said of the limits. */
export async function recordQuota($: EngineInterface, limits: readonly SessionRateLimit[]): Promise<void> {
  const readAt = await $.clock.now();
  const kept = await readQuota($);
  const measured = windowsOf(limits).map((window) => ({ ...window, readAt }));
  const newest = newestWindows(kept, measured);
  if (JSON.stringify(newest) !== JSON.stringify(kept)) {
    await saveQuota($, newest);
  }
}

/** The kept readings. The session's own has no time, so it only stands in where none is kept or the kept window ended. */
export async function loadQuota($: EngineInterface, now: number): Promise<readonly QuotaWindow[]> {
  const kept = await readQuota($).catch(noWindows);
  const limits = await $.session
    .usage()
    .then((usage) => usage.rateLimits)
    .catch(noLimits);
  const current = kept.filter((window) => window.resetsAt > now);
  return lastOfEachKind([...kept, ...windowsOf(limits), ...current]);
}

function newestWindows(kept: readonly QuotaWindow[], measured: readonly QuotaWindow[]): readonly QuotaWindow[] {
  return lastOfEachKind([...kept, ...measured].sort((a, b) => takenAt(a) - takenAt(b)));
}

function takenAt(window: QuotaWindow): number {
  return window.readAt ?? 0;
}

function lastOfEachKind(windows: readonly QuotaWindow[]): readonly QuotaWindow[] {
  const byKind = new Map(windows.map((window) => [window.kind, window]));
  return [...byKind.values()].sort((a, b) => rank(a) - rank(b));
}

function windowsOf(limits: readonly SessionRateLimit[]): QuotaWindow[] {
  return limits.flatMap((limit) => {
    const resetsAt = Date.parse(limit.resetsAt ?? "");
    if (Number.isNaN(resetsAt)) {
      return [];
    }
    return [{ kind: limit.kind, percentUsed: limit.percentUsed, resetsAt }];
  });
}

function rank(window: QuotaWindow): number {
  const at = KIND_ORDER.indexOf(window.kind);
  if (at === -1) {
    return KIND_ORDER.length;
  }
  return at;
}

function noWindows(): readonly QuotaWindow[] {
  return [];
}

function noLimits(): SessionRateLimit[] {
  return [];
}

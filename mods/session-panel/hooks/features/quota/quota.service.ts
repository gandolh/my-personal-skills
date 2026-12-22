import type { EngineInterface, SessionRateLimit } from "claude-code";

import type { QuotaWindow } from "../../../types";
import { readQuota, saveQuota } from "./quota.repository";

const SAME_WINDOW_MS = 60_000;

const KIND_ORDER: readonly string[] = ["five_hour", "seven_day"];

export async function recordQuota($: EngineInterface, limits: readonly SessionRateLimit[]): Promise<void> {
  const kept = await readQuota($);
  const newest = newestWindows(kept, windowsOf(limits));
  if (JSON.stringify(newest) !== JSON.stringify(kept)) {
    await saveQuota($, newest);
  }
}

export async function loadQuota($: EngineInterface): Promise<readonly QuotaWindow[]> {
  const kept = await readQuota($).catch(noWindows);
  const limits = await $.session
    .usage()
    .then((usage) => usage.rateLimits)
    .catch(noLimits);
  return newestWindows(kept, windowsOf(limits));
}

export function newestWindows(kept: readonly QuotaWindow[], read: readonly QuotaWindow[]): readonly QuotaWindow[] {
  const byKind = new Map(kept.map((window) => [window.kind, window]));
  for (const window of read) {
    const known = byKind.get(window.kind);
    if (known === undefined || isNewer(window, known)) {
      byKind.set(window.kind, window);
    }
  }
  return [...byKind.values()].sort((a, b) => rank(a) - rank(b));
}

function isNewer(window: QuotaWindow, known: QuotaWindow): boolean {
  const moved = window.resetsAt - known.resetsAt;
  if (Math.abs(moved) <= SAME_WINDOW_MS) {
    return window.percentUsed > known.percentUsed;
  }
  return moved > 0;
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

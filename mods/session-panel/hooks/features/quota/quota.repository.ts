import type { EngineInterface } from "claude-code";

import type { QuotaWindow } from "../../../types";

const STORE_KEY = "quota";

export async function readQuota($: EngineInterface): Promise<readonly QuotaWindow[]> {
  const kept = await $.store.get(STORE_KEY);
  if (!Array.isArray(kept)) {
    return [];
  }
  return kept.filter(isQuotaWindow);
}

export async function saveQuota($: EngineInterface, windows: readonly QuotaWindow[]): Promise<void> {
  await $.store.set(STORE_KEY, [...windows]);
}

function isQuotaWindow(value: unknown): value is QuotaWindow {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  return (
    "kind" in value &&
    typeof value.kind === "string" &&
    "percentUsed" in value &&
    typeof value.percentUsed === "number" &&
    "resetsAt" in value &&
    typeof value.resetsAt === "number"
  );
}

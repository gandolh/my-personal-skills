import type { EngineInterface, RenderElement } from "claude-code";

import type { QuotaWindow } from "../../../types";
import { timeLeft } from "../../common/format";
import type { PaneView } from "../../pane/pane.service";
import type { Kit } from "../../ui/components";
import { MeterRow, Note, Rows } from "../../ui/components";
import { loadQuota } from "./quota.service";

const LABELS: Readonly<Record<string, string>> = {
  five_hour: "5h",
  seven_day: "Week",
  spend_limit: "Spend",
};

export async function drawQuota($: EngineInterface, { kit, now }: PaneView): Promise<RenderElement> {
  const windows = await loadQuota($, now);
  if (windows.length === 0) {
    return Note(kit, "No quota reading yet.");
  }
  return Rows(
    kit,
    windows.map((window) => quotaRow(kit, window, now)),
  );
}

function quotaRow(kit: Kit, window: QuotaWindow, now: number): RenderElement {
  return MeterRow(kit, {
    label: LABELS[window.kind] ?? window.kind,
    percent: percentNow(window, now),
    rest: resetText(window, now),
  });
}

function percentNow(window: QuotaWindow, now: number): number {
  if (window.resetsAt <= now) {
    return 0;
  }
  return Math.round(window.percentUsed);
}

function resetText(window: QuotaWindow, now: number): string {
  if (window.resetsAt <= now) {
    return "";
  }
  return timeLeft(window.resetsAt - now);
}

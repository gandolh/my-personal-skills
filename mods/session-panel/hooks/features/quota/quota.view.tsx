import type { EngineInterface, RenderElement } from "claude-code";

import type { QuotaWindow } from "../../../types";
import { timeLeft } from "../../common/format";
import type { PaneView } from "../../pane/pane.service";
import type { Kit, Tone } from "../../ui/components";
import { Note, oneRowCut, Rows } from "../../ui/components";
import { loadQuota } from "./quota.service";

const LABEL_WIDTH = 5;

const PERCENT_WIDTH = 4;

const RESET_WIDTH = 7;

const BAR_COLUMNS = 26;

const HIGH_PERCENT = 75;

const CRITICAL_PERCENT = 90;

const THIN_BAR = 0.3;

const LABELS: Readonly<Record<string, string>> = {
  five_hour: "5h",
  seven_day: "Week",
  spend_limit: "Spend",
};

export async function drawQuota($: EngineInterface, { kit, now }: PaneView): Promise<RenderElement> {
  const windows = await loadQuota($);
  if (windows.length === 0) {
    return Note(kit, "No quota reading yet.");
  }
  return Rows(
    kit,
    windows.map((window) => quotaRow(kit, window, now)),
  );
}

function quotaRow(kit: Kit, window: QuotaWindow, now: number): RenderElement {
  const { Box, Text } = kit.els;
  const percent = percentNow(window, now);
  return (
    <Box flexDirection="row" flexWrap="nowrap" gap="sm" alignItems="center">
      <Box width={LABEL_WIDTH} flexShrink={0}>
        <Text wrap={oneRowCut(kit, "truncate-end")}>{LABELS[window.kind] ?? window.kind}</Text>
      </Box>
      {quotaBar(kit, percent)}
      <Box width={PERCENT_WIDTH} flexShrink={0} justifyContent="flex-end">
        <Text tabular color={percentTone(percent)}>
          {`${percent}%`}
        </Text>
      </Box>
      <Box width={RESET_WIDTH} flexShrink={0} justifyContent="flex-end">
        <Text dimColor tabular>
          {resetText(window, now)}
        </Text>
      </Box>
    </Box>
  );
}

function quotaBar(kit: Kit, percent: number): RenderElement {
  const { Box } = kit.els;
  if (kit.columns < BAR_COLUMNS) {
    return <Box flexGrow={1} />;
  }
  const height = barHeight(kit);
  return (
    <Box
      flexDirection="row"
      flexWrap="nowrap"
      flexGrow={1}
      flexShrink={1}
      height={height}
      backgroundColor={trackTone(kit)}
    >
      <Box width={`${Math.min(100, percent)}%`} height={height} backgroundColor={fillTone(percent)} />
    </Box>
  );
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

function percentTone(percent: number): Tone {
  if (percent >= CRITICAL_PERCENT) {
    return "error";
  }
  if (percent >= HIGH_PERCENT) {
    return "warning";
  }
  return undefined;
}

function fillTone(percent: number): Tone {
  return percentTone(percent) ?? "suggestion";
}

function trackTone(kit: Kit): Tone {
  if (kit.isTerminal) {
    return "userMessageBackground";
  }
  return "promptBorder";
}

function barHeight(kit: Kit): number {
  if (kit.isTerminal) {
    return 1;
  }
  return THIN_BAR;
}

import type { EngineInterface, RenderElement } from "claude-code";

import type { PaneView } from "../../pane/pane.service";
import { MeterRow } from "../../ui/components";
import { kiloText, sharePercent } from "./fill-share";
import { openMainPage } from "./fill.actions";
import { isCacheCold, loadFill } from "./fill.service";

/** One row, or none before the first answer. */
export async function drawFill($: EngineInterface, { kit }: PaneView): Promise<RenderElement[]> {
  const fill = await loadFill($);
  if (fill === null) {
    return [];
  }
  const isCold = await isCacheCold($);
  return [
    MeterRow(kit, {
      label: "Context",
      percent: sharePercent(fill.tokens, fill.limit),
      rest: isCold ? "cold" : kiloText(Math.max(0, fill.limit - fill.tokens)),
      isMuted: isCold,
      press: kit.isTerminal ? { key: "fill:open", onPress: openMainPage($) } : undefined,
    }),
  ];
}

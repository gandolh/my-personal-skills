import type { ElementTable, RenderElement } from "claude-code";

import type { TabPlace } from "./tab-places";

/** A label with its spaces: the chosen one bold on a filled ground, the others dim, a count in its own colour or dim. */
export function drawLabel({ Text }: Pick<ElementTable, "Text">, place: TabPlace, isChosen: boolean): RenderElement[] {
  const ground = isChosen ? "subtle" : undefined;
  const ink = { color: isChosen ? "text" : undefined, backgroundColor: ground, bold: isChosen, dimColor: !isChosen };
  const count = place.isBadgeDim ? { dimColor: true } : { bold: true, color: "warning" };
  return [
    <Text {...ink}>{place.label}</Text>,
    <Text {...count} backgroundColor={ground}>
      {place.badge}
    </Text>,
    <Text {...ink}>{place.end}</Text>,
    <Text>{place.gap}</Text>,
  ].filter((_part, index) => [place.label, place.badge, place.end, place.gap][index] !== "");
}

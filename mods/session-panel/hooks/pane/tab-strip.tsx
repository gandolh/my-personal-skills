import type { ClientSurface, RenderElement } from "claude-code";

import { drawLabel } from "./tab-label";
import type { Tab } from "./tab-places";
import { placeTabs, tabAt } from "./tab-places";

type StripProps = { tabs: readonly Tab[]; chosen: string; columns: number; rows: number };

/**
 * The row of tabs, as a program of its own in the drawing thread. It hears the button go down, so a hand that
 * moves while it presses, or a quick second press, counts too: as a Button either one is a text selection.
 */
export default function TabStrip(props: StripProps, surface: ClientSurface): RenderElement {
  const { tabs, chosen, columns, rows } = props;
  const places = placeTabs(tabs, columns);
  surface.onPointer((event) => {
    const tab = event.type === "down" && event.button === "left" ? tabAt(places, event.x) : "";
    if (tab !== "") {
      surface.post({ tab });
    }
  });
  const { Box } = surface.elements;
  return (
    <Box flexDirection="row" flexWrap="nowrap" width={columns} height={rows}>
      {places.map((place) => (
        <Box flexDirection="row" flexWrap="nowrap" width={place.width} height={1} flexShrink={0}>
          {drawLabel(surface.elements, place, place.name === chosen)}
        </Box>
      ))}
    </Box>
  );
}

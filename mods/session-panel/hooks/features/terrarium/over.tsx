import type { ClientSurface, RenderElement } from "claude-code";

type OverProps = { columns: number; rows: number };

type OverState = { isStill: boolean };

export default function Over(props: OverProps, surface: ClientSurface<OverState>): RenderElement {
  if (surface.state === undefined) {
    let presses = 0;
    let last = "";
    surface.onPointer((event) => {
      presses += event.type === "down" ? 1 : 0;
      const isGone = event.type === "leave";
      const place = isGone ? "" : `${event.x} ${event.y} ${presses}`;
      if (place === last) {
        return;
      }
      last = place;
      const across = (event.x + 0.5) / surface.columns;
      const down = (event.y + 0.5) / surface.rows;
      surface.post({ point: isGone ? null : { across, down, presses } });
    });
  }
  if (surface.state?.isStill !== surface.isMotionReduced) {
    surface.setState({ isStill: surface.isMotionReduced });
    surface.post({ still: surface.isMotionReduced });
  }
  const { Box } = surface.elements;
  return <Box width={props.columns} height={props.rows} />;
}

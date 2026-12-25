import type { RenderElement } from "claude-code";

import type { Kit } from "./components";

/** The space after a number. */
const NUMBER_GAP = 1;

/** The digits of the widest number on a list. Take the whole list and not a page of it, or the texts jump at a turn. */
export function numberDigits(items: readonly { number: number }[]): number {
  return Math.max(0, ...items.map((item) => String(item.number).length));
}

/** The columns in front of a numbered text: its number and the space after it. */
export function numberColumns(digits: number): number {
  return digits + NUMBER_GAP;
}

/** A number at the right of its column, dim, so that the texts of a list start in one column. */
export function RowNumber(kit: Kit, number: number, digits: number): RenderElement {
  const { Box, Text } = kit.els;
  const figure = <Text dimColor>{String(number)}</Text>;
  if (digits < 2) {
    return <Box flexShrink={0}>{figure}</Box>;
  }
  return (
    <Box width={digits} flexShrink={0} justifyContent="flex-end">
      {figure}
    </Box>
  );
}

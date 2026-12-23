import type { EngineInterface, RenderElement } from "claude-code";

import { cutEnd } from "../../common/format";
import type { Kit } from "../../ui/components";
import { BAR_WIDTH } from "../../ui/components";
import { openFromScene } from "./terrarium.actions";
import type { Card } from "./world/actors";

/** The name and the rows that a character of the front takes. */
const CARD_ROWS = 5;

const INK = "#F2EFE6";

const PAPER = "#1C2624";

/** A blank at each end, and `↗` with the one before it. */
const AROUND_NAME = 4;

/** A button over a character: its name, and under it empty cells that show the scene behind them and take the press. */
export function drawCard(
  $: EngineInterface,
  kit: Kit,
  card: Card | null,
  columns: number,
  requestId: string,
): RenderElement | null {
  if (card === null) {
    return null;
  }
  const { Box, Button, Text } = kit.els;
  const room = columns - BAR_WIDTH;
  const label = ` ${cutEnd(card.name, room - AROUND_NAME)} ↗ `;
  const width = label.length;
  return (
    <Box
      position="absolute"
      top={Math.max(0, card.top)}
      left={Math.max(0, Math.min(card.left - BAR_WIDTH, room - width))}
    >
      <Button key={`over:${card.id}`} plain onPress={openFromScene($, card.id, requestId)}>
        <Box flexDirection="column" width={width} height={CARD_ROWS}>
          <Text color={INK} backgroundColor={PAPER}>
            {label}
          </Text>
        </Box>
      </Button>
    </Box>
  );
}

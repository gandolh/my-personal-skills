import type { On } from "claude-code";

import { pastedImages } from "./pasted-images";
import { showPreview } from "./preview.service";

const PASTED_IMAGE = /\[Image #(\d+)\]/g;

/** The matcher keeps every message without a pasted picture off this mod. */
export function registerPreview(on: On): void {
  on(
    "ui.render",
    {
      component: "UserMessage",
      surface: "terminal",
      props: { text: /\[Image #\d+\]/ },
    },
    async ($, e, next) => {
      const row = await next(e);
      const pasted = await pastedImages($).catch(() => new Map());
      const numbers = [...e.props.text.matchAll(PASTED_IMAGE)]
        .map((match) => Number(match[1]))
        .filter((number) => pasted.has(number));
      if (numbers.length === 0) {
        return row;
      }
      const { Box, Button, Text } = $.ui.resolve(e);
      return (
        <Box flexDirection="column">
          {row}
          <Box flexDirection="row" flexWrap="wrap" columnGap={2}>
            <Text dimColor>{"  ⎿  Show in the panel:"}</Text>
            {[...new Set(numbers)].map((number) => (
              <Button key={`image:${number}`} plain onPress={() => showPreview($, pasted.get(number) ?? "")}>
                {`Image ${number}`}
              </Button>
            ))}
          </Box>
        </Box>
      );
    },
  );
}

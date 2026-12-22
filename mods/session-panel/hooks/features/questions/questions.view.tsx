import type { EngineInterface, RenderElement } from "claude-code";

import type { OpenQuestion } from "../../../types";
import type { PaneView } from "../../pane/pane.service";
import type { Kit } from "../../ui/components";
import { Note } from "../../ui/components";
import { replyTo } from "./questions.actions";
import { readQuestions } from "./questions.repository";

export async function drawQuestions($: EngineInterface, { kit }: PaneView): Promise<RenderElement[]> {
  const { items } = await readQuestions($);
  if (items.length === 0) {
    return [Note(kit, "Nothing waits for you.")];
  }
  return items.map((item) => questionCard($, kit, item));
}

function questionCard($: EngineInterface, kit: Kit, item: OpenQuestion): RenderElement {
  const { Box, Button } = kit.els;
  const key = `question:${item.number}`;
  if (kit.isTerminal) {
    return (
      <Button key={key} plain onPress={replyTo($, item)}>
        {questionText(kit, item)}
      </Button>
    );
  }
  return (
    <Box flexDirection="column" gap="xs">
      {questionText(kit, item)}
      <Box flexDirection="row">
        <Button key={key} dimColor onPress={replyTo($, item)}>
          Reply
        </Button>
      </Box>
    </Box>
  );
}

function questionText(kit: Kit, item: OpenQuestion): RenderElement {
  const { Box, Text } = kit.els;
  return (
    <Box flexDirection="row" flexWrap="nowrap" alignItems="flex-start" gap="sm">
      <Box flexShrink={0}>
        <Text dimColor>{String(item.number)}</Text>
      </Box>
      <Box flexDirection="column" flexGrow={1} flexShrink={1}>
        <Text wrap="wrap">{item.question}</Text>
        {suggestionText(kit, item.suggestion)}
      </Box>
    </Box>
  );
}

function suggestionText(kit: Kit, suggestion: string): RenderElement | null {
  if (suggestion === "") {
    return null;
  }
  const { Text } = kit.els;
  return (
    <Text dimColor wrap="wrap">
      {suggestion}
    </Text>
  );
}

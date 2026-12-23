import type { EngineInterface, RenderElement } from "claude-code";

import type { OpenQuestion } from "../../../types";
import { cutToRows } from "../../common/format";
import { turnPage } from "../../pane/pane.actions";
import type { PaneView } from "../../pane/pane.service";
import type { Kit } from "../../ui/components";
import { BAR_WIDTH, Note, Rows } from "../../ui/components";
import type { ListGroup } from "../../ui/pages";
import { OLDEST_FIRST, PagedList } from "../../ui/pages";
import { replyTo } from "./questions.actions";
import { readQuestions } from "./questions.repository";

/** The space after the number. */
const NUMBER_GAP = 1;

export async function drawQuestions($: EngineInterface, view: PaneView): Promise<RenderElement[]> {
  const { kit } = view;
  const { items } = await readQuestions($);
  if (items.length === 0) {
    return [Note(kit, "Nothing waits for you.")];
  }
  return PagedList(kit, {
    groups: items.map((item) => questionGroup($, kit, item)),
    room: view.room,
    page: view.page,
    words: OLDEST_FIRST,
    onTurn: turnPage($, view.tab),
  });
}

function questionGroup($: EngineInterface, kit: Kit, item: OpenQuestion): ListGroup {
  const texts = kit.isTerminal ? inRows(kit, item) : item;
  const rows = [texts.question, texts.suggestion]
    .filter((text) => text !== "")
    .join("\n")
    .split("\n").length;
  return {
    headingRows: 0,
    blocks: [{ element: questionCard($, kit, texts), rows }],
    draw: (blocks) => Rows(kit, blocks),
  };
}

/** Broken into rows here, so the rows of a page can be counted. */
function inRows(kit: Kit, item: OpenQuestion): OpenQuestion {
  const width = kit.columns - BAR_WIDTH - String(item.number).length - NUMBER_GAP;
  return {
    ...item,
    question: cutToRows(item.question, width, Infinity).text,
    suggestion: cutToRows(item.suggestion, width, Infinity).text,
  };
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

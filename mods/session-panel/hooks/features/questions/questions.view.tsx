import type { EngineInterface, RenderElement } from "claude-code";

import type { OpenQuestion } from "../../../types";
import { cutToRows } from "../../common/format";
import { turnPage } from "../../pane/pane.actions";
import type { PaneView } from "../../pane/pane.service";
import type { Kit } from "../../ui/components";
import { BAR_WIDTH, Note, Rows } from "../../ui/components";
import { RowNumber, numberColumns, numberDigits } from "../../ui/numbers";
import type { ListGroup } from "../../ui/pages";
import { OLDEST_FIRST, PagedList } from "../../ui/pages";
import { replyTo } from "./questions.actions";
import { readQuestions } from "./questions.repository";

export async function drawQuestions($: EngineInterface, view: PaneView): Promise<RenderElement[]> {
  const { kit } = view;
  const { items } = await readQuestions($);
  if (items.length === 0) {
    return [Note(kit, "Nothing waits for you.")];
  }
  const digits = numberDigits(items);
  return PagedList(kit, {
    groups: items.map((item) => questionGroup($, kit, item, digits)),
    room: view.room,
    page: view.page,
    words: OLDEST_FIRST,
    onTurn: turnPage($, view.tab),
  });
}

function questionGroup($: EngineInterface, kit: Kit, item: OpenQuestion, digits: number): ListGroup {
  const texts = kit.isTerminal ? inRows(kit, item, digits) : item;
  const rows = [texts.question, texts.suggestion]
    .filter((text) => text !== "")
    .join("\n")
    .split("\n").length;
  return {
    headingRows: 0,
    blocks: [{ element: questionCard($, kit, texts, digits), rows }],
    draw: (blocks) => Rows(kit, blocks),
  };
}

/** Broken into rows here, so the rows of a page can be counted. */
function inRows(kit: Kit, item: OpenQuestion, digits: number): OpenQuestion {
  const width = kit.columns - BAR_WIDTH - numberColumns(digits);
  return {
    ...item,
    question: cutToRows(item.question, width, Infinity).text,
    suggestion: cutToRows(item.suggestion, width, Infinity).text,
  };
}

function questionCard($: EngineInterface, kit: Kit, item: OpenQuestion, digits: number): RenderElement {
  const { Box, Button } = kit.els;
  const key = `question:${item.number}`;
  if (kit.isTerminal) {
    return (
      <Button key={key} plain onPress={replyTo($, item)}>
        {questionText(kit, item, digits)}
      </Button>
    );
  }
  return (
    <Box flexDirection="column" gap="xs">
      {questionText(kit, item, digits)}
      <Box flexDirection="row">
        <Button key={key} dimColor onPress={replyTo($, item)}>
          Reply
        </Button>
      </Box>
    </Box>
  );
}

function questionText(kit: Kit, item: OpenQuestion, digits: number): RenderElement {
  const { Box, Text } = kit.els;
  return (
    <Box flexDirection="row" flexWrap="nowrap" alignItems="flex-start" gap="sm">
      {RowNumber(kit, item.number, digits)}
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

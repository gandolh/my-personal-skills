import type { EngineInterface, RenderElement } from "claude-code";

import type { KeptNote } from "../../../types";
import { cutToRows } from "../../common/format";
import { turnPage } from "../../pane/pane.actions";
import type { PaneView } from "../../pane/pane.service";
import type { Kit } from "../../ui/components";
import { BAR_WIDTH, Note, Rows } from "../../ui/components";
import { RowNumber, numberColumns, numberDigits } from "../../ui/numbers";
import type { Block } from "../../ui/pages";
import { NEWEST_FIRST, PagedList } from "../../ui/pages";
import { sentenceOf, wordsOf } from "./note-words";
import { replyTo, takeNoteOff } from "./notes.actions";
import { readNotes } from "./notes.repository";
import { newestFirst } from "./notes.service";

/** Takes a note off. The space before it belongs to its button, so that two columns press it. */
const OFF_MARK = " ✕";

export async function drawNotes($: EngineInterface, view: PaneView): Promise<RenderElement[]> {
  const { kit } = view;
  const { items } = await readNotes($);
  if (items.length === 0) {
    return [Note(kit, "No notes.")];
  }
  const digits = numberDigits(items);
  return PagedList(kit, {
    // One group, because no blank row stands between two notes.
    groups: [
      {
        headingRows: 0,
        blocks: newestFirst(items).map((item) => noteBlock($, kit, item, digits)),
        draw: (blocks) => Rows(kit, blocks),
      },
    ],
    room: view.room,
    page: view.page,
    words: NEWEST_FIRST,
    onTurn: turnPage($, view.tab),
  });
}

function noteBlock($: EngineInterface, kit: Kit, item: KeptNote, digits: number): Block {
  if (!kit.isTerminal) {
    return { element: noteCard($, kit, item, digits), rows: 0 };
  }
  // Broken into rows here, so the rows of a page can be counted.
  const width = kit.columns - BAR_WIDTH - numberColumns(digits) - OFF_MARK.length;
  const text = cutToRows(sentenceOf(item), width, Infinity).text;
  return { element: noteRow($, kit, item, noteText(kit, item, text, digits)), rows: text.split("\n").length };
}

function noteRow($: EngineInterface, kit: Kit, item: KeptNote, text: RenderElement): RenderElement {
  const { Box, Button, Text } = kit.els;
  return (
    <Box flexDirection="row" flexWrap="nowrap" alignItems="flex-start">
      <Box flexDirection="column" flexGrow={1} flexShrink={1}>
        <Button key={`note:${item.number}`} plain onPress={replyTo($, item)}>
          {text}
        </Button>
      </Box>
      <Box flexShrink={0}>
        <Button key={`note-off:${item.number}`} plain onPress={takeNoteOff($, item)}>
          <Text dimColor>{OFF_MARK}</Text>
        </Button>
      </Box>
    </Box>
  );
}

function noteCard($: EngineInterface, kit: Kit, item: KeptNote, digits: number): RenderElement {
  const { Box, Button } = kit.els;
  return (
    <Box flexDirection="column" gap="xs">
      {noteText(kit, item, sentenceOf(item), digits)}
      <Box flexDirection="row" flexWrap="nowrap" gap="sm">
        <Button key={`note:${item.number}`} dimColor onPress={replyTo($, item)}>
          Reply
        </Button>
        <Button key={`note-off:${item.number}`} dimColor onPress={takeNoteOff($, item)}>
          {OFF_MARK.trim()}
        </Button>
      </Box>
    </Box>
  );
}

function noteText(kit: Kit, item: KeptNote, text: string, digits: number): RenderElement {
  const { Box, Text } = kit.els;
  const words = wordsOf(item);
  return (
    <Box flexDirection="row" flexWrap="nowrap" alignItems="flex-start" gap="sm">
      {RowNumber(kit, item.number, digits)}
      <Box flexDirection="column" flexGrow={1} flexShrink={1}>
        <Text wrap="wrap">
          <Text bold>{words}</Text>
          {text.slice(words.length)}
        </Text>
      </Box>
    </Box>
  );
}

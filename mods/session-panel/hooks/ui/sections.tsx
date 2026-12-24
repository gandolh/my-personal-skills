import type { RenderElement } from "claude-code";

import type { OpenSection } from "../../types";
import { cutEnd, cutToRows } from "../common/format";
import type { Kit } from "./components";
import { HEADING_MARGIN, Rows, Section } from "./components";
import type { Block, TurnWords } from "./pages";
import { GAP_ROWS, lazyBlock, PagedList } from "./pages";

/** One part of a page under its head. */
export type PageSection = {
  /** The key of its heading, by which the state knows it. */
  key: string;
  title: string;
  meta: string;
  blocks: readonly Block[];
  words: TurnWords;
  /** Has no heading while every section is open. */
  isBare?: true;
  /** Its heading alone until the person opens it, also where there is room for more. */
  startsFolded?: true;
};

type SectionedPage = {
  /** From the top: the way back first. In a room that is too low the last ones go first. */
  head: readonly Block[];
  sections: readonly PageSection[];
  room: number;
  open: OpenSection;
  onToggle: (key: string) => () => Promise<void>;
  onTurn: (key: string) => (page: number) => Promise<void>;
};

/** For a text, whose pages go on. */
export const ONWARD: TurnWords = { back: "previous", on: "more" };

const TEXT_INDENT = 2;

/** An open section keeps its heading, three rows and the row that turns, and the head gives up its last rows for them. */
const OPEN_ROWS = 5;

/** The rows an open section has before a blank one parts it from the headings under it. */
const AIRY_ROWS = 8;

/**
 * A page under a tab: a head that never moves, and sections. In the terminal nothing scrolls. When all of it fits the
 * room, every section is open. Else one is, by page, and the others are their headings. Other surfaces scroll the
 * whole pane, and get all of it.
 */
export function SectionedPage(kit: Kit, page: SectionedPage): RenderElement[] {
  const { head, sections, room, open, onToggle } = page;
  const top = head.map(({ element }) => element);
  if (!kit.isTerminal) {
    return [
      ...top,
      ...sections.map((section) =>
        section.isBare === true ? openedSection(kit, section) : foldingSection(kit, section, false, onToggle),
      ),
    ];
  }
  const isFolded = (section: PageSection) => section.startsFolded === true && section.key !== open.key;
  const rows = sections.map((section) => GAP_ROWS + (isFolded(section) ? 1 : wholeRows(section)));
  if (rowsOf(head) + rows.reduce((sum, one) => sum + one, 0) > room) {
    return [oneOpen(kit, page)];
  }
  return [
    Rows(kit, top),
    ...sections.map((section) =>
      section.startsFolded === true
        ? foldingSection(kit, section, isFolded(section), onToggle)
        : openedSection(kit, section),
    ),
  ];
}

/** A section with all of its rows, and a heading that is no button. */
function openedSection(kit: Kit, section: PageSection): RenderElement {
  const { Text } = kit.els;
  const rows = section.blocks.map(({ element }) => element);
  if (section.isBare === true) {
    return Rows(kit, rows);
  }
  const room = kit.columns - section.meta.length - HEADING_MARGIN;
  return Rows(kit, [
    <Text>
      <Text bold>{cutEnd(section.title, room)}</Text>
      <Text dimColor>{`  ${section.meta}`}</Text>
    </Text>,
    ...rows,
  ]);
}

/** A text as rows of the pane's width, each one a block of its own. */
export function textBlocks(kit: Kit, text: string, isMono: boolean): Block[] {
  const { Box, Text } = kit.els;
  const { text: rows } = cutToRows(text.replaceAll("\t", "  "), kit.columns - TEXT_INDENT, Infinity);
  return rows.split("\n").map((row) =>
    lazyBlock(1, () => (
      <Box paddingLeft={TEXT_INDENT}>
        <Text mono={isMono} wrap="truncate-end">
          {row === "" ? " " : row}
        </Text>
      </Box>
    )),
  );
}

function oneOpen(kit: Kit, { head, sections, room, open, onToggle, onTurn }: SectionedPage): RenderElement {
  const { Box } = kit.els;
  const at = Math.max(
    0,
    sections.findIndex(({ key }) => key === open.key),
  );
  const heading = (section: PageSection) => foldingSection(kit, section, true, onToggle);
  const [before, after] = [sections.slice(0, at).map(heading), sections.slice(at + 1).map(heading)];
  const spare = room - before.length - after.length - OPEN_ROWS;
  const shownHead = headWithin(head, spare - GAP_ROWS);
  const gap = rowsOf(shownHead) + GAP_ROWS <= spare ? GAP_ROWS : 0;
  const left = room - rowsOf(shownHead) - gap - before.length;
  const air = after.length > 0 && left - after.length > AIRY_ROWS ? GAP_ROWS : 0;
  return Rows(kit, [
    ...shownHead.map(({ element }) => element),
    <Box height={gap} />,
    ...before,
    ...sections.slice(at, at + 1).flatMap((section) =>
      PagedList(kit, {
        groups: [
          {
            headingRows: sections.length > 1 ? 1 : 0,
            blocks: section.blocks,
            draw: (rows) =>
              sections.length > 1 ? foldingSection(kit, section, false, onToggle, rows) : Rows(kit, rows),
          },
        ],
        under: {
          rows: air + after.length,
          element: Rows(kit, [<Box height={air} />, ...after]),
        },
        room: left,
        page: open.page,
        words: section.words,
        onTurn: onTurn(section.key),
      }),
    ),
  ]);
}

function foldingSection(
  kit: Kit,
  { key, title, meta, blocks }: PageSection,
  isFolded: boolean,
  onToggle: SectionedPage["onToggle"],
  rows: readonly RenderElement[] = isFolded ? [] : blocks.map(({ element }) => element),
): RenderElement {
  return Section(kit, { foldKey: key, title, meta, isFolded, onToggle: onToggle(key), rows });
}

/** The parts of a head that these rows hold. The first one, the way back, always stands. */
function headWithin(head: readonly Block[], rows: number): readonly Block[] {
  let taken = 0;
  const end = head.findIndex((part) => (taken += part.rows) > rows);
  return end === -1 ? head : head.slice(0, Math.max(1, end));
}

function wholeRows({ blocks, isBare }: PageSection): number {
  return (isBare === true ? 0 : 1) + rowsOf(blocks);
}

function rowsOf(blocks: readonly Block[]): number {
  return blocks.reduce((sum, { rows }) => sum + rows, 0);
}

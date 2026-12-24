import type { RenderElement } from "claude-code";

import type { Kit, SectionProps } from "./components";
import { Note, plainOn, Rows, Section } from "./components";

/** What belongs together in a list, such as an agent with its lines. It stands on one page. */
export type Block = {
  element: RenderElement;
  /** The rows it takes in the terminal. */
  rows: number;
};

/** A heading with its blocks. A folded group has none, and a group of blocks alone has no heading. */
export type ListGroup = {
  headingRows: 0 | 1;
  blocks: readonly Block[];
  /** Draws the group with these of its blocks, which is how a heading stands on every page the group is on. */
  draw: (blocks: readonly RenderElement[]) => RenderElement;
};

/** What a page shows of a group. A block taller than a page gets fewer rows than it takes. */
type Part = { group: ListGroup; shown: { block: Block; rows: number }[] };

type PagedList = {
  groups: readonly ListGroup[];
  /** What the list leaves out. It never stands alone on a page; empty where nothing is left out. */
  note?: string;
  /** What stands under the list and over the row that turns it, such as the headings of other sections. */
  under?: Block;
  /** The rows the list has, with what stands under it. */
  room: number;
  /** The page the person turned to, from 0. */
  page: number;
  words: TurnWords;
  onTurn: (page: number) => Promise<void>;
};

export type TurnWords = { back: string; on: string };

/** For a list that starts with the newest. */
export const NEWEST_FIRST: TurnWords = { back: "newer", on: "older" };

/** For a list that starts with the oldest. */
export const OLDEST_FIRST: TurnWords = { back: "earlier", on: "later" };

/** The row that turns the page, always the last one of the room. */
const TURN_ROWS = 1;

/** The blank row between two groups. */
export const GAP_ROWS = 1;

/** A heading, one row under it, and the row that turns the page. */
const LEAST_ROOM = 3;

/** A list by pages in the terminal, where nothing scrolls. Other surfaces scroll the whole pane, and get all of it. */
export function PagedList(
  kit: Kit,
  { groups, note = "", under, room: allRoom, page, words, onTurn }: PagedList,
): RenderElement[] {
  const noteRow = note === "" ? [] : [Note(kit, note)];
  if (!kit.isTerminal) {
    return [...groups.map(({ blocks, draw }) => draw(blocks.map(({ element }) => element))), ...noteRow];
  }
  const underRows = under?.rows ?? 0;
  const room = allRoom - underRows;
  const noteRows = noteRow.length * (GAP_ROWS + 1);
  const pages = pagesOf(groups, room, noteRows);
  const at = Math.min(page, pages.length - 1);
  const shown = pages[at] ?? [];
  const parts = shown.map((part) => drawPart(kit, part));
  const rows = Math.max(LEAST_ROOM, room);
  if (pages.length === 1 && rowsOf(shown) + noteRows <= rows) {
    return [...parts, ...(under === undefined ? [] : [under.element]), ...noteRow];
  }
  const { Box } = kit.els;
  const later = pages.slice(at + 1).flat();
  return [
    <Box flexDirection="column" height={rows + underRows} flexShrink={0}>
      <Box flexDirection="column" height={rows - TURN_ROWS} flexShrink={0} overflow="hidden">
        <Box flexDirection="column" gap="md" flexShrink={0}>
          {parts}
        </Box>
      </Box>
      {under?.element}
      <Box flexDirection="row" flexWrap="nowrap" justifyContent="space-between">
        <Box>{at === 0 ? null : turnButton(kit, "newer", "p", `‹ ${words.back}`, () => onTurn(at - 1))}</Box>
        <Box>
          {later.length === 0
            ? noteRow
            : turnButton(kit, "older", "n", `${countBlocks(later)} ${words.on} ›`, () => onTurn(at + 1))}
        </Box>
      </Box>
    </Box>,
  ];
}

/** A block that is drawn only where it shows: a page can have thousands of rows, and the pane draws all the time. */
export function lazyBlock(rows: number, draw: () => RenderElement): Block {
  return {
    rows,
    get element() {
      return draw();
    },
  };
}

/** A section of a list. Folded, it has its heading alone, which only the terminal does. */
export function foldingGroup(
  kit: Kit,
  { blocks, ...section }: Omit<SectionProps, "rows"> & { blocks: readonly Block[] },
): ListGroup {
  return {
    headingRows: 1,
    blocks: kit.isTerminal && section.isFolded ? [] : blocks,
    draw: (rows) => Section(kit, { ...section, rows }),
  };
}

/** One row of text that is all there is of a list. */
export function noteGroup(kit: Kit, text: string): ListGroup {
  return { headingRows: 0, blocks: [{ element: Note(kit, text), rows: 1 }], draw: (blocks) => Rows(kit, blocks) };
}

/** Fills one page after the other. A heading starts a page again for the rest of its group, and never ends one alone. */
export function pagesOf(groups: readonly ListGroup[], room: number, noteRows = 0): Part[][] {
  const whole = groups.map(wholePart);
  if (rowsOf(whole) + noteRows <= room) {
    return [whole];
  }
  const limit = Math.max(LEAST_ROOM, room) - TURN_ROWS;
  const pages: Part[][] = [];
  let taken = 0;
  for (const part of groups.flatMap((group) => piecesOf(group, limit))) {
    const page = pages.at(-1);
    const last = page?.at(-1);
    const isSameGroup = last?.group === part.group;
    const added = isSameGroup ? partRows(part) - part.group.headingRows : GAP_ROWS + partRows(part);
    if (page === undefined || last === undefined || taken + added > limit) {
      pages.push([part]);
      taken = partRows(part);
      continue;
    }
    taken += added;
    if (isSameGroup) {
      last.shown.push(...part.shown);
    } else {
      page.push(part);
    }
  }
  return pages;
}

/** The smallest parts a group can be split into: each block under its heading. */
function piecesOf(group: ListGroup, limit: number): Part[] {
  if (group.blocks.length === 0) {
    return [wholePart(group)];
  }
  return group.blocks.map((block) => ({
    group,
    shown: [{ block, rows: Math.min(block.rows, limit - group.headingRows) }],
  }));
}

function wholePart(group: ListGroup): Part {
  return { group, shown: group.blocks.map((block) => ({ block, rows: block.rows })) };
}

function rowsOf(parts: readonly Part[]): number {
  const gaps = Math.max(0, parts.length - 1) * GAP_ROWS;
  return parts.reduce((sum, part) => sum + partRows(part), gaps);
}

function partRows({ group, shown }: Part): number {
  return group.headingRows + shown.reduce((sum, { rows }) => sum + rows, 0);
}

/** A folded group counts as one: its heading is all there is of it. */
function countBlocks(parts: readonly Part[]): number {
  return parts.reduce((sum, { shown }) => sum + Math.max(1, shown.length), 0);
}

function drawPart(kit: Kit, { group, shown }: Part): RenderElement {
  return group.draw(shown.map(({ block, rows }) => (rows < block.rows ? cutBlock(kit, block, rows) : block.element)));
}

/** The top rows of a block, with `…` at the end of the last one. */
function cutBlock(kit: Kit, { element }: Block, rows: number): RenderElement {
  const { Box, Text } = kit.els;
  return (
    <Box flexDirection="column" height={rows} flexShrink={0} overflow="hidden">
      <Box flexShrink={0}>{element}</Box>
      <Box position="absolute" top={rows - 1} right={0}>
        <Text>…</Text>
      </Box>
    </Box>
  );
}

function turnButton(
  kit: Kit,
  name: string,
  hotkey: string,
  label: string,
  onPress: () => Promise<void>,
): RenderElement {
  const { Button } = kit.els;
  return (
    <Button key={`page:${name}`} plain={plainOn(kit)} hotkey={hotkey} onPress={onPress}>
      {label}
    </Button>
  );
}

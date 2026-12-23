import type { RenderElement } from "claude-code";
import { expect, test } from "claude-code/testing";

import type { ListGroup } from "./pages";
import { pagesOf } from "./pages";

const NOTHING = {} as RenderElement;

const NAMES = new Map<ListGroup, string>();

/** A group whose blocks take these rows. Without a name it has no heading. */
function group(name: string, ...rows: number[]): ListGroup {
  const made: ListGroup = {
    headingRows: name === "" ? 0 : 1,
    blocks: rows.map((count) => ({ element: NOTHING, rows: count })),
    draw: () => NOTHING,
  };
  NAMES.set(made, name);
  return made;
}

/** Each page as its headings, each with the rows of the blocks under it. */
function read(groups: readonly ListGroup[], room: number): string[] {
  return pagesOf(groups, room).map((page) =>
    page
      .map((part) => [NAMES.get(part.group) ?? "", ...part.shown.map(({ rows }) => rows)].join(" ").trim())
      .join(" | "),
  );
}

test("pages: a list that fits its room has one page, up to the last row", () => {
  // 1 + 2 rows, a blank one, 1 + 3 rows.
  expect(read([group("a", 1, 1), group("b", 1, 2)], 8)).toEqual(["a 1 1 | b 1 2"]);
  expect(read([], 8)).toEqual([""]);
});

test("pages: one row too many gives a second page, and the row that turns takes one off the first", () => {
  expect(read([group("a", 1, 1), group("b", 1, 2)], 7)).toEqual(["a 1 1 | b 1", "b 2"]);
  expect(read([group("a", 1, 1, 1, 1)], 4)).toEqual(["a 1 1", "a 1 1"]);
});

test("pages: a heading that would end a page alone goes to the next one", () => {
  // 1 + 3 rows and a blank one leave one row of six: room for the heading of b, and for nothing under it.
  expect(read([group("a", 1, 1, 1), group("b", 1, 1)], 7)).toEqual(["a 1 1 1", "b 1 1"]);
  // With one row more the first of b stands under it.
  expect(read([group("a", 1, 1, 1), group("b", 1, 1, 1)], 8)).toEqual(["a 1 1 1 | b 1", "b 1 1"]);
});

test("pages: a block is never split, and a folded group is its heading alone", () => {
  expect(read([group("a", 3, 3)], 7)).toEqual(["a 3 3"]);
  expect(read([group("a", 3, 3)], 6)).toEqual(["a 3", "a 3"]);
  // Five rows of six are taken, so the heading of the folded group still fits, and the one after it does not.
  expect(read([group("a", 1, 1, 1), group("b"), group("c")], 7)).toEqual(["a 1 1 1 | b", "c"]);
});

test("pages: blocks without a heading have a blank row between them", () => {
  const questions = Array.from({ length: 4 }, () => group("", 3));
  expect(read(questions, 15)).toEqual(["3 | 3 | 3 | 3"]);
  expect(read(questions, 14)).toEqual(["3 | 3 | 3", "3"]);
  expect(read(questions, 11)).toEqual(["3 | 3", "3 | 3"]);
});

test("pages: a block taller than the room is cut to what a page has under its heading", () => {
  expect(read([group("a", 1, 9, 1)], 6)).toEqual(["a 1", "a 4", "a 1"]);
  expect(read([group("", 9)], 6)).toEqual(["5"]);
});

test("pages: a room of no rows still shows one block at a time", () => {
  expect(read([group("a", 3, 1)], 0)).toEqual(["a 1", "a 1"]);
});

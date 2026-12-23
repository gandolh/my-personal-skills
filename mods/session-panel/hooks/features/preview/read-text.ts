import type { EngineInterface } from "claude-code";

import { cutToRows, cutWhole } from "../../common/format";
import type { OpenedFile, Page } from "./opened-file";

const MAX_BYTES = 4_000_000;

/** One drawing takes 100,000 characters, all its text together. */
const MAX_CHARACTERS = 60_000;

/** The row of `‹ Previous` and `Next ›`, which a file that is shown whole does not have. */
const MOVE_ROWS = 1;

const MARKDOWN = /\.(?:md|markdown|mdx)$/i;

/** A heading, or a line of HTML. It can stand in a quote, as a list can. */
const HEADING = /^[\s>]*(?:#{1,6}\s|<)/;

/** The line under the names of a table's columns. */
const TABLE_RULE = /^[\s:-]*\|[\s|:-]*$/;

/** What a line's further rows are drawn to the right of: its indent, the bar of a quote, the mark of a list item. */
const LINE_START = /^(?:\s|>|[-*+]\s|\d+[.)]\s)*/;

/** Characters that take two columns and count as one in a string. */
const WIDE = /[\u1100-\u115F\u2600-\u27BF\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFF60]/g;

const LIST_ITEM = /^[\s>]*(?:[-*+]|\d+[.)])\s/;

const FENCE = /^\s*(?:```|~~~)/;

type Lines = Pick<Page, "rows" | "columns">;

type Kind = { isMarkdown: boolean; isCut: boolean };

export async function readText(
  $: EngineInterface,
  path: string,
  at: number,
  size: number,
  page: Page,
): Promise<OpenedFile> {
  const text = await $.fs.read(path, { offset: 0, length: MAX_BYTES });
  if (text.includes("\0")) {
    return { content: { kind: "problem", text: "This file is not a text, a picture or a PDF." } };
  }
  return textPart(text, at, page, { isMarkdown: MARKDOWN.test(path), isCut: size > MAX_BYTES });
}

/** The page of a text that starts at a line. Markdown is laid out when it fits, unless a link names a line of it. */
export function textPart(text: string, at: number, page: Lines, { isMarkdown, isCut }: Kind): OpenedFile {
  if (text === "") {
    return { content: { kind: "problem", text: "This file is empty." } };
  }
  const lines = text.replace(/\r?\n$/, "").split(/\r?\n/);
  if (isMarkdown && at === 1 && !isCut && markdownRows(lines, page.columns) <= page.rows) {
    return { content: { kind: "markdown", text }, part: countOfLines(lines.length) };
  }
  const first = Math.min(at, lines.length);
  const isWhole = first === 1 && !isCut && lines.length <= page.rows + MOVE_ROWS;
  const last = isWhole ? lines.length : Math.min(first - 1 + page.rows, lines.length);
  return {
    content: { kind: "text", text: shortLines(lines.slice(first - 1, last)), firstLine: first },
    part: isWhole ? countOfLines(lines.length) : `lines ${first}–${last} of ${lines.length}${isCut ? "+" : ""}`,
    previous: first > 1 ? Math.max(1, first - page.rows) : undefined,
    next: last < lines.length ? last + 1 : undefined,
  };
}

/** Each line shows its start only, so one that is far too long is cut before it is drawn. */
function shortLines(lines: readonly string[]): string {
  const limit = Math.floor(MAX_CHARACTERS / lines.length);
  return lines.map((line) => cutWhole(line, limit)).join("\n");
}

/** The most rows that Markdown takes once it is laid out. A table is never sure to fit, because its cells wrap. */
function markdownRows(lines: readonly string[], columns: number): number {
  if (lines.some((line) => TABLE_RULE.test(line))) {
    return Infinity;
  }
  const rows = lines.reduce((sum, line) => sum + rowsOfLine(line, columns), 0);
  const headings = lines.filter((line) => HEADING.test(line)).length;
  const lists = lines.filter((line, index) => LIST_ITEM.test(line) && !LIST_ITEM.test(lines[index - 1] ?? "")).length;
  const blocks = Math.ceil(lines.filter((line) => FENCE.test(line)).length / 2);
  return rows + headings + lists + blocks;
}

function rowsOfLine(line: string, columns: number): number {
  const start = LINE_START.exec(line)?.[0].length ?? 0;
  const words = line.slice(start).replace(WIDE, "xx");
  return cutToRows(words, columns - start, Infinity).text.split("\n").length;
}

function countOfLines(count: number): string {
  return count === 1 ? "1 line" : `${count} lines`;
}

import type { EngineInterface } from "claude-code";

import type { OpenedFile } from "./opened-file";

const MAX_BYTES = 4_000_000;

const PAGE_LINES = 300;

/** One drawing takes 100,000 characters, all its text together. */
const MAX_CHARACTERS = 60_000;

const MARKDOWN = /\.(?:md|markdown|mdx)$/i;

type TextFile = Pick<OpenedFile, "content" | "part" | "previous" | "next">;

export async function readText($: EngineInterface, path: string, at: number, size: number): Promise<TextFile> {
  const text = await $.fs.read(path, { offset: 0, length: MAX_BYTES });
  if (text.includes("\0")) {
    return { content: { kind: "problem", text: "This file is not a text, a picture or a PDF." } };
  }
  return textPart(text, at, MARKDOWN.test(path), size > MAX_BYTES);
}

/** The part of a text that starts at a line. Markdown is laid out whole, unless a link names a line of it. */
export function textPart(text: string, at: number, isMarkdown: boolean, isCut: boolean): TextFile {
  const lines = text.replace(/\n$/, "").split("\n");
  if (text === "") {
    return { content: { kind: "problem", text: "This file is empty." } };
  }
  if (isMarkdown && at === 1 && text.length <= MAX_CHARACTERS) {
    return { content: { kind: "markdown", text }, part: countOfLines(lines.length) };
  }
  const first = Math.min(at, lines.length);
  const last = lastLine(lines, first);
  const isWhole = first === 1 && last === lines.length && !isCut;
  return {
    content: {
      kind: "text",
      text: lines
        .slice(first - 1, last)
        .join("\n")
        .slice(0, MAX_CHARACTERS),
      firstLine: first,
    },
    part: isWhole ? countOfLines(lines.length) : `Lines ${first}–${last} of ${lines.length}${isCut ? "+" : ""}`,
    previous: first > 1 ? Math.max(1, first - PAGE_LINES) : undefined,
    next: last < lines.length ? last + 1 : undefined,
  };
}

function lastLine(lines: readonly string[], first: number): number {
  let characters = 0;
  let last = first - 1;
  while (last < lines.length && last < first - 1 + PAGE_LINES) {
    characters += (lines[last] ?? "").length + 1;
    if (characters > MAX_CHARACTERS && last >= first) {
      break;
    }
    last += 1;
  }
  return last;
}

function countOfLines(count: number): string {
  return count === 1 ? "1 line" : `${count} lines`;
}

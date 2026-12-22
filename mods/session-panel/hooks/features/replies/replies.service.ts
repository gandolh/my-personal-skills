import type { ReplyPart } from "./reply-parts";
import { partsOf } from "./reply-parts";

/** One drawing takes 100,000 characters, and a reply this long is drawn as Claude Code does. */
const MAX_LENGTH = 50_000;

/** The parts of a reply that reads better with a layout; none for one that is fine as it is. */
export function layoutOf(markdown: string, width: number, room: number): ReplyPart[] {
  if (markdown.length > MAX_LENGTH) {
    return [];
  }
  const parts = partsOf(markdown);
  const isPlain = parts.every((part) => part.kind === "text" || part.kind === "table");
  return isPlain && !isTooWide(parts, width, room) ? [] : parts;
}

function isTooWide(parts: readonly ReplyPart[], width: number, room: number): boolean {
  return room > width && parts.some((part) => part.kind === "text" && longestLine(part.text) > width);
}

export function longestLine(text: string): number {
  return text.split("\n").reduce((longest, line) => Math.max(longest, line.length), 0);
}

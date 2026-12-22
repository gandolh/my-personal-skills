/** A stretch of a reply that is drawn in one way. */
export type ReplyPart =
  | { kind: "text"; text: string }
  | { kind: "heading"; text: string; level: number }
  | { kind: "code"; text: string; language: string }
  | { kind: "table"; text: string };

type Fence = { mark: string; language: string; lines: string[] };

const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;

const FENCE = /^(\s*)(`{3,}|~{3,})\s*([^\s`]*)/;

const TABLE_ROW = /^\|.*\|\s*$/;

/** A link written in one place and explained in another: such a reply can't be cut in parts. */
const LINK_DEFINITION = /^\[[^\]\n]+\]:\s/m;

/**
 * Cuts a reply where its look changes. Code inside a list stays in the text
 * around it, so the list keeps its shape.
 */
export function partsOf(markdown: string): ReplyPart[] {
  if (LINK_DEFINITION.test(markdown)) {
    return [{ kind: "text", text: markdown }];
  }
  const parts: ReplyPart[] = [];
  let text: string[] = [];
  let table: string[] = [];
  let fence: Fence | null = null;
  let innerFence = "";

  function endText(): void {
    addBlock(parts, "text", text);
    text = [];
  }

  function endTable(): void {
    addBlock(parts, "table", table);
    table = [];
  }

  for (const line of markdown.split("\n")) {
    if (fence !== null) {
      if (closes(line, fence.mark)) {
        parts.push({ kind: "code", text: fence.lines.join("\n"), language: fence.language });
        fence = null;
      } else {
        fence.lines.push(line);
      }
      continue;
    }
    if (innerFence !== "") {
      innerFence = closes(line, innerFence) ? "" : innerFence;
      text.push(line);
      continue;
    }
    if (TABLE_ROW.test(line)) {
      endText();
      table.push(line);
      continue;
    }
    endTable();
    const [, indent = "", mark = "", language = ""] = FENCE.exec(line) ?? [];
    const [, hashes = "", title = ""] = HEADING.exec(line) ?? [];
    if (mark !== "" && indent === "") {
      endText();
      fence = { mark, language, lines: [] };
    } else if (hashes !== "") {
      endText();
      parts.push({ kind: "heading", text: plainText(title), level: hashes.length });
    } else {
      innerFence = mark;
      text.push(line);
    }
  }
  if (fence !== null) {
    text.push(`${fence.mark}${fence.language}`, ...fence.lines);
  }
  endTable();
  endText();
  return parts;
}

function addBlock(parts: ReplyPart[], kind: "text" | "table", lines: readonly string[]): void {
  const text = lines.join("\n").replace(/^(?:[ \t]*\n)+|\s+$/g, "");
  if (text !== "") {
    parts.push({ kind, text });
  }
}

function closes(line: string, mark: string): boolean {
  const trimmed = line.trim();
  return trimmed.length >= mark.length && trimmed.replaceAll(mark.charAt(0), "") === "";
}

/** A heading is drawn as plain text, so its marks go: code, bold and links. */
function plainText(title: string): string {
  return title
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .replace(/`([^`]+)`/g, "$1");
}

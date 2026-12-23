import { expect, test } from "claude-code/testing";

import { textPart } from "./read-text";

/** What a pane of 44 columns and 30 rows leaves an open file. */
const PAGE = { rows: 17, columns: 42 };

const TEXT = { isMarkdown: false, isCut: false };

const MARKDOWN = { isMarkdown: true, isCut: false };

function numbered(count: number): string {
  return Array.from({ length: count }, (_, index) => `line ${index + 1}`).join("\n");
}

test("preview text: a short file is shown whole", () => {
  expect(textPart("a\nb\n", 1, PAGE, TEXT)).toMatchObject({
    content: { kind: "text", text: "a\nb", firstLine: 1 },
    part: "2 lines",
    previous: undefined,
    next: undefined,
  });
});

test("preview text: a long file comes in pages of the room, and the pages meet", () => {
  const first = textPart(numbered(120), 1, PAGE, TEXT);
  expect(first).toMatchObject({ part: "lines 1–17 of 120", previous: undefined, next: 18 });
  expect(first.content).toMatchObject({ text: numbered(17), firstLine: 1 });
  expect(textPart(numbered(120), 18, PAGE, TEXT)).toMatchObject({ part: "lines 18–34 of 120", previous: 1, next: 35 });
  expect(textPart(numbered(120), 5, PAGE, TEXT)).toMatchObject({ part: "lines 5–21 of 120", previous: 1, next: 22 });
  expect(textPart(numbered(120), 120, PAGE, TEXT)).toMatchObject({
    content: { text: "line 120" },
    part: "lines 120–120 of 120",
    previous: 103,
    next: undefined,
  });
});

test("preview text: a file one line longer than a page is whole, because it needs no row to move in it", () => {
  expect(textPart(numbered(18), 1, PAGE, TEXT)).toMatchObject({ part: "18 lines", next: undefined });
  expect(textPart(numbered(19), 1, PAGE, TEXT)).toMatchObject({ part: "lines 1–17 of 19", next: 18 });
});

test("preview text: a line past the end shows the last one, and huge lines are cut to what one drawing takes", () => {
  expect(textPart("a\nb", 90, PAGE, TEXT)).toMatchObject({ content: { text: "b", firstLine: 2 } });
  const huge = textPart("x".repeat(200_000), 1, PAGE, TEXT);
  expect(huge.content).toMatchObject({ kind: "text", text: "x".repeat(60_000) });
  // 60,000 characters over 17 lines, so none of the lines is left out.
  const many = textPart(Array(40).fill("x".repeat(9000)).join("\n"), 1, PAGE, TEXT);
  expect(many).toMatchObject({ part: "lines 1–17 of 40", next: 18 });
  expect(many.content).toMatchObject({ text: Array(17).fill("x".repeat(3529)).join("\n") });
});

test("preview text: the ends of lines of Windows are no characters of the line", () => {
  expect(textPart("a\r\nb\r\n", 1, PAGE, TEXT)).toMatchObject({ content: { text: "a\nb" }, part: "2 lines" });
});

test("preview text: a file of which only the start was read says that there is more", () => {
  expect(textPart(numbered(5), 1, PAGE, { ...TEXT, isCut: true })).toMatchObject({ part: "lines 1–5 of 5+" });
  expect(textPart("# Hi", 1, PAGE, { ...MARKDOWN, isCut: true }).content).toMatchObject({ kind: "text" });
});

test("preview text: Markdown is laid out, but shown as written at a line", () => {
  expect(textPart("# Hi\n\ntext", 1, PAGE, MARKDOWN).content).toEqual({ kind: "markdown", text: "# Hi\n\ntext" });
  expect(textPart("# Hi\n\ntext", 3, PAGE, MARKDOWN).content).toMatchObject({ kind: "text", firstLine: 3 });
});

test("preview text: Markdown is laid out only when it surely fits a page", () => {
  const kindOf = (text: string) => textPart(text, 1, PAGE, MARKDOWN).content.kind;
  expect(kindOf(numbered(17))).toBe("markdown");
  expect(kindOf(numbered(18))).toBe("text");
  // A line of 80 characters takes two rows of 42.
  const long = `${"soup ".repeat(16).trim()}\n`;
  expect(kindOf(long + numbered(15))).toBe("markdown");
  expect(kindOf(long + numbered(16))).toBe("text");
  // A heading, a list and a block of code each take a row more than their lines.
  expect(kindOf(`# Hi\n${numbered(15)}`)).toBe("markdown");
  expect(kindOf(`# Hi\n${numbered(16)}`)).toBe("text");
  expect(kindOf(`- a\n- b\n${numbered(14)}`)).toBe("markdown");
  expect(kindOf(`- a\n- b\n${numbered(15)}`)).toBe("text");
  expect(kindOf(`\`\`\`ts\na\n\`\`\`\n${numbered(13)}`)).toBe("markdown");
  expect(kindOf(`\`\`\`ts\na\n\`\`\`\n${numbered(14)}`)).toBe("text");
});

test("preview text: what Markdown takes is counted as the terminal draws it", () => {
  const kindOf = (text: string) => textPart(text, 1, PAGE, MARKDOWN).content.kind;
  // The further rows of a quote and of a list item stand under its words: 42 characters fit a row of 42, not one of 40.
  const words = `${"soup ".repeat(8)}so`;
  expect(kindOf(`${words}\n${numbered(16)}`)).toBe("markdown");
  expect(kindOf(`> ${words}\n${numbered(16)}`)).toBe("text");
  expect(kindOf(`> ${words}\n${numbered(15)}`)).toBe("markdown");
  expect(kindOf(`> - a\n${numbered(16)}`)).toBe("text");
  expect(kindOf(`> # a\n${numbered(16)}`)).toBe("text");
  // A Chinese character takes two columns.
  expect(kindOf(`${"汤".repeat(22)}\n${numbered(16)}`)).toBe("text");
  expect(kindOf(`${"汤".repeat(21)}\n${numbered(16)}`)).toBe("markdown");
  // A line of HTML gets a blank row, and the cells of a table wrap on their own.
  expect(kindOf(`<br>\n${numbered(16)}`)).toBe("text");
  expect(kindOf("| a | b |\n| --- | --- |\n| 1 | 2 |")).toBe("text");
  expect(kindOf("a\n\n---\n\nb | c")).toBe("markdown");
});

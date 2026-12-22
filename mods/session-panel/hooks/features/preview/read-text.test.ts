import { expect, test } from "claude-code/testing";

import { textPart } from "./read-text";

const LONG = Array.from({ length: 700 }, (_, index) => `line ${index + 1}`).join("\n");

test("preview text: a short file is shown whole", () => {
  expect(textPart("a\nb\n", 1, false, false)).toMatchObject({
    content: { kind: "text", text: "a\nb", firstLine: 1 },
    part: "2 lines",
    previous: undefined,
    next: undefined,
  });
});

test("preview text: a long file comes in parts, and the parts meet", () => {
  const first = textPart(LONG, 1, false, false);
  expect(first).toMatchObject({ part: "Lines 1–300 of 700", previous: undefined, next: 301 });
  const last = textPart(LONG, 601, false, false);
  expect(last).toMatchObject({ part: "Lines 601–700 of 700", previous: 301, next: undefined });
});

test("preview text: a line past the end shows the last one, and one huge line is cut", () => {
  expect(textPart("a\nb", 90, false, false)).toMatchObject({ content: { text: "b", firstLine: 2 } });
  const huge = textPart("x".repeat(200_000), 1, false, false);
  expect(huge.content).toMatchObject({ kind: "text", text: "x".repeat(60_000) });
});

test("preview text: Markdown is laid out, but shown as written at a line", () => {
  expect(textPart("# Hi\n\ntext", 1, true, false).content).toEqual({ kind: "markdown", text: "# Hi\n\ntext" });
  expect(textPart("# Hi\n\ntext", 3, true, false).content).toMatchObject({ kind: "text", firstLine: 3 });
});

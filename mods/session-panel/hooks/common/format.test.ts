import { expect, test } from "claude-code/testing";

import { age, cutEnd, cutToRows, cutWhole, fitTarget } from "./format";

test("an age reads now, then seconds, minutes and hours", () => {
  expect([age(2000), age(40_000), age(180_000), age(7_200_000)]).toEqual(["now", "40s", "3m", "2h"]);
});

test("cutToRows counts one blank line between paragraphs as a row and drops the rest", () => {
  const text = "## Context\n\n\n\nA.\n\n## Scope\n\n1. B\n2. C\n\n## Output\n\nD.\n";
  const cut = cutToRows(text, 40, 8);
  expect(cut.isCut).toBe(true);
  expect(cut.text.split("\n")).toEqual(["## Context", "", "A.", "", "## Scope", "", "1. B", "2. C…"]);
  expect(cutToRows("one\n\ntwo\n\n", 40, 8)).toEqual({
    text: "one\n\ntwo",
    isCut: false,
  });
});

test("cutToRows breaks at a word and ends a cut row at a word, with an ellipsis", () => {
  expect(cutToRows("first second third fourth fifth sixth seventh", 13, 2)).toEqual({
    text: "first second\nthird fourth…",
    isCut: true,
  });
});

test("cutToRows skips an indent that fills a row and keeps a surrogate pair whole", () => {
  expect(cutToRows(`${" ".repeat(12)}longword`, 10, 3).text).toBe("longword");
  const rows = cutToRows(`abcdefghi${"😀"}xyz`, 10, 3).text.split("\n");
  expect(rows[0]).toBe("abcdefghi");
  expect(rows[1]).toBe("😀xyz");
});

test("cutEnd cuts to the room with an ellipsis, and fitTarget keeps the method and the end of the path", () => {
  expect(cutEnd("code.claude.com", 8)).toBe("code.cl…");
  expect(cutEnd("short", 8)).toBe("short");
  expect(fitTarget("GET /api/v1/inventory-stock-reports/42", 20)).toBe("GET …tock-reports/42");
  expect(fitTarget("GET /a", 10)).toBe("GET /a    ");
  expect(fitTarget("GET /a/b/c", -3)).toBe("");
});

test("a cut keeps an emoji whole", () => {
  expect(cutEnd("abcdefg😀xyz", 9)).toBe("abcdefg…");
  expect(cutWhole("ab😀", 3)).toBe("ab");
  expect(cutWhole("ab😀", 4)).toBe("ab😀");
});

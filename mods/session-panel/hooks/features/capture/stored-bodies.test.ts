import { expect, test } from "claude-code/testing";

import { diffBodies } from "../network/body-diff";
import { toStoredBody } from "./stored-bodies";

test("a stored JSON body keeps one field per line, so a cut body still diffs field by field", () => {
  const items = Array.from({ length: 3000 }, (_, index) => ({
    id: index,
    note: "x".repeat(20),
  }));
  const before = toStoredBody("a", 1, JSON.stringify({ items, state: "open" }));
  const after = toStoredBody(
    "b",
    2,
    JSON.stringify({
      items: [{ id: 0, note: "changed" }, ...items.slice(1)],
      state: "open",
    }),
  );
  expect(before.isCut).toBe(true);
  expect(before.text.split("\n").length).toBeGreaterThan(1000);
  const diff = diffBodies(before.text, after.text);
  const changed = diff.lines.filter((line) => line.after !== undefined);
  expect(changed).toHaveLength(1);
  expect(changed[0]?.after?.trim()).toBe('"note": "changed"');
});

test("a JSON answer under 64 KB diffs field by field against one cut over it", () => {
  const items = Array.from({ length: 400 }, (_, index) => ({
    id: index,
    note: "x".repeat(20),
  }));
  const before = toStoredBody("a", 1, JSON.stringify({ version: 1, items }));
  const after = toStoredBody("b", 2, JSON.stringify({ version: 2, items, notes: "y".repeat(70_000) }));
  expect(before.isCut).toBe(false);
  expect(after.isCut).toBe(true);
  const diff = diffBodies(before.text, after.text);
  expect(diff.added).toBeLessThan(5);
  expect(diff.removed).toBeLessThan(5);
  expect(diff.lines.map((line) => line.after?.trim())).toContain('"version": 2,');
});

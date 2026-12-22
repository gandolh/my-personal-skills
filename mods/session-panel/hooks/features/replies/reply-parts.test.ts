import { expect, test } from "claude-code/testing";

import { layoutOf } from "./replies.service";
import { partsOf } from "./reply-parts";

test("replies: a reply is cut at headings, code and tables", () => {
  const reply = [
    "First words.",
    "",
    "## What `run` **does**",
    "Text under it.",
    "```ts",
    "# not a heading",
    "const a = 1;",
    "```",
    "",
    "| a | b |",
    "|---|---|",
    "| 1 | 2 |",
    "Last words.",
  ].join("\n");
  expect(partsOf(reply)).toEqual([
    { kind: "text", text: "First words." },
    { kind: "heading", text: "What run does", level: 2 },
    { kind: "text", text: "Text under it." },
    { kind: "code", text: "# not a heading\nconst a = 1;", language: "ts" },
    { kind: "table", text: "| a | b |\n|---|---|\n| 1 | 2 |" },
    { kind: "text", text: "Last words." },
  ]);
});

test("replies: code inside a list stays in the list", () => {
  const reply = "1. Run this:\n   ```sh\n   # install\n   npm ci\n   ```\n2. Done.";
  expect(partsOf(reply)).toEqual([{ kind: "text", text: reply }]);
});

test("replies: a longer fence holds a shorter one, and a fence with no end stays as written", () => {
  expect(partsOf("````md\n```\nx\n```\n````")).toEqual([{ kind: "code", text: "```\nx\n```", language: "md" }]);
  expect(partsOf("Look:\n```js\nlet a")).toEqual([
    { kind: "text", text: "Look:" },
    { kind: "text", text: "```js\nlet a" },
  ]);
});

test("replies: a reply that explains its links at the end is not cut", () => {
  const reply = "## Links\nSee [the docs][1].\n\n[1]: https://site.test";
  expect(partsOf(reply)).toEqual([{ kind: "text", text: reply }]);
});

test("replies: a layout only where it helps", () => {
  const long = "word ".repeat(30).trim();
  expect(layoutOf("Short and plain.", 90, 200)).toEqual([]);
  expect(layoutOf(long, 90, 200)).toHaveLength(1);
  expect(layoutOf(long, 90, 80)).toEqual([]);
  expect(layoutOf("## Title\nText", 90, 80)).toHaveLength(2);
  expect(layoutOf(`## Title\n${"x".repeat(60_000)}`, 90, 200)).toEqual([]);
});

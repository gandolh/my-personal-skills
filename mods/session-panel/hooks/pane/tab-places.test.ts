import { expect, test } from "claude-code/testing";

import { placeTabs, tabAt } from "./tab-places";

function tabs(questions: number) {
  return [
    { name: "agents", label: "Agents", badge: 0 },
    { name: "files", label: "Files", badge: 0 },
    { name: "network", label: "Network", badge: 0 },
    { name: "questions", label: "Questions", badge: questions },
  ];
}

/** The row as it reads, and the last column that is taken. */
function rowAt(columns: number, questions = 0) {
  const places = placeTabs(tabs(questions), columns);
  const text = places.map(({ label, badge, end, gap }) => label + badge + end + gap).join("");
  const last = places.at(-1);
  return { text, end: (last?.left ?? 0) + (last?.width ?? 0) };
}

test("tab row: at 44 columns the labels fit with a space on both sides, with and without a count", () => {
  expect(rowAt(44)).toEqual({ text: " Agents  Files  Network  Questions ", end: 35 });
  expect(rowAt(44, 12)).toEqual({ text: " Agents  Files  Network  Questions 12 ", end: 38 });
  expect(rowAt(38, 12).end).toBe(38);
});

test("tab row: where that is too wide the labels stand one space apart, and past the edge they are cut", () => {
  expect(rowAt(37, 12)).toEqual({ text: "Agents Files Network Questions 12", end: 33 });
  expect(rowAt(30)).toEqual({ text: "Agents Files Network Questions", end: 30 });
  expect(rowAt(31, 5)).toEqual({ text: "Agents Files Network Questions ", end: 31 });
  expect(rowAt(20)).toEqual({ text: "Agents Files Network", end: 20 });
  expect(placeTabs(tabs(0), 20).map(({ name }) => name)).toEqual(["agents", "files", "network"]);
});

test("tab row: every column up to the last label presses a tab, its spaces too", () => {
  const roomy = placeTabs(tabs(5), 44);
  const owners = Array.from({ length: 44 }, (_, column) => tabAt(roomy, column));
  expect(owners.lastIndexOf("agents")).toBe(7);
  expect([owners.indexOf("files"), owners.lastIndexOf("files")]).toEqual([8, 14]);
  expect([owners.indexOf("network"), owners.lastIndexOf("network")]).toEqual([15, 23]);
  expect([owners.indexOf("questions"), owners.lastIndexOf("questions")]).toEqual([24, 36]);
  expect(owners.slice(37)).toEqual(["", "", "", "", "", "", ""]);

  const tight = placeTabs(tabs(0), 30);
  expect([6, 7, 12, 13, 20, 21, 29, 30].map((column) => tabAt(tight, column))).toEqual([
    "agents",
    "files",
    "files",
    "network",
    "network",
    "questions",
    "questions",
    "",
  ]);
});

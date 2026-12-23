import { expect, test } from "claude-code/testing";

import type { ContextFill, ContextLimits, UseRecord } from "../../../types";
import { areLimitsOld, contextParts, kiloText, resultsSince, sharePercent, withReading } from "./fill-share";

const NOW = 1_000_000;

const LIMITS: ContextLimits = { compactsAt: 367_000, window: 400_000, fixed: 31_000, readAt: NOW };

function filled(fields: Partial<ContextFill>): ContextFill {
  return { tokens: 0, doubted: 0, compactedAt: 0, limits: LIMITS, ...fields };
}

function readInTurn(first: ContextFill, readings: readonly number[]): ContextFill {
  return readings.reduce((fill, tokens, index) => withReading(fill, tokens, NOW + index), first);
}

function useOf(fields: Partial<UseRecord>): UseRecord {
  return {
    id: "u1",
    agent: "",
    tool: "Read",
    kind: "file",
    op: "read",
    target: "/repo/a.ts",
    folder: ".",
    label: "a.ts",
    outcome: "ok",
    summary: "",
    startedAt: NOW,
    endedAt: NOW,
    ...fields,
  };
}

test("the share is of the count at which it compacts", () => {
  expect(sharePercent(228_000, 367_000)).toBe(62);
  expect(sharePercent(367_000, 367_000)).toBe(100);
});

test("a fall of 8% is no compaction, a fall of 12% is one", () => {
  expect(readInTurn(filled({ tokens: 100_000 }), [92_000])).toMatchObject({ tokens: 92_000, compactedAt: 0 });
  expect(readInTurn(filled({ tokens: 100_000 }), [88_000])).toMatchObject({ tokens: 88_000, compactedAt: NOW });
});

test("one doubled reading is dropped, and shows no compaction", () => {
  const doubled = readInTurn(filled({ tokens: 154_000 }), [309_000]);
  expect(doubled).toMatchObject({ tokens: 154_000, doubted: 309_000 });
  expect(withReading(doubled, 156_000, NOW)).toMatchObject({ tokens: 156_000, doubted: 0, compactedAt: 0 });
});

test("a doubled reading seen a second time is still one reading", () => {
  const seenTwice = readInTurn(filled({ tokens: 154_000 }), [309_000, 309_000]);
  expect(seenTwice).toMatchObject({ tokens: 154_000, doubted: 309_000 });
});

test("a real jump counts from the next reading that is as high", () => {
  expect(readInTurn(filled({ tokens: 20_000 }), [60_000, 61_000])).toMatchObject({ tokens: 61_000, doubted: 0 });
});

test("a compaction right after a doubled reading is seen", () => {
  expect(readInTurn(filled({ tokens: 200_000 }), [400_000, 30_000])).toMatchObject({
    tokens: 30_000,
    doubted: 0,
    compactedAt: NOW + 1,
  });
});

test("the limits are old after ten minutes, and after a compaction", () => {
  const tenMinutes = 600_000;
  expect(areLimitsOld(filled({ limits: null }), NOW)).toBe(true);
  expect(areLimitsOld(filled({}), NOW + tenMinutes)).toBe(false);
  expect(areLimitsOld(filled({}), NOW + tenMinutes + 1)).toBe(true);
  expect(areLimitsOld(filled({ compactedAt: NOW + 1 }), NOW + 1)).toBe(true);
});

test("results: the largest first, without the ones of before, of an agent or with no size", () => {
  const uses = [
    useOf({ id: "before", size: 240_000, endedAt: NOW - 1 }),
    useOf({ id: "small", size: 24_000 }),
    useOf({ id: "of an agent", size: 48_000, agent: "a1" }),
    useOf({ id: "older record" }),
    useOf({ id: "large", size: 38_400, endedAt: NOW + 5 }),
  ];
  const found = resultsSince(uses, NOW).map((result) => [result.use.id, result.tokens]);
  expect(found).toEqual([
    ["large", 16_000],
    ["small", 10_000],
  ]);
});

test("the parts add up to the tokens in use, also when an estimate is over them", () => {
  const results = [{ use: useOf({}), tokens: 142_000 }];
  expect(contextParts(228_000, 31_000, results)).toEqual({ fixed: 31_000, results: 142_000, talk: 55_000 });
  expect(contextParts(100_000, 31_000, results)).toEqual({ fixed: 31_000, results: 69_000, talk: 0 });
  expect(contextParts(20_000, 31_000, results)).toEqual({ fixed: 20_000, results: 0, talk: 0 });
});

test("tokens read in thousands", () => {
  expect([0, 499, 500, 228_400, 999_600, 1_250_000].map(kiloText)).toEqual(["0k", "<1k", "1k", "228k", "1M", "1.3M"]);
});

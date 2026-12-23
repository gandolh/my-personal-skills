import { expect, test } from "claude-code/testing";

import type { World } from "../world/actors";
import { createWorld, step } from "../world/world";
import type { Run } from "./paint";
import { paintScene } from "./paint";
import { AIR, GLASS, PEBBLE, SOIL, SOIL_DARK } from "./scenery";

const NOON = 12;

const MIDNIGHT = 0;

function worldOf(width: number): World {
  const members = ["main", "a1", "a2"].map((id) => ({
    id,
    name: id,
    character: "walker" as const,
    tint: "blue" as const,
    mood: "idle" as const,
    doing: "file" as const,
  }));
  return createWorld(width, members, false);
}

function colorsOf(rows: readonly Run[][]): Set<string> {
  return new Set(rows.flat().flatMap((run) => [run.color, run.background]));
}

test("blocks: a frame after many others is the same as one painted on fresh ground", () => {
  const world = worldOf(60);
  const other = worldOf(40);
  for (let beat = 0; beat < 100; beat += 1) {
    paintScene(world, NOON, null);
    step(world, 200);
    const next = paintScene(world, NOON, null);
    paintScene(other, NOON, null);
    expect(paintScene(world, NOON, null)).toEqual(next);
  }
});

test("blocks: the ground follows the hour", () => {
  const world = worldOf(60);
  const day = colorsOf(paintScene(world, NOON, null));
  const night = colorsOf(paintScene(world, MIDNIGHT, null));
  expect([day.has(AIR.day.moss), day.has(AIR.night.moss)]).toEqual([true, false]);
  expect([night.has(AIR.day.moss), night.has(AIR.night.moss)]).toEqual([false, true]);
});

test("blocks: the ground follows the width, with soil in its last row", () => {
  for (const width of [72, 40, 60, 57]) {
    const last = paintScene(worldOf(width), NOON, null).slice(-1);
    const others = [...colorsOf(last)].filter((color) => !["", GLASS, PEBBLE, SOIL, SOIL_DARK].includes(color));
    expect(others).toEqual([]);
  }
});

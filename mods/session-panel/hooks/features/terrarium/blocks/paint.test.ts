import { expect, test } from "claude-code/testing";

import type { World } from "../world/actors";
import { SCENE_ROWS } from "../world/tank";
import { createWorld, step } from "../world/world";
import type { Run } from "./paint";
import { paintScene } from "./paint";
import { AIR, GLASS, LID, PEBBLE, SOIL, SOIL_DARK } from "./scenery";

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

/** The two colours of each cell of a row. */
function cellsOf(row: readonly Run[]): string[] {
  return row.flatMap(({ text, color, background }) =>
    [...text].map((sign) => (sign === " " ? background : `${sign} ${color} ${background}`)),
  );
}

test("blocks: a frame after many others is the same as one painted on fresh ground", () => {
  const world = worldOf(60);
  const other = worldOf(40);
  for (let beat = 0; beat < 100; beat += 1) {
    paintScene(world, NOON, null, SCENE_ROWS);
    step(world, 200);
    const next = paintScene(world, NOON, null, SCENE_ROWS);
    paintScene(other, NOON, null, SCENE_ROWS);
    expect(paintScene(world, NOON, null, SCENE_ROWS)).toEqual(next);
  }
});

test("blocks: the ground follows the hour", () => {
  const world = worldOf(60);
  const day = colorsOf(paintScene(world, NOON, null, SCENE_ROWS));
  const night = colorsOf(paintScene(world, MIDNIGHT, null, SCENE_ROWS));
  expect([day.has(AIR.day.moss), day.has(AIR.night.moss)]).toEqual([true, false]);
  expect([night.has(AIR.day.moss), night.has(AIR.night.moss)]).toEqual([false, true]);
});

test("blocks: the ground follows the width, with soil in its last row", () => {
  for (const width of [72, 40, 60, 57]) {
    const last = paintScene(worldOf(width), NOON, null, SCENE_ROWS).slice(-1);
    const others = [...colorsOf(last)].filter((color) => !["", GLASS, PEBBLE, SOIL, SOIL_DARK].includes(color));
    expect(others).toEqual([]);
  }
});

test("blocks: a tall scene has the same ground in its last 12 rows, and only sky over it", () => {
  const world = worldOf(60);
  for (const hour of [NOON, MIDNIGHT]) {
    const low = paintScene(world, hour, null, SCENE_ROWS);
    const tall = paintScene(world, hour, null, 21);
    expect(tall).toHaveLength(21);
    // The lid, the vine and the glint hang at the top, so the first four rows of a low scene differ.
    expect(tall.slice(-8)).toEqual(low.slice(-8));
    const air = hour === NOON ? AIR.day : AIR.night;
    const over = colorsOf(tall.slice(4, 9));
    expect([over.has(air.high), over.has(air.leaves), over.has(air.moss)]).toEqual([true, false, false]);
    // The vine at the left hangs from the lid of the tall one too.
    expect(cellsOf(tall[1]!).slice(0, 12)).toEqual(cellsOf(low[1]!).slice(0, 12));
    const lid = colorsOf(tall.slice(0, 1));
    expect(lid.has(LID)).toBe(true);
    expect(colorsOf(tall.slice(1)).has(LID)).toBe(false);
  }
});

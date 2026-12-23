import { expect, test } from "claude-code/testing";

import type { Member, World } from "../world/actors";
import { hash } from "../world/hash";
import { createWorld, step } from "../world/world";
import { lookOf, paintPicture } from "./picture";
import { createView, floorAt, floorFoot, project, wallFoot } from "./view";

const MOODS = ["work", "idle", "wait", "done", "sleep"] as const;

function members(): Member[] {
  return MOODS.map((mood, index) => ({
    id: index === 0 ? "main" : mood,
    name: mood,
    character: "walker",
    tint: "blue",
    mood,
    doing: "file",
  }));
}

/** The pictures of 1.9.0, whose height was always 12 rows: columns, hour, and the hash of the pixels. */
const BEFORE = [
  [40, 3, 832306743],
  [40, 12, 1994653450],
  [40, 19, 2554379319],
  [44, 3, 977647812],
  [44, 12, 3665765834],
  [44, 19, 814493315],
  [72, 3, 3553066400],
  [72, 12, 2330417491],
  [72, 19, 1858319831],
] as const;

function played(width: number): World {
  const world = createWorld(width, members(), false);
  for (let beat = 0; beat < 40; beat += 1) {
    step(world, 150);
  }
  return world;
}

test("height: at 12 rows the picture is the one of before, pixel for pixel", () => {
  for (const [width, hour, pixels] of BEFORE) {
    const { frame } = paintPicture(null, played(width), hour, 12);
    expect([width, hour, hash(String(frame.data))]).toEqual([width, hour, pixels]);
  }
});

test("height: what is added is shared by the sky and the floor", () => {
  // 21 rows are 168 pixels, 72 more than 12 rows. The floor is laid out in 96 + 36 of them.
  const low = createView(44, 12);
  const tall = createView(44, 21);
  expect([wallFoot(low), floorFoot(low)]).toEqual([38, 86]);
  expect([tall.height, wallFoot(tall), floorFoot(tall)]).toEqual([168, 89, 155]);
  for (const depth of [0, 0.5, 1]) {
    const { x, y } = project(tall, 0.25, depth);
    const back = floorAt(tall, x, y);
    expect(Math.abs(back.across - 0.25)).toBeLessThan(0.01);
    expect(Math.abs(back.depth - depth)).toBeLessThan(0.02);
  }
});

test("height: another height paints another picture, and the look says so", () => {
  const world = played(44);
  const low = paintPicture(null, world, 12, 12);
  const tall = paintPicture(low, world, 12, 21);
  expect(tall).not.toBe(low);
  expect([tall.frame.width, tall.frame.height]).toEqual([176, 168]);
  expect(paintPicture(tall, world, 12, 21)).toBe(tall);
  expect(lookOf(world, 12, 21)).not.toBe(lookOf(world, 12, 12));
});

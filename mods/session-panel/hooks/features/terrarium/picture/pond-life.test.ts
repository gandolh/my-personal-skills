import { expect, test } from "claude-code/testing";

import { createWorld } from "../world/world";
import type { Sky } from "./light";
import { flyersOf } from "./pond-life";
import { createView } from "./view";

const COLUMNS = 60;

/** At which moments of a minute, seen eight times a second, the flyers look different from the moment before. */
function changes(sky: Sky): number[] {
  const view = createView(COLUMNS, 12);
  const world = createWorld(COLUMNS, [], false);
  let last = JSON.stringify(flyersOf(view, world, sky));
  const found: number[] = [];
  for (world.now = 125; world.now <= 60_000; world.now += 125) {
    const next = JSON.stringify(flyersOf(view, world, sky));
    if (next !== last) {
      found.push(world.now);
    }
    last = next;
  }
  return found;
}

test("flyers: the butterfly moves on the half second, and beats its wings on the second", () => {
  const moments = changes("day");
  expect(moments.filter((at) => at % 500 !== 0)).toEqual([]);
  expect(moments.filter((at) => at % 1000 === 0)).toHaveLength(60);
  expect(moments.length).toBeGreaterThan(80);
});

test("flyers: the fireflies move and shine on the second", () => {
  const moments = changes("night");
  expect(moments.filter((at) => at % 1000 !== 0)).toEqual([]);
  expect(moments).toHaveLength(60);
});

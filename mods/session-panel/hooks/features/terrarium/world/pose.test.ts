import { expect, test } from "claude-code/testing";

import { TICK_MS } from "../show";
import { poseOf } from "./pose";
import { createWorld, setCast, step } from "./world";

test("pose: the legs of somebody who runs change with every second frame", () => {
  const main = { id: "main", name: "main", character: "walker", tint: "blue", mood: "work", doing: "file" } as const;
  const world = createWorld(72, [main], false);
  setCast(world, [main, { ...main, id: "a1" }]);
  // It hops for its first 600 ms, and the run takes 4800.
  while (world.now < 750) {
    step(world, TICK_MS);
  }
  const frames: string[] = [];
  while (world.now < 4500) {
    step(world, TICK_MS);
    frames.push(poseOf(world, world.actors[1]!).frame);
  }
  const changes = frames.flatMap((frame, index) => (index > 0 && frame !== frames[index - 1] ? [index] : []));
  expect(new Set(frames)).toEqual(new Set(["step1", "step2"]));
  expect(new Set(changes.slice(1).map((at, index) => at - changes[index]!))).toEqual(new Set([2]));
});

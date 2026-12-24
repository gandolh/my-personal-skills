import { expect, test } from "claude-code/testing";

import { TICK_MS } from "../show";
import { faceOf } from "../picture/people";
import { poseOf } from "./pose";
import { comeOnto, createWorld, setCast, step } from "./world";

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

for (const mood of ["work", "wait", "ask", "done", "fail", "idle", "sleep"] as const) {
  test(`pose: somebody who has the mood ${mood} is glad under a heart for two seconds, and then as before`, () => {
    const main = { id: "main", name: "main", character: "walker", tint: "blue", mood, doing: "file" } as const;
    const world = createWorld(72, [main], false);
    const actor = world.actors[0]!;
    step(world, 5000);
    const look = () => {
      const pose = poseOf(world, actor);
      return { mark: pose.mark, face: faceOf(actor, pose) };
    };
    const before = look();
    expect(before.mark).not.toBe("heart");
    const place = { x: actor.x, y: actor.y, act: actor.act, seat: actor.seat };
    expect([0, 100, 200].map((at) => comeOnto(world, actor, at))).toEqual([false, false, true]);
    expect(look()).toEqual({ mark: "heart", face: "happy" });
    expect({ x: actor.x, y: actor.y, act: actor.act, seat: actor.seat }).toEqual(place);
    world.isStill = true;
    expect(look().mark).not.toBe("heart");
    world.isStill = false;
    world.now += 1999;
    expect(look().mark).toBe("heart");
    world.now += 1;
    expect(look().mark).not.toBe("heart");
  });
}

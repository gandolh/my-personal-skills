import type { Actor, Desk, World } from "./actors";
import { DROP_MS, HOP_MS, isAt, isSociable, PET_MS } from "./actors";
import type { FrameName, MarkName } from "./art";
import { stationSpot } from "./tank";

type Pose = {
  frame: FrameName;
  mark: MarkName | null;
  lift: number;
};

const DROP_HEIGHT = 16;

const HOP_HEIGHT = 2;

/** Two beats of the scene, so the legs move in time with the body. */
const STEP_MS = 300;

const THINK_MS = 600;

const NAP_MS = 1000;

const TYPE_MS = 500;

const BLINK_EVERY_MS = 3400;

const BLINK_MS = 200;

export function deskDrop(world: World, desk: Desk): number {
  const part = (world.now - desk.bornAt) / DROP_MS;
  if (part >= 1 || world.isStill) {
    return 0;
  }
  return Math.round(DROP_HEIGHT * (1 - part * part));
}

export function poseOf(world: World, actor: Actor): Pose {
  const clock = world.now + actor.phase;
  return {
    ...bodyOf(world, actor, clock),
    mark: markOf(world, actor, clock),
  };
}

export function isSeated(actor: Actor): boolean {
  return actor.mood === "work" && actor.seat >= 0 && isAt(actor, stationSpot(actor.seat));
}

export function isGlad(world: World, actor: Actor): boolean {
  return !world.isStill && world.now - actor.petAt < PET_MS;
}

function bodyOf(world: World, actor: Actor, clock: number): { frame: FrameName; lift: number } {
  if (actor.mood === "fail") {
    return { frame: "squash", lift: 0 };
  }
  if (world.isStill) {
    return { frame: actor.mood === "sleep" ? "shut" : "stand", lift: 0 };
  }
  const hop = hopHeight(world, actor);
  if (hop > 0) {
    return { frame: "step2", lift: hop };
  }
  if (actor.isWalking) {
    return stride(actor, clock);
  }
  if (actor.mood === "sleep") {
    return { frame: isGlad(world, actor) ? "stand" : "shut", lift: 0 };
  }
  if (isSeated(actor)) {
    return typing(actor, clock);
  }
  return { frame: isBlink(clock) ? "shut" : "stand", lift: 0 };
}

function stride(actor: Actor, clock: number): { frame: FrameName; lift: number } {
  const beat = Math.floor(clock / STEP_MS) % 2;
  if (actor.character === "hopper") {
    return beat === 0 ? { frame: "step1", lift: 0 } : { frame: "step2", lift: 1 };
  }
  if (actor.character === "flyer") {
    return { frame: beat === 0 ? "step1" : "step2", lift: 1 };
  }
  return { frame: beat === 0 ? "step1" : "step2", lift: 0 };
}

function typing(actor: Actor, clock: number): { frame: FrameName; lift: number } {
  const burst = Math.floor(clock / (TYPE_MS * 8)) % 3;
  const beat = Math.floor(clock / TYPE_MS) % 2;
  if (burst === 2 || beat === 0) {
    return { frame: isBlink(clock) ? "shut" : "stand", lift: 0 };
  }
  return { frame: actor.character === "hopper" ? "step1" : "stand", lift: 1 };
}

function isBlink(clock: number): boolean {
  return clock % BLINK_EVERY_MS < BLINK_MS;
}

function hopHeight(world: World, actor: Actor): number {
  const part = (world.now - actor.hopAt) / HOP_MS;
  if (part >= 1) {
    return 0;
  }
  return Math.round(HOP_HEIGHT * Math.sin(Math.PI * part));
}

function markOf(world: World, actor: Actor, clock: number): MarkName | null {
  if (isGlad(world, actor) || (actor.act.kind === "meet" && isSociable(actor))) {
    return "heart";
  }
  switch (actor.mood) {
    case "wait":
      return "alert";
    case "ask":
      return "ask";
    case "done":
      return "check";
    case "fail":
      return "error";
    case "sleep":
      return cycle(world, ["sleep1", "sleep2"], clock, NAP_MS);
    case "work":
      return thought(world, actor, clock);
    case "idle":
      return null;
    default: {
      const _exhaustive: never = actor.mood;
      return null;
    }
  }
}

function thought(world: World, actor: Actor, clock: number): MarkName | null {
  if (isSeated(actor) && actor.doing !== "think") {
    return null;
  }
  return cycle(world, ["think1", "think2", "think3"], clock, THINK_MS);
}

function cycle(world: World, marks: readonly MarkName[], clock: number, every: number): MarkName | null {
  if (world.isStill) {
    return marks[marks.length - 1] ?? null;
  }
  return marks[Math.floor(clock / every) % marks.length] ?? null;
}

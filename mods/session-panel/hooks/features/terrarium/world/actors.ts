import type { Character, Tint } from "./art";
import { SPRITE_WIDTH } from "./art";
import type { Spot } from "./tank";
import { LEFT } from "./tank";

export type Mood = "work" | "wait" | "ask" | "done" | "fail" | "idle" | "sleep";

export type Doing = "file" | "command" | "net" | "think";

export type Member = {
  id: string;
  name: string;
  character: Character;
  tint: Tint;
  mood: Mood;
  doing: Doing;
};

export type Act =
  { kind: "pause"; until: number } | { kind: "walk"; to: Spot; speed: number } | { kind: "meet"; until: number };

export type Actor = Member & {
  x: number;
  y: number;
  isWalking: boolean;
  facing: 1 | -1;
  act: Act;
  seat: number;
  hopAt: number;
  phase: number;
  isLeaving: boolean;
};

type Ball = {
  x: number;
  y: number;
  lift: number;
  speed: number;
  rise: number;
};

export type World = {
  width: number;
  now: number;
  actors: Actor[];
  ball: Ball;
  seed: number;
  meetings: Record<string, number>;
  isStill: boolean;
  desks: Desk[];
};

export type Desk = { bornAt: number };

export const MAIN = "main";

export const DROP_MS = 360;

export const HOP_MS = 600;

export function sleepsInBed(world: World, actor: Actor): boolean {
  return world.actors.find((entry) => entry.mood === "sleep") === actor;
}

export function isAt(actor: Actor, spot: Spot): boolean {
  return Math.abs(actor.x - spot.x) < 1 && Math.abs(actor.y - spot.y) < 1;
}

export function isSociable(actor: Actor): boolean {
  return (actor.mood === "idle" || actor.mood === "done") && !actor.isLeaving;
}

export function rightmost(world: World): number {
  return Math.max(LEFT, world.width - SPRITE_WIDTH - 1);
}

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
  | { kind: "pause"; until: number }
  | { kind: "walk"; to: Spot; speed: number; isCalled?: true }
  | { kind: "meet"; until: number };

export type Actor = Member & {
  x: number;
  y: number;
  isWalking: boolean;
  facing: 1 | -1;
  act: Act;
  seat: number;
  hopAt: number;
  /** When it was petted last, on the clock of the world. */
  petAt: number;
  /** When the pointer came onto it, the last three times. */
  comings: readonly number[];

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
  /** The one the pointer is on, who stands still; empty for nobody. */
  heldId: string;
  desks: Desk[];
};

export type Desk = { bornAt: number };

/** Who the pointer is on, and the cells of the scene that character stands in. */
export type Card = {
  id: string;
  name: string;
  /** The first column of the character. */
  left: number;
  /** The row over its head. */
  top: number;
};

export const MAIN = "main";

export const DROP_MS = 360;

export const HOP_MS = 600;

/** How long somebody who was petted is glad. */
export const PET_MS = 2000;

/** What a press or the pointer on somebody gives a scene that rests. */
export const WAKE_MS = 5000;

/** Nothing tells that the pointer left the pane from a card, so without a word for this long the card goes. */
export const CARD_MS = 3000;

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

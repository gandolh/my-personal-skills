import type { Act, Actor, World } from "./actors";
import { isSociable, rightmost, sleepsInBed, WAKE_MS } from "./actors";
import { SPRITE_WIDTH } from "./art";
import type { Spot } from "./tank";
import { BACK, bedSpot, doorSpot, FRONT, isInPond, LEFT, stationSpot, stationsRight } from "./tank";

const ROAM_WIDTH = 16;

const WANDER_SPEED = 5;

const ENTER_SPEED = 12;

const PACE_SPEED = 2.5;

const NUDGE_MS = 2600;

const MEET_MS = 2600;

const MEET_ACROSS = 8;

const MEET_DEPTH = 2;

const MEET_AGAIN_MS = 40_000;

const VISIT_GAP = 7;

const SPOT_TRIES = 6;

const KICK_SPEED = 14;

const KICK_RISE = 14;

const GRAVITY = 60;

const FRICTION = 8;

const BALL_REACH = 2;

/** Who is called is there within this, from however far. */
const CALL_S = 4;

/** To which side of the pointer the ball lies; 0 where the pointer is beside it. */
export type BallSide = 1 | -1 | 0;

export function move(world: World, actor: Actor, seconds: number): void {
  actor.isWalking = actor.id !== world.heldId && walk(world, actor, seconds);
}

function walk(world: World, actor: Actor, seconds: number): boolean {
  if (actor.isLeaving) {
    return goTo(actor, doorSpot(world.width), ENTER_SPEED * seconds);
  }
  if (actor.seat >= 0) {
    return goTo(actor, stationSpot(actor.seat), ENTER_SPEED * seconds);
  }
  if (actor.mood === "wait" || actor.mood === "ask") {
    if (world.now - actor.hopAt > NUDGE_MS) {
      actor.hopAt = world.now;
    }
    return false;
  }
  if (actor.mood === "fail") {
    return false;
  }
  if (actor.mood === "sleep") {
    return sleepsInBed(world, actor) && goTo(actor, bedSpot(world.width), WANDER_SPEED * seconds);
  }
  return wander(world, actor, seconds);
}

function goTo(actor: Actor, to: Spot, distance: number): boolean {
  const across = to.x - actor.x;
  const deep = to.y - actor.y;
  const away = Math.hypot(across, deep);
  if (away <= distance) {
    if (away > 0) {
      actor.facing = 1;
    }
    actor.x = to.x;
    actor.y = to.y;
    return false;
  }
  if (Math.abs(across) >= 1) {
    actor.facing = across > 0 ? 1 : -1;
  }
  actor.x += (across / away) * distance;
  actor.y += (deep / away) * distance;
  return true;
}

function wander(world: World, actor: Actor, seconds: number): boolean {
  const { act } = actor;
  if (act.kind === "walk") {
    const { facing } = actor;
    if (goTo(actor, act.to, act.speed * seconds)) {
      return true;
    }
    actor.facing = facing;
    actor.act = act.isCalled ? { kind: "pause", until: world.now + WAKE_MS } : pause(world);
    return false;
  }
  if (world.now >= act.until) {
    actor.act = nextAct(world, actor);
  }
  return false;
}

function nextAct(world: World, actor: Actor): Act {
  const chance = random(world);
  if (chance < 0.15) {
    actor.hopAt = world.now;
    return pause(world);
  }
  if (chance < 0.3) {
    return pause(world);
  }
  if (actor.mood === "work") {
    return { kind: "walk", to: freeSpot(world), speed: PACE_SPEED };
  }
  if (chance < 0.45) {
    return { kind: "walk", to: ballSide(world, actor), speed: WANDER_SPEED };
  }
  if (chance < 0.65) {
    return { kind: "walk", to: friendSide(world, actor), speed: WANDER_SPEED };
  }
  return { kind: "walk", to: freeSpot(world), speed: WANDER_SPEED };
}

function ballSide(world: World, actor: Actor): Spot {
  const beyond = actor.x < world.ball.x ? 1 : -SPRITE_WIDTH;
  return { x: inside(world, world.ball.x + beyond), y: world.ball.y };
}

function friendSide(world: World, actor: Actor): Spot {
  const friends = world.actors.filter((other) => other !== actor && isSociable(other));
  const friend = friends[Math.floor(random(world) * friends.length)];
  if (friend === undefined) {
    return freeSpot(world);
  }
  const gap = actor.x < friend.x ? -VISIT_GAP : VISIT_GAP;
  return { x: inside(world, friend.x + gap), y: friend.y };
}

function freeSpot(world: World): Spot {
  let spot = randomSpot(world);
  for (let tries = 0; tries < SPOT_TRIES; tries += 1) {
    if (!isInPond(world.width, spot)) {
      return spot;
    }
    spot = randomSpot(world);
  }
  return spot;
}

function randomSpot(world: World): Spot {
  const left = roamLeft(world);
  return {
    x: left + random(world) * (rightmost(world) - left),
    y: BACK + 1 + Math.floor(random(world) * (FRONT - BACK)),
  };
}

function roamLeft(world: World): number {
  const free = stationsRight(world.desks.length);
  const hasRoom = world.width - free >= ROAM_WIDTH;
  if (hasRoom && world.actors.some((actor) => actor.seat >= 0)) {
    return free;
  }
  return LEFT;
}

function inside(world: World, x: number): number {
  return Math.min(rightmost(world), Math.max(roamLeft(world), x));
}

function pause(world: World): Act {
  return { kind: "pause", until: world.now + 2000 + random(world) * 8000 };
}

export function meet(world: World): void {
  const free = world.actors.filter(isSociable);
  for (const [index, a] of free.entries()) {
    for (const b of free.slice(index + 1)) {
      if (a.act.kind === "meet" || b.act.kind === "meet") {
        continue;
      }
      const pair = [a.id, b.id].sort().join(" ");
      const isNear =
        Math.abs(a.x - b.x) >= SPRITE_WIDTH - 1 &&
        Math.abs(a.x - b.x) <= MEET_ACROSS &&
        Math.abs(a.y - b.y) <= MEET_DEPTH;
      if (!isNear || (world.meetings[pair] ?? 0) > world.now) {
        continue;
      }
      world.meetings[pair] = world.now + MEET_AGAIN_MS;
      const until = world.now + MEET_MS;
      a.act = { kind: "meet", until };
      b.act = { kind: "meet", until };
      a.facing = b.x >= a.x ? 1 : -1;
      b.facing = a.facing === 1 ? -1 : 1;
    }
  }
}

/** A press beside everybody: the ball rolls away from it, or somebody comes to the place on the floor. Says whether anything moves. */
export function pressGround(world: World, ball: BallSide, place: Spot | null): boolean {
  if (world.isStill) {
    return false;
  }
  if (ball !== 0) {
    kick(world, ball);
    return true;
  }
  return place !== null && callOver(world, place);
}

/** The nearest one with nothing to do comes, and stays until the scene rests again. */
function callOver(world: World, place: Spot): boolean {
  const to = { x: inside(world, place.x), y: Math.min(FRONT, Math.max(BACK + 1, place.y)) };
  const away = (actor: Actor) => Math.hypot(actor.x - to.x, actor.y - to.y);
  const [nearest] = world.actors.filter(isSociable).sort((a, b) => away(a) - away(b));
  if (nearest === undefined) {
    return false;
  }
  nearest.act = { kind: "walk", to, speed: Math.max(WANDER_SPEED, away(nearest) / CALL_S), isCalled: true };
  nearest.isWalking = true;
  return true;
}

function kick(world: World, side: 1 | -1): void {
  world.ball.speed = side * (KICK_SPEED + random(world) * KICK_SPEED);
  world.ball.rise = KICK_RISE;
}

export function roll(world: World, seconds: number): void {
  const { ball } = world;
  for (const actor of world.actors) {
    if (actor.act.kind !== "walk" || !isSociable(actor)) {
      continue;
    }
    const front = actor.x + (actor.facing === 1 ? SPRITE_WIDTH - 1 : 0);
    const isClose = Math.abs(front - ball.x) < BALL_REACH && Math.abs(actor.y - ball.y) < 1.5;
    if (isClose && Math.abs(ball.speed) < 2) {
      kick(world, actor.facing);
    }
  }
  if (ball.speed === 0 && ball.lift === 0) {
    return;
  }
  ball.x += ball.speed * seconds;
  if (ball.x < LEFT || ball.x > world.width - 4) {
    ball.x = Math.min(world.width - 4, Math.max(LEFT, ball.x));
    ball.speed = -ball.speed * 0.7;
  }
  ball.lift = Math.max(0, ball.lift + ball.rise * seconds);
  ball.rise = ball.lift === 0 ? 0 : ball.rise - GRAVITY * seconds;
  const slower = Math.abs(ball.speed) - FRICTION * seconds;
  ball.speed = slower <= 1 ? 0 : Math.sign(ball.speed) * slower;
}

export function random(world: World): number {
  world.seed = (world.seed + 0x6d2b79f5) | 0;
  let value = Math.imul(world.seed ^ (world.seed >>> 15), 1 | world.seed);
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

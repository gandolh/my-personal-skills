import type { Actor, Member, World } from "./actors";
import { DROP_MS, HOP_MS, isAt, MAIN, PET_MS, rightmost, sleepsInBed } from "./actors";
import { SPRITE_WIDTH } from "./art";
import type { BallSide } from "./moves";
import { meet, move, random, roll } from "./moves";
import { isSeated } from "./pose";
import { BACK, bedSpot, doorSpot, FRONT, LEFT, stationLimit, stationSpot } from "./tank";

const COLUMNS_EACH = 8;

const MIN_CAST = 2;

const COMINGS = 3;

const COMINGS_MS = 2000;

export function createWorld(width: number, members: readonly Member[], isStill: boolean): World {
  const world: World = {
    width,
    now: 0,
    actors: [],
    ball: { x: width - 14, y: FRONT - 3, lift: 0, speed: 0, rise: 0 },
    seed: 7,
    meetings: {},
    isStill,
    heldId: "",
    desks: [],
  };
  world.actors = members.map((member) => newActor(world, member));
  assignSeats(world);
  for (const desk of world.desks) {
    desk.bornAt = -DROP_MS;
  }
  placeAll(world);
  return world;
}

export function castLimit(width: number): number {
  return Math.max(MIN_CAST, Math.floor(width / COLUMNS_EACH));
}

export function setCast(world: World, members: readonly Member[]): void {
  const wanted = new Map(members.map((member) => [member.id, member]));
  for (const actor of world.actors) {
    const member = wanted.get(actor.id);
    if (member === undefined) {
      actor.isLeaving = true;
      actor.seat = -1;
      continue;
    }
    actor.isLeaving = false;
    changeMood(world, actor, member);
  }
  const known = new Set(world.actors.map((actor) => actor.id));
  for (const member of members) {
    if (!known.has(member.id)) {
      world.actors.push(newActor(world, member));
    }
  }
  assignSeats(world);
}

export function resize(world: World, width: number): void {
  if (world.width === width) {
    return;
  }
  world.width = width;
  world.ball.x = Math.min(world.ball.x, width - 4);
  assignSeats(world);
  for (const actor of world.actors) {
    actor.x = Math.min(actor.x, rightmost(world));
    actor.act = { kind: "pause", until: world.now };
  }
}

export function step(world: World, ms: number): void {
  if (world.isStill) {
    settle(world);
    return;
  }
  world.now += ms;
  const seconds = ms / 1000;
  for (const actor of world.actors) {
    move(world, actor, seconds);
  }
  world.actors = world.actors.filter((actor) => !actor.isLeaving || !isAt(actor, doorSpot(world.width)));
  meet(world);
  roll(world, seconds);
}

/** Something changes place, or a heart waits for its first frame, so the scene needs its quicker beat. */
export function isMoving(world: World): boolean {
  const { ball, now } = world;
  return (
    ball.speed !== 0 ||
    ball.lift > 0 ||
    world.desks.some((desk) => now - desk.bornAt < DROP_MS) ||
    world.actors.some((actor) => actor.isWalking || now - actor.hopAt < HOP_MS || now === actor.petAt)
  );
}

export function isWorking(world: World): boolean {
  return world.actors.some((actor) => actor.mood === "work");
}

export function poke(world: World, id: string): void {
  const actor = world.actors.find((entry) => entry.id === id);
  if (actor !== undefined && !world.isStill) {
    actor.hopAt = world.now;
  }
}

/** The pointer came onto somebody. The third time in two seconds is a pat, and the answer says so. `at` is any clock that only goes up. */
export function comeOnto(world: World, actor: Actor, at: number): boolean {
  if (world.isStill) {
    return false;
  }
  actor.comings = [...actor.comings, at].slice(-COMINGS);
  const [first = at] = actor.comings;
  if (actor.comings.length < COMINGS || at - first > COMINGS_MS) {
    return false;
  }
  actor.petAt = world.now;
  return true;
}

export function actorAt(world: World, x: number, y: number): Actor | undefined {
  return [...world.actors]
    .sort((a, b) => b.y - a.y)
    .find(
      (actor) => x >= actor.x - 1 && x <= actor.x + SPRITE_WIDTH && y >= actor.y - SPRITE_WIDTH && y <= actor.y + 1,
    );
}

/** Where the ball is from a place in the scene of block characters. It is two wide and two high, and one more at each side counts. */
export function ballAt(world: World, x: number, y: number): BallSide {
  const { ball } = world;
  const left = Math.round(ball.x);
  const foot = Math.round(ball.y) - Math.round(ball.lift);
  if (x < left - 1 || x > left + 2 || y > foot + 1 || y < foot - 3) {
    return 0;
  }
  return x <= left ? 1 : -1;
}

function newActor(world: World, member: Member): Actor {
  return {
    ...member,
    ...doorSpot(world.width),
    isWalking: false,
    facing: -1,
    act: { kind: "pause", until: world.now },
    seat: -1,
    hopAt: world.now === 0 ? -HOP_MS : world.now,
    petAt: -PET_MS,
    comings: [],
    phase: Math.floor(random(world) * 1000),
    isLeaving: false,
  };
}

function placeAll(world: World): void {
  let right = bedSpot(world.width).x - SPRITE_WIDTH - 1;
  for (const [index, actor] of world.actors.entries()) {
    actor.facing = 1;
    if (actor.seat >= 0) {
      Object.assign(actor, stationSpot(actor.seat));
      continue;
    }
    if (actor.mood === "sleep" && sleepsInBed(world, actor)) {
      Object.assign(actor, bedSpot(world.width));
      continue;
    }
    actor.x = Math.max(LEFT, right);
    actor.y = index % 2 === 0 ? FRONT - 1 : BACK + 2;
    right -= SPRITE_WIDTH + 1;
  }
}

function changeMood(world: World, actor: Actor, member: Member): void {
  const before = actor.mood;
  Object.assign(actor, member);
  if (before === member.mood) {
    return;
  }
  actor.act = { kind: "pause", until: world.now + 600 };
  if (member.mood !== "work") {
    actor.seat = -1;
  }
  if (member.mood === "done") {
    for (const other of world.actors) {
      if (other.mood !== "sleep" && !isSeated(other)) {
        other.hopAt = world.now;
      }
    }
  }
}

function assignSeats(world: World): void {
  const limit = stationLimit(world.width);
  const workers = world.actors
    .filter((actor) => actor.mood === "work" && !actor.isLeaving)
    .sort((a, b) => Number(a.id === MAIN) - Number(b.id === MAIN));
  const boss = workers.find((actor) => actor.id === MAIN);
  if (boss !== undefined && workers.length > limit) {
    boss.seat = -1;
  }
  const taken = new Set<number>();
  for (const actor of workers) {
    if (actor.seat >= limit) {
      actor.seat = -1;
    }
    if (actor.seat >= 0) {
      taken.add(actor.seat);
    }
  }
  for (const actor of workers) {
    const free = firstFree(taken, limit);
    if (actor.seat < 0 && free >= 0) {
      actor.seat = free;
      taken.add(free);
    }
  }
  setDesks(world, Math.max(Math.min(1, limit), ...[...taken].map((seat) => seat + 1)));
}

function setDesks(world: World, count: number): void {
  world.desks = Array.from({ length: count }, (_, index) => world.desks[index] ?? { bornAt: world.now });
}

function firstFree(taken: ReadonlySet<number>, count: number): number {
  for (let index = 0; index < count; index += 1) {
    if (!taken.has(index)) {
      return index;
    }
  }
  return -1;
}

function settle(world: World): void {
  world.actors = world.actors.filter((actor) => !actor.isLeaving);
  placeAll(world);
}

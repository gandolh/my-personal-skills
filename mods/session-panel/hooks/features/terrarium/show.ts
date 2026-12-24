import type { EngineInterface, Timer } from "claude-code";

import type { CellSize } from "../../common/session";
import { redrawPane } from "../../pane/pane.service";
import { actorNear, ballNear, floorNear, placeOf, lookOf, paintPicture } from "./picture/picture";
import type { Picture } from "./picture/sprites";
import type { Tile, Tiles } from "./picture/tiles";
import { changedTiles, createTiles } from "./picture/tiles";
import type { Card, Member, World } from "./world/actors";
import { CARD_MS, WAKE_MS } from "./world/actors";
import { pressGround } from "./world/moves";
import { comeOnto, createWorld, isMoving, isWorking, poke, resize, setCast, step } from "./world/world";

export type SceneWish = {
  members: readonly Member[];
  columns: number;
  rows: number;
  now: number;
  cell: CellSize | undefined;
  isAway: boolean;
};

type SceneView = {
  rows: readonly (readonly Tile[])[];
  card: Card | null;
};

type Show = {
  world: World;
  rows: number;
  cast: string;
  picture: Picture | null;
  look: string;
  hour: number;
  cell: CellSize;
  hovered: string;
  tiles: Tiles | null;
  isAway: boolean;
  /** Another tab shows. The picture is kept, and the world is not. */
  isClosed: boolean;
  /** How long nothing new happened. */
  quietMs: number;
  /** How long the pointer said nothing, counted from the first beat after its last word: before that it is below 0. */
  pointedMs: number;
};

/** The scene of block characters plays in the drawing thread. It says who it has under the pointer, and hears of a press. */
type BlockScene = { card: Card | null; poke: Poke };

/** `count` goes up with each press, so two on one character are two. */
export type Poke = { id: string; count: number };

type Pointed = { open: string; isChanged: boolean };

/** `presses` counts up: only the newest message of a screen frame arrives. */
type Point = { across: number; down: number; presses: number };

/** The beat while somebody walks. */
export const TICK_MS = 150;

/** The beat while everybody sits or stands: typing is all that shows. */
const CALM_TICK_MS = 500;

/** Between two beats the session gets at least this long for its own work. */
const MIN_WAIT_MS = 40;

/** With nobody at work the scene plays this long, then stands still. */
export const PLAY_MS = 60_000;

const DEFAULT_CELL: CellSize = { width: 8, height: 16 };

const MIN_CELL = 6;

const MAX_CELL = 12;

const DRAWS_ALT = /\balt\b/;

let show: Show | null = null;

let blocks: BlockScene = { card: null, poke: { id: "", count: 0 } };

let timer: Timer | null = null;

let isRefused = false;

let isStill = false;

/** Something just began. The next beat can be half a second away, and a hop is over by then. */
let isHurried = false;

let presses = 0;

export function canShowPictures(): boolean {
  return !isRefused;
}

export function forgetShow(): void {
  show = null;
  isRefused = false;
  stopPlaying();
}

/** Another tab is drawn. The clock stops, and the scene starts with everybody in place when its tab opens again. */
export function closeShow(): void {
  if (show !== null) {
    show.isClosed = true;
  }
  blocks = { ...blocks, card: null };
  presses = 0;
  stopPlaying();
}

function stopPlaying(): void {
  timer?.cancel();
  timer = null;
  isHurried = false;
}

export function viewScene(wish: SceneWish): SceneView {
  const cell = fittedCell(wish.cell);
  const cast = JSON.stringify(wish.members);
  const hour = new Date(wish.now).getHours();
  const open = show === null || show.isClosed ? null : show;
  const world = open?.world ?? createWorld(wish.columns, wish.members, isStill);
  const isNewCast = open?.cast !== cast;
  if (open !== null && isNewCast) {
    setCast(world, wish.members);
  }
  resize(world, wish.columns);
  const isNew =
    show === null ||
    isNewCast ||
    show.hour !== hour ||
    show.cell.width !== cell.width ||
    show.cell.height !== cell.height ||
    show.picture?.view.columns !== wish.columns ||
    show.picture.view.rows !== wish.rows;
  show = {
    picture: show?.picture ?? null,
    look: show?.look ?? "",
    hovered: open?.hovered ?? "",
    tiles: isNew && !isSameCell(show, cell) ? null : (show?.tiles ?? null),
    world,
    rows: wish.rows,
    cast,
    hour,
    cell,
    isAway: wish.isAway,
    isClosed: false,
    quietMs: isNewCast ? 0 : (open?.quietMs ?? 0),
    pointedMs: open?.pointedMs ?? 0,
  };
  if (isNew) {
    paint(show);
  }
  return { rows: show.tiles?.rows ?? [], card: cardOf(show) };
}

/** What the pane draws over the scene of block characters, and tells it. */
export function viewBlocks(): BlockScene {
  return blocks;
}

/** Starts the scene's clock where something can move. Each beat asks for the next. */
export function playOn($: EngineInterface, requestId: string): void {
  if (isHurried) {
    stopPlaying();
  }
  if (timer === null) {
    askForBeat($, requestId, performance.now());
  }
}

/** What the last beat took comes off the wait, and the world moves by the time that passed. */
function askForBeat($: EngineInterface, requestId: string, lastAt: number): void {
  if (!isPlaying()) {
    return;
  }
  const askedAt = performance.now();
  const spent = askedAt - lastAt;
  const beat = show !== null && isMoving(show.world) ? TICK_MS : CALM_TICK_MS;
  const wait = Math.max(MIN_WAIT_MS, beat - spent);
  const own = $.clock.after(wait, () => {
    const now = performance.now();
    // A timer can come late and never early, so the wait is the least that passed.
    const passed = spent + Math.max(wait, now - askedAt);
    void playScene($, requestId, passed)
      .catch(() => undefined)
      .then(() => {
        if (timer === own) {
          timer = null;
          askForBeat($, requestId, now);
        }
      });
  });
  timer = own;
}

function isPlaying(): boolean {
  if (show === null || show.isClosed || isRefused) {
    return false;
  }
  if (show.hovered !== "") {
    return true;
  }
  if (isStill || show.isAway) {
    return false;
  }
  return show.quietMs < PLAY_MS || isWorking(show.world);
}

async function playScene($: EngineInterface, requestId: string, ms: number): Promise<void> {
  if (show === null || !isPlaying()) {
    return;
  }
  show.quietMs += ms;
  show.pointedMs = show.pointedMs < 0 ? 0 : show.pointedMs + ms;
  const isCardOver = show.hovered !== "" && show.pointedMs >= CARD_MS;
  if (isCardOver) {
    hold(show, "");
  }
  step(show.world, ms);
  const answers = await Promise.all(paint(show).map(({ key, png }) => $.ui.blit({ requestId, key, source: { png } })));
  if (answers.some(({ deny }) => deny !== undefined)) {
    stopPlaying();
  }
  isRefused = isRefused || answers.some(isRefusal);
  if (isRefused || isCardOver) {
    await redrawPane($);
  }
}

/** Somebody was pressed on the card: a hop, and a scene that plays for a while. `playOn` starts its clock. */
export function nudge(id: string): void {
  if (isRefused) {
    blocks = { ...blocks, poke: { id, count: blocks.poke.count + 1 } };
  } else if (show !== null) {
    poke(show.world, id);
    wake(show);
    isHurried = true;
  }
}

function wake(current: Show): void {
  current.quietMs = Math.min(current.quietMs, PLAY_MS - WAKE_MS);
  current.pointedMs = -1;
}

/** Who the pointer is on stands still under the card. */
function hold(current: Show, id: string): void {
  current.hovered = id;
  current.world.heldId = id;
}

/** What the program over the scene says of the pointer, or the scene of block characters itself. */
export function pointAt(data: unknown): Pointed {
  const nothing = { open: "", isChanged: false };
  if (typeof data !== "object" || data === null) {
    return nothing;
  }
  if ("card" in data) {
    const { card, open } = data as { card: Card | null; open?: string };
    const isChanged = JSON.stringify(card) !== JSON.stringify(blocks.card);
    blocks = { ...blocks, card };
    return { open: open ?? "", isChanged };
  }
  if (show === null || show.isClosed) {
    return nothing;
  }
  if ("still" in data) {
    isStill = data.still === true;
    show.world.isStill = isStill;
    return nothing;
  }
  if (!("point" in data)) {
    return nothing;
  }
  const point = pointOf(data.point);
  if (point === null) {
    // The pointer left the scene. It does so as well when the card comes up under it, so this says nothing.
    return nothing;
  }
  const { world, rows } = show;
  const { across, down } = point;
  const isPress = point.presses > 0 && point.presses !== presses;
  presses = point.presses;
  const actor = actorNear(world, rows, across, down);
  const isChanged = show.hovered !== (actor?.id ?? "");
  hold(show, actor?.id ?? "");
  if (actor === undefined) {
    if (isPress && pressGround(world, ballNear(world, rows, across, down), floorNear(world, rows, across, down))) {
      wake(show);
      isHurried = true;
    }
    return { open: "", isChanged };
  }
  wake(show);
  if (isChanged && comeOnto(world, actor, performance.now())) {
    isHurried = true;
  }
  if (isPress) {
    poke(world, actor.id);
  }
  return { open: isPress ? actor.id : "", isChanged };
}

function pointOf(value: unknown): Point | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const point = value as Partial<Point>;
  if (typeof point.across !== "number" || typeof point.down !== "number") {
    return null;
  }
  return { across: point.across, down: point.down, presses: point.presses ?? 0 };
}

function paint(current: Show): readonly Tile[] {
  const { cell, picture, world, rows, hour } = current;
  const look = lookOf(world, hour, rows);
  if (current.tiles !== null && look === current.look) {
    return [];
  }
  const next = paintPicture(picture, world, hour, rows);
  if (current.tiles === null || next !== picture) {
    const size = { columns: world.width, rows };
    current.tiles = createTiles(next.palette, size, cell);
  }
  current.picture = next;
  current.look = look;
  return changedTiles(current.tiles, next.frame);
}

function isSameCell(current: Show | null, cell: CellSize): boolean {
  return current?.cell.width === cell.width && current.cell.height === cell.height;
}

function isRefusal(answer: { deny?: string }): boolean {
  return DRAWS_ALT.test(answer.deny ?? "");
}

function cardOf({ world, hovered, rows }: Show): Card | null {
  const actor = world.actors.find((entry) => entry.id === hovered);
  return actor === undefined ? null : { id: actor.id, name: actor.name, ...placeOf(world, rows, actor) };
}

function fittedCell(cell: CellSize | undefined): CellSize {
  if (cell === undefined || cell.width < 1 || cell.height < 1) {
    return DEFAULT_CELL;
  }
  const width = Math.min(MAX_CELL, Math.max(MIN_CELL, Math.round(cell.width)));
  return { width, height: Math.round((cell.height / cell.width) * width) };
}

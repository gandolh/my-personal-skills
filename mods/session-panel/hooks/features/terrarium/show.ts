import type { EngineInterface, Timer } from "claude-code";

import type { CellSize } from "../../common/session";
import { redrawPane } from "../../pane/pane.service";
import { actorNear, lookOf, paintPicture } from "./picture/picture";
import type { Picture } from "./picture/sprites";
import type { Tile, Tiles } from "./picture/tiles";
import { changedTiles, createTiles } from "./picture/tiles";
import type { Member, World } from "./world/actors";
import { createWorld, isMoving, isWorking, poke, resize, setCast, step } from "./world/world";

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
  caption: string;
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
};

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

let timer: Timer | null = null;

let isRefused = false;

let isStill = false;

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
  presses = 0;
  stopPlaying();
}

function stopPlaying(): void {
  timer?.cancel();
  timer = null;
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
  };
  if (isNew) {
    paint(show);
  }
  return { rows: show.tiles?.rows ?? [], caption: captionOf(show) };
}

/** Starts the scene's clock where something can move. Each beat asks for the next. */
export function playOn($: EngineInterface, requestId: string): void {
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
  if (show === null || show.isClosed || isRefused || isStill || show.isAway) {
    return false;
  }
  return show.quietMs < PLAY_MS || isWorking(show.world);
}

async function playScene($: EngineInterface, requestId: string, ms: number): Promise<void> {
  if (show === null || !isPlaying()) {
    return;
  }
  show.quietMs += ms;
  step(show.world, ms);
  const answers = await Promise.all(paint(show).map(({ key, png }) => $.ui.blit({ requestId, key, source: { png } })));
  if (answers.some(({ deny }) => deny !== undefined)) {
    stopPlaying();
  }
  if (answers.some(isRefusal)) {
    isRefused = true;
    await redrawPane($);
  }
}

export function pointAt(data: unknown): Pointed {
  const nothing = { open: "", isChanged: false };
  if (typeof data !== "object" || data === null || show === null || show.isClosed) {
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
  const actor = point === null ? undefined : actorNear(show.world, show.rows, point.across, point.down);
  const isChanged = show.hovered !== (actor?.id ?? "");
  show.hovered = actor?.id ?? "";
  const isPress = point !== null && point.presses > 0 && point.presses !== presses;
  presses = point?.presses ?? presses;
  if (actor === undefined || !isPress) {
    return { open: "", isChanged };
  }
  poke(show.world, actor.id);
  show.quietMs = 0;
  return { open: actor.id, isChanged };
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

function captionOf({ world, hovered }: Show): string {
  const actor = world.actors.find((entry) => entry.id === hovered);
  return actor === undefined ? "" : actor.name;
}

function fittedCell(cell: CellSize | undefined): CellSize {
  if (cell === undefined || cell.width < 1 || cell.height < 1) {
    return DEFAULT_CELL;
  }
  const width = Math.min(MAX_CELL, Math.max(MIN_CELL, Math.round(cell.width)));
  return { width, height: Math.round((cell.height / cell.width) * width) };
}

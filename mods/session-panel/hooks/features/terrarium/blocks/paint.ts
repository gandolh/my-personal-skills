import type { Actor, Doing, World } from "../world/actors";
import type { Grid } from "../world/art";
import { CHARACTERS, INKS, MARKS, SPRITE_HEIGHT, SPRITE_WIDTH, TINTS } from "../world/art";
import { deskDrop, isSeated, poseOf } from "../world/pose";
import type { Pond } from "../world/tank";
import { BACK, bedSpot, FRONT, GROUND, isInPond, pondOf, SCENE_ROWS, stationSpot, TANK_HEIGHT } from "../world/tank";
import type { Air, Sky } from "./scenery";
import {
  AIR,
  BALL,
  BED,
  BUTTERFLY,
  DESK,
  EDGE,
  FERN,
  FIREFLY,
  FLOWER,
  GLASS,
  HOUSE,
  LABEL_INK,
  LID,
  PEBBLE,
  PROPS,
  SOIL,
  SOIL_DARK,
  SPROUT,
  STONE,
  TOADSTOOL,
  VINE,
  WING,
} from "./scenery";

export type Run = { text: string; color: string; background: string };

export type Label = { text: string; x: number; row: number };

/** `above` counts the pixels of sky over the tank. There y is negative. */
type Canvas = { width: number; above: number; pixels: string[] };

type Layer = { y: number; draw: () => void };

const LIP = FRONT + 1;

const DESK_LEFT = 6;

const SCREEN_WIDTH = 3;

const SCREEN_HEIGHT = 2;

const SCROLL_MS = 600;

const RIPPLE_MS = 2000;

const FLY_MS = 1000;

const FIREFLIES = 4;

const DUSK_HOUR = 18;

const NIGHT_HOUR = 21;

const DAWN_HOUR = 6;

const DAY_HOUR = 8;

const SHADOW = "#1E2C24";

const GLINT: readonly (readonly [number, number])[] = [
  [9, 2],
  [8, 3],
  [7, 4],
  [11, 3],
  [10, 4],
  [9, 5],
];

const CODE: Readonly<Record<Doing, readonly string[]>> = {
  file: ["#8EC1E8", "#B9B6C2", "#5C86AD"],
  command: ["#9AD79E", "#4FA05A", "#B9B6C2"],
  net: ["#F5C97A", "#D9922B", "#B9B6C2"],
  think: ["#4A5570", "#3A435A", "#4A5570"],
};

export function paintScene(world: World, hour: number, label: Label | null, rows: number): Run[][] {
  const sky = skyAt(hour);
  const canvas = emptyTank(world.width, (rows - SCENE_ROWS) * 2, AIR[sky]);
  drawScenery(canvas, world, AIR[sky]);
  const layers = [
    ...world.desks.map((_, index) => stationLayer(canvas, world, index)),
    ...world.actors.map((actor) => ({
      y: actor.y,
      draw: () => drawActor(canvas, world, actor),
    })),
    { y: world.ball.y, draw: () => drawBall(canvas, world) },
  ];
  for (const layer of layers.sort((a, b) => a.y - b.y)) {
    layer.draw();
  }
  drawFlyers(canvas, world, sky);
  drawGlass(canvas, AIR[sky]);
  for (const actor of world.actors) {
    drawMark(canvas, world, actor);
  }
  return toRows(canvas, label);
}

/** The ground of the last frame. It only changes with the size and the hour, so a beat takes a copy of it. */
let ground: { width: number; above: number; air: Air; pixels: readonly string[] } | null = null;

function emptyTank(width: number, above: number, air: Air): Canvas {
  if (ground?.width !== width || ground.above !== above || ground.air !== air) {
    ground = { width, above, air, pixels: groundPixels(width, above, air) };
  }
  return { width, above, pixels: ground.pixels.slice() };
}

function groundPixels(width: number, above: number, air: Air): readonly string[] {
  const pixels: string[] = [];
  for (let y = -above; y < TANK_HEIGHT; y += 1) {
    for (let x = 0; x < width; x += 1) {
      pixels.push(tankPixel(x, y, air));
    }
  }
  return pixels;
}

function tankPixel(x: number, y: number, air: Air): string {
  if (y < GROUND) {
    const leaves = GROUND - 1 - (noise(Math.floor(x / 3)) % 3);
    if (y >= leaves) {
      return air.leaves;
    }
    return y < 4 ? air.high : air.low;
  }
  if (y < LIP) {
    const isPatch = noise(Math.floor(x / 5) + Math.floor(y / 3) * 41) % 3 === 0;
    return isPatch ? air.mossDark : air.moss;
  }
  if (y === LIP) {
    return noise(x) % 3 === 0 ? SOIL : air.tuft;
  }
  if (noise(x * 7 + y * 131) % 17 === 0) {
    return PEBBLE;
  }
  return y === LIP + 1 ? SOIL : SOIL_DARK;
}

function drawScenery(canvas: Canvas, world: World, air: Air): void {
  const { width } = world;
  const inks = { ...PROPS, g: air.tuft };
  stamp(canvas, VINE, inks, { x: 1, y: 1 - canvas.above });
  stamp(canvas, FERN, inks, { x: width - 21, y: GROUND - 5 });
  stamp(canvas, HOUSE, PROPS, { x: width - 12, y: BACK - HOUSE.length });
  const pond = pondOf(width);
  if (pond !== null) {
    drawPond(canvas, world, pond);
  }
  for (let x = 4; x < width - 16; x += 9) {
    const seed = noise(x + 3);
    const grid = [SPROUT, FLOWER, STONE, SPROUT, TOADSTOOL][seed % 5] ?? SPROUT;
    const y = GROUND + 1 + (Math.floor(seed / 5) % (FRONT - GROUND - 3));
    stamp(canvas, grid, inks, { x: x + (seed % 4), y });
  }
  const bed = bedSpot(width);
  stamp(canvas, BED, inks, { x: bed.x - 1, y: bed.y });
}

function drawPond(canvas: Canvas, world: World, pond: Pond): void {
  const last = pond.height - 1;
  for (let row = 0; row < pond.height; row += 1) {
    const inset = row === 0 || row === last ? 2 : 0;
    for (let x = inset; x < pond.width - inset; x += 1) {
      const ink = row === 0 ? PROPS["i"] : PROPS["u"];
      put(canvas, pond.x + x, pond.y + row, ink ?? EDGE);
    }
  }
  const beat = Math.floor(world.now / RIPPLE_MS) % 4;
  for (const [at, row] of [
    [2 + beat, 1],
    [6 - beat, 2],
  ] as const) {
    put(canvas, pond.x + at, pond.y + row, PROPS["a"] ?? EDGE);
  }
}

function drawBall(canvas: Canvas, world: World): void {
  const { ball } = world;
  const y = Math.round(ball.y) - BALL.length + 1 - Math.round(ball.lift);
  stamp(canvas, BALL, INKS, { x: Math.round(ball.x), y });
}

function drawFlyers(canvas: Canvas, world: World, sky: Sky): void {
  const beat = world.now / FLY_MS;
  if (sky === "day") {
    const at = {
      x: Math.round(world.width * (0.5 + 0.35 * Math.sin(beat / 12))),
      y: 3 + Math.round(1.5 * Math.sin(beat / 3)),
    };
    stamp(canvas, BUTTERFLY[Math.floor(beat) % 2 === 0 ? 0 : 1], WING, at);
    return;
  }
  for (let index = 0; index < FIREFLIES; index += 1) {
    const isLit = (Math.floor(beat) + index * 3) % 9 < 6;
    if (isLit) {
      const home = ((index * 2 + 1) / (FIREFLIES * 2)) * world.width;
      const x = Math.round(home + 4 * Math.sin(beat / 4 + index * 2));
      const y = 5 + index + Math.round(2 * Math.sin(beat / 5 + index));
      put(canvas, x, y, FIREFLY);
    }
  }
}

function drawGlass(canvas: Canvas, air: Air): void {
  const { width, above } = canvas;
  const lamp = Math.floor(width / 2) - 4;
  for (let x = 0; x < width; x += 1) {
    put(canvas, x, -above, x >= lamp && x < lamp + 8 ? air.lamp : LID);
  }
  for (let y = 1 - above; y < TANK_HEIGHT; y += 1) {
    put(canvas, 0, y, GLASS);
    put(canvas, width - 1, y, GLASS);
  }
  for (const [x, y] of GLINT) {
    put(canvas, x, y - above, air.glint);
  }
}

function skyAt(hour: number): Sky {
  if (hour >= NIGHT_HOUR || hour < DAWN_HOUR) {
    return "night";
  }
  if (hour >= DUSK_HOUR || hour < DAY_HOUR) {
    return "dusk";
  }
  return "day";
}

function stationLayer(canvas: Canvas, world: World, index: number): Layer {
  const spot = stationSpot(index);
  const x = spot.x + DESK_LEFT;
  const top = spot.y - DESK.length + 1;
  return {
    y: spot.y,
    draw: () => {
      const drop = deskDrop(world, world.desks[index] ?? { bornAt: 0 });
      stamp(canvas, DESK, PROPS, { x, y: top - drop });
      const worker = world.actors.find((actor) => actor.seat === index && isSeated(actor));
      if (worker !== undefined && drop === 0) {
        drawScreen(canvas, world, worker, { x: x + 1, y: top + 1 });
      }
    },
  };
}

function drawScreen(canvas: Canvas, world: World, worker: Actor, at: { x: number; y: number }): void {
  const inks = CODE[worker.doing];
  const first = Math.floor((world.now + worker.phase) / SCROLL_MS);
  for (let row = 0; row < SCREEN_HEIGHT; row += 1) {
    const line = noise(first + row + worker.phase);
    const length = 1 + (Math.floor(line / 3) % SCREEN_WIDTH);
    const ink = inks[line % inks.length] ?? LABEL_INK;
    for (let col = 0; col < length; col += 1) {
      put(canvas, at.x + col, at.y + row, ink);
    }
  }
}

function noise(value: number): number {
  return (Math.imul(value + 11, 2654435761) >>> 0) >>> 20;
}

function drawActor(canvas: Canvas, world: World, actor: Actor): void {
  const pose = poseOf(world, actor);
  const x = Math.round(actor.x);
  const feet = Math.round(actor.y);
  const isWading = isInPond(world.width, { x, y: feet });
  if (!isWading) {
    for (let col = 1; col < SPRITE_WIDTH - 1; col += 1) {
      put(canvas, x + col, feet, SHADOW);
    }
  }
  const grid = CHARACTERS[actor.character][pose.frame];
  const shown = isWading ? grid.slice(0, -1) : grid;
  const inks = { ...INKS, ...TINTS[actor.tint] };
  const y = feet - SPRITE_HEIGHT + 1 - pose.lift + (isWading ? 1 : 0);
  stamp(canvas, faced(shown, actor.facing), inks, { x, y });
}

function drawMark(canvas: Canvas, world: World, actor: Actor): void {
  const pose = poseOf(world, actor);
  if (pose.mark === null) {
    return;
  }
  const mark = MARKS[pose.mark];
  const grid = CHARACTERS[actor.character][pose.frame];
  const top = grid.findIndex((row) => /[^.]/.test(row));
  const width = mark[0]?.length ?? 0;
  const feet = Math.round(actor.y) - pose.lift;
  const at = {
    x: markX(canvas, Math.round(actor.x), actor.facing, width),
    y: Math.max(1, feet - SPRITE_HEIGHT + top - mark.length),
  };
  stamp(canvas, mark, INKS, at);
}

function markX(canvas: Canvas, x: number, facing: 1 | -1, width: number): number {
  const beside = facing === 1 ? x + SPRITE_WIDTH - 2 : x + 2 - width;
  return Math.min(canvas.width - width - 1, Math.max(1, beside));
}

function faced(grid: Grid, facing: 1 | -1): Grid {
  if (facing === 1) {
    return grid;
  }
  return grid.map((row) => [...row].reverse().join(""));
}

function stamp(canvas: Canvas, grid: Grid, inks: Readonly<Record<string, string>>, at: { x: number; y: number }): void {
  grid.forEach((row, dy) => {
    [...row].forEach((key, dx) => {
      const ink = inks[key];
      if (ink !== undefined) {
        put(canvas, at.x + dx, at.y + dy, ink);
      }
    });
  });
}

function put(canvas: Canvas, x: number, y: number, ink: string): void {
  if (x >= 0 && x < canvas.width && y >= -canvas.above && y < TANK_HEIGHT) {
    canvas.pixels[(y + canvas.above) * canvas.width + x] = ink;
  }
}

function toRows(canvas: Canvas, label: Label | null): Run[][] {
  const rows: Run[][] = [];
  for (let row = 0; row < SCENE_ROWS + canvas.above / 2; row += 1) {
    const runs: Run[] = [];
    for (let x = 0; x < canvas.width; x += 1) {
      addCell(runs, cellAt(canvas, row, x, label));
    }
    rows.push(runs);
  }
  return rows;
}

function cellAt(canvas: Canvas, row: number, x: number, label: Label | null): Run {
  const top = canvas.pixels[row * 2 * canvas.width + x] ?? EDGE;
  const bottom = canvas.pixels[(row * 2 + 1) * canvas.width + x] ?? EDGE;
  const letter = row === label?.row ? label.text[x - label.x] : undefined;
  if (letter !== undefined) {
    return { text: letter, color: LABEL_INK, background: EDGE };
  }
  if (top === bottom) {
    return { text: " ", color: "", background: top };
  }
  return { text: "▀", color: top, background: bottom };
}

function addCell(runs: Run[], cell: Run): void {
  const last = runs[runs.length - 1];
  if (last === undefined) {
    runs.push({ ...cell });
    return;
  }
  if (cell.text === " ") {
    if (last.background === cell.background) {
      last.text += " ";
      return;
    }
    if (last.color === cell.background) {
      last.text += "█";
      return;
    }
  } else if (last.background === cell.background && (last.color === cell.color || last.color === "")) {
    last.color = cell.color;
    last.text += cell.text;
    return;
  }
  runs.push({ ...cell });
}

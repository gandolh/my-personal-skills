import type { Pond } from "../world/tank";
import { doorSpot, pondOf } from "../world/tank";
import type { Canvas, Palette } from "./canvas";
import { box, createCanvas, ink, put, stack, stampGrid } from "./canvas";
import type { Light, Sky } from "./light";
import type { Paint } from "./props";
import { bush, flower, house, inks, painter, pair, place, stone, toadstool } from "./props";
import type { View } from "./view";
import { depthOf, floorAt, floorFoot, project, wallFoot } from "./view";

type Backdrop = {
  canvas: Canvas;
  palette: Palette;
  view: View;
  light: Light;
  sky: Sky;
  paint: Paint;
  plain: Paint;
};

const SPRITE_MIDDLE = 3;

const HILL_STEP = 4;

const TREE_WIDTH = 8;

export function drawBackdrop(palette: Palette, view: View, light: Light, sky: Sky): Canvas {
  const canvas = createCanvas(view.width, view.height);
  const paint = painter(palette, light);
  const plain: Paint = (color) => ink(palette, color);
  const scene = { canvas, palette, view, light, sky, paint, plain };
  drawSky(scene);
  drawHills(scene);
  drawFloor(scene);
  drawSoil(scene);
  drawSideWalls(scene);
  drawGrass(scene);
  drawObjects(scene);
  return canvas;
}

export function noise(x: number, y: number): number {
  let value = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

function smooth(x: number, y: number): number {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const dx = x - left;
  const dy = y - top;
  const upper = noise(left, top) * (1 - dx) + noise(left + 1, top) * dx;
  const lower = noise(left, top + 1) * (1 - dx) + noise(left + 1, top + 1) * dx;
  return upper * (1 - dy) + lower * dy;
}

const MOON = ["..mmm..", ".mmm...", "mmm....", "mmm....", "mmm...m", ".mmmmm.", "..mmm.."];

const CLOUDS: readonly (readonly [number, number, readonly number[]])[] = [
  [0.27, 0.13, [6, 12, 16]],
  [0.56, 0.06, [8, 12]],
  [0.7, 0.19, [4, 10, 12]],
];

function drawSky({ canvas, palette, plain, view, light, sky }: Backdrop): void {
  const foot = wallFoot(view);
  const band = foot / light.air.length;
  light.air.forEach((color, index) => {
    const y = Math.round(index * band);
    const area = { x: 0, y, width: view.width, height: foot - y };
    box(canvas, area, ink(palette, color));
  });
  if (sky === "night") {
    for (let index = 0; index < view.width / 8; index += 1) {
      const x = Math.floor(noise(index, 1) * view.width);
      const y = 3 + Math.floor(noise(index, 2) * foot * 0.5);
      put(canvas, x, y, ink(palette, "#C9D6EE"));
    }
    const spot = { x: Math.round(view.width * 0.35), y: 5 };
    stampGrid(canvas, MOON, { m: ink(palette, "#E6EAF2") }, spot);
    return;
  }
  const sun = {
    middle: Math.round(view.width * 0.4),
    y: sky === "dusk" ? 12 : 4,
  };
  const lamp = pair(plain, [light.lamp, light.lamp]);
  stack(canvas, sun, [5, 7, 9, 9, 9, 9, 9, 7, 5], lamp, 0);
  const cloud = pair(plain, light.cloud);
  for (const [across, down, rows] of CLOUDS) {
    const spot = {
      middle: Math.round(view.width * across),
      y: Math.round(view.height * down),
    };
    stack(canvas, spot, rows, cloud, 3);
  }
}

function drawHills({ canvas, palette, plain, view, light }: Backdrop): void {
  const foot = wallFoot(view);
  light.hills.forEach((color, layer) => {
    const tone = ink(palette, color);
    const base = foot * (0.7 + layer * 0.13);
    for (let x = 0; x < view.width; x += HILL_STEP) {
      const wave = smooth(x / (52 - layer * 12) + layer * 9, layer * 3);
      const top = Math.round((base - wave * foot * 0.38) / 2) * 2;
      box(canvas, { x, y: top, width: HILL_STEP, height: foot - top }, tone);
    }
  });
  const pine = pair(plain, light.pine);
  for (let index = 0; index * TREE_WIDTH < view.width; index += 1) {
    const size = noise(index, 4);
    if (size < 0.25) {
      continue;
    }
    const rows = size > 0.65 ? [2, 2, 4, 4, 6, 6, 4, 6, 8, 8] : [2, 2, 4, 4, 6, 6];
    const middle = index * TREE_WIDTH + 2 + Math.floor(noise(index, 5) * 4);
    stack(canvas, { middle, y: foot - rows.length }, rows, pine, 2);
  }
}

function drawFloor(scene: Backdrop): void {
  const { canvas, palette, plain, view, light } = scene;
  const moss = inks(palette, light.moss);
  const path = inks(palette, light.path);
  const water = inks(palette, light.water);
  const rim = pair(plain, light.rim);
  const pond = pondOf(view.columns);
  const door = (doorSpot(view.columns).x + SPRITE_MIDDLE) / view.columns;
  const top = wallFoot(view);
  for (let y = top; y < floorFoot(view); y += 1) {
    const { depth } = floorAt(view, 0, y + 0.5);
    const middle = pathAt(depth, door);
    for (let x = 0; x < view.width; x += 1) {
      const { across } = floorAt(view, x + 0.5, y + 0.5);
      const gx = across * view.columns;
      const inWater = pondAt(pond, gx, depth);
      if (inWater < 1.25) {
        const isUnder = pondAt(pond, gx, depth - 0.09) >= 1;
        const tone = inWater >= 1 ? rim[depth > 0.45 ? 0 : 1] : water[isUnder ? 0 : 1];
        put(canvas, x, y, tone ?? 0);
        continue;
      }
      const away = Math.abs(across - middle) / 0.04;
      if (away < 1) {
        put(canvas, x, y, path[away > 0.76 ? 0 : 1] ?? 0);
        continue;
      }
      const patch = smooth(Math.floor(gx) / 7, Math.floor(depth * 14) / 4);
      const tone = y < top + 2 ? 1 : patch > 0.62 ? 3 : 2;
      put(canvas, x, y, moss[tone] ?? 0);
    }
  }
}

function pathAt(depth: number, door: number): number {
  const bend = Math.sin(depth * 4.2) * 0.07 * (1 - depth * 0.3);
  return door * (1 - depth) + 0.52 * depth - bend * depth;
}

/** Below 1 is water, and up to 1.25 the stones around it. */
function pondAt(pond: Pond | null, gx: number, depth: number): number {
  if (pond === null) {
    return Infinity;
  }
  const middle = depthOf(pond.y + pond.height / 2 - 0.5);
  const dx = (gx - pond.x - pond.width / 2) / (pond.width / 2 + 0.6);
  const dy = (depth - middle) / 0.2;
  return (Math.abs(dx) ** 3 + Math.abs(dy) ** 3) ** (1 / 3);
}

function drawSoil({ canvas, palette, view, light }: Backdrop): void {
  const [soil, , pebble] = inks(palette, light.soil);
  const moss = inks(palette, light.moss);
  const y = floorFoot(view);
  const { width, height } = view;
  box(canvas, { x: 0, y, width, height: height - y }, soil!);
  for (let x = 0; x < width; x += 2) {
    const long = 2 + Math.floor(noise(x >> 1, 3) * 3);
    box(canvas, { x, y, width: 2, height: long }, moss[3]!);
    put(canvas, x + (long % 2), y + long, moss[1]!);
  }
  box(canvas, { x: 0, y, width, height: 1 }, moss[4]!);
  for (let x = 3; x < width; x += 9) {
    const spot = { x: x + Math.floor(noise(x, 8) * 6), y: y + 6 };
    box(canvas, { ...spot, width: 2 + (x % 2), height: 1 }, pebble!);
  }
}

function drawSideWalls({ canvas, palette, view, light }: Backdrop): void {
  const wall = inks(palette, light.wall);
  const glass = ink(palette, light.glass);
  const back = project(view, 0, 0);
  const front = project(view, 0, 1);
  for (let x = 0; x <= back.x; x += 1) {
    const part = (x - front.x) / (back.x - front.x);
    const foot = Math.round(front.y + (back.y - front.y) * part);
    const other = view.width - 1 - x;
    box(canvas, { x, y: 0, width: 1, height: foot }, wall[1]!);
    box(canvas, { x: other, y: 0, width: 1, height: foot }, wall[0]!);
    for (const [start, thick] of STREAKS) {
      const y = start - Math.floor(x / 2) * 3;
      const height = Math.min(foot - 4, y + thick) - Math.max(0, y);
      box(canvas, { x, y: Math.max(0, y), width: 1, height }, wall[2]!);
    }
  }
  for (const x of [back.x, view.width - 1 - back.x]) {
    box(canvas, { x, y: 0, width: 1, height: back.y }, glass);
  }
}

const STREAKS: readonly (readonly [number, number])[] = [
  [30, 9],
  [48, 4],
];

const TUFT = ["l.l", ".l."];

function drawGrass({ canvas, palette, plain, view, light }: Backdrop): void {
  const light2 = { l: ink(palette, light.moss[4]) };
  const dark = { l: ink(palette, light.moss[1]) };
  const moss = new Set([ink(palette, light.moss[2]), ink(palette, light.moss[3])]);
  const count = Math.round(view.width / 4);
  const petals = light.petals;
  for (let index = 0; index < count; index += 1) {
    const depth = 0.05 + noise(index, 21) * 0.9;
    const spot = project(view, 0.02 + noise(index, 22) * 0.96, depth);
    const under = canvas.data[spot.y * view.width + spot.x + 1] ?? 0;
    const above = canvas.data[(spot.y - 3) * view.width + spot.x] ?? 0;
    if (!moss.has(under) || !moss.has(above)) {
      continue;
    }
    if (index % 5 === 0) {
      const [color, shade] = petals[(index / 5) % petals.length]!;
      place(canvas, flower(plain, color, shade), spot);
      continue;
    }
    stampGrid(canvas, TUFT, index % 2 === 0 ? light2 : dark, spot);
  }
}

function drawObjects({ canvas, paint, plain, view, light, sky }: Backdrop): void {
  const berries = light.petals.map(([color]) => color);
  for (const [across, depth, isWide] of BUSHES) {
    const spot = project(view, across, depth);
    const berry = berries[isWide ? 0 : 1] ?? "#FFFFFF";
    place(canvas, bush(paint, isWide, berry), spot);
  }
  const door = doorSpot(view.columns);
  const pane = plain(sky === "day" ? "#6FA3B5" : "#FFD27A");
  const home = project(view, (door.x + SPRITE_MIDDLE) / view.columns, 0.02);
  place(canvas, house(paint, pane), home);
  for (const [across, depth, size] of TOADSTOOLS) {
    place(canvas, toadstool(paint, size), project(view, across, depth));
  }
  for (const [across, depth, isWide] of STONES) {
    place(canvas, stone(paint, isWide), project(view, across, depth));
  }
}

const BUSHES: readonly (readonly [number, number, boolean])[] = [
  [0.04, 0.03, true],
  [0.3, 0.02, false],
  [0.55, 0.02, true],
  [0.985, 0.12, true],
];

const TOADSTOOLS: readonly (readonly [number, number, number])[] = [
  [0.68, 0.06, 6],
  [0.72, 0.14, 8],
];

const STONES: readonly (readonly [number, number, boolean])[] = [
  [0.03, 0.42, false],
  [0.43, 0.06, false],
  [0.96, 0.52, true],
];

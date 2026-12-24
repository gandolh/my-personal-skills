import type { World } from "../world/actors";
import { pondOf } from "../world/tank";
import type { Canvas, Palette, Spot } from "./canvas";
import { block, box, createCanvas, draw, ink, put, recolor, stampGrid } from "./canvas";
import type { Sky } from "./light";
import type { Picture } from "./sprites";
import { LIFT, sizeAt, spriteOf } from "./sprites";
import type { Point, View } from "./view";
import { depthOf, project } from "./view";

const FLY_MS = 1000;

/** A flyer stands still between two of these, so it does not ask for a new frame on every beat of the scene. */
const BUTTERFLY_MS = 500;

const FIREFLY_MS = 1000;

const RIPPLE_MS = 2000;

/** Where the ball lies on the floor, its width, and how high it is over the place. */
export function ballSpot(view: View, { ball, width }: World): { spot: Point; width: number; lift: number } {
  const spot = project(view, (ball.x + 1) / width, depthOf(ball.y));
  return {
    spot,
    width: { small: 4, middle: 5, large: 6 }[sizeAt(spot.scale)],
    lift: Math.round(ball.lift * LIFT * spot.scale),
  };
}

export function drawBall(picture: Picture, world: World): void {
  const { frame, view, palette } = picture;
  const { spot, width, lift } = ballSpot(view, world);

  const x = spot.x - Math.floor(width / 2);
  recolor(frame, { x, y: spot.y - 1, width: width + 1, height: 2 }, picture.shade);
  const turn = Math.floor(world.ball.x) % 2;
  const sprite = spriteOf(picture, `ball ${width} ${turn}`, () => ballOf(palette, width, turn === 0));
  draw(frame, sprite, { x, y: spot.y - width - lift });
}

function ballOf(palette: Palette, size: number, isTurned: boolean): Canvas {
  const canvas = createCanvas(size, size);
  const red = [ink(palette, "#EE7B70"), ink(palette, "#C9554F")] as const;
  const gold = ink(palette, "#FFE08A");
  block(canvas, { x: 1, y: 0, width: size - 2, height: size }, red, 1);
  block(canvas, { x: 0, y: 1, width: size, height: size - 2 }, red, 1);
  const middle = Math.floor(size / 2) - 1;
  const stripe = isTurned ? { x: middle, y: 0, width: 2, height: size } : { x: 0, y: middle, width: size, height: 2 };
  box(canvas, stripe, gold);
  return canvas;
}

type Wave = Spot & { width: number };

export function wavesOf(view: View, world: World): Wave[] {
  const pond = pondOf(world.width);
  if (pond === null) {
    return [];
  }
  const beat = Math.floor(world.now / RIPPLE_MS);
  return [0, 1, 2, 3].map((index) => {
    const drift = index * 3 + beat * (index % 2 === 0 ? 0.5 : -0.4);
    const across = pond.x + 2 + (((drift % 6) + 6) % 6);
    const depth = depthOf(pond.y + 0.3 + index * 0.5);
    const { x, y } = project(view, across / world.width, depth);
    return { x, y, width: 3 + (index % 2) * 2 };
  });
}

export function drawWater(picture: Picture, world: World): void {
  const { frame, view, palette, light } = picture;
  const wave = ink(palette, light.water[2]);
  for (const line of wavesOf(view, world)) {
    box(frame, { ...line, height: 1 }, wave);
  }
}

const BUTTERFLY: readonly (readonly string[])[] = [
  ["pp.pp", "ppdpp", ".PdP."],
  [".p.p.", ".pdp.", ".PdP."],
];

type Flyer = Spot & { beat: number };

const FIREFLIES = [0, 1, 2, 3, 4, 5, 6];

const FIREFLY_BEATS = 9;

const FIREFLY_LIT = 6;

/** The butterfly by day, the fireflies that shine now after it. */
export function flyersOf(view: View, world: World, sky: Sky): Flyer[] {
  const every = sky === "day" ? BUTTERFLY_MS : FIREFLY_MS;
  const beat = (Math.floor(world.now / every) * every) / FLY_MS;
  if (sky === "day") {
    const x = view.width * (0.48 + 0.27 * Math.sin(beat / 12));
    const y = view.height * (0.34 + 0.07 * Math.sin(beat / 3));
    return [{ x: Math.round(x), y: Math.round(y), beat: Math.floor(beat) % 2 }];
  }
  return FIREFLIES.map((index) => {
    const wave = 0.03 * Math.sin(beat / 4 + index * 2);
    const lift = 0.03 * Math.sin(beat / 5 + index);
    const down = 0.34 + ((index * 5) % 7) * 0.06 + lift;
    return {
      x: Math.round(view.width * (0.12 + index * 0.125 + wave)),
      y: Math.round(view.height * down),
      beat: (Math.floor(beat) + index * 3) % FIREFLY_BEATS,
    };
  }).filter((flyer) => flyer.beat < FIREFLY_LIT);
}

export function drawFlyers(picture: Picture, world: World): void {
  const { frame, view, palette, sky } = picture;
  const bright = ink(palette, "#FFF6C4");
  const soft = ink(palette, "#C9B45E");
  const colors = {
    p: ink(palette, "#FFD0E0"),
    P: ink(palette, "#EE9CBC"),
    d: ink(palette, "#3A2A33"),
  };
  for (const { x, y, beat } of flyersOf(view, world, sky)) {
    if (sky === "day") {
      stampGrid(frame, BUTTERFLY[beat] ?? [], colors, { x, y });
    } else {
      const isFading = beat === 0 || beat === FIREFLY_LIT - 1;
      put(frame, x, y, isFading ? soft : bright);
    }
  }
}

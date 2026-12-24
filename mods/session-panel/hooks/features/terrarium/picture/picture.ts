import type { Actor, World } from "../world/actors";
import type { BallSide } from "../world/moves";
import { deskDrop, isGlad, isSeated, poseOf } from "../world/pose";
import type { Spot } from "../world/tank";
import { BACK, FRONT } from "../world/tank";
import { drawBackdrop } from "./backdrop";
import type { Canvas, Palette } from "./canvas";
import { box, createCanvas, createPalette, draw, mirrored, toSprite } from "./canvas";
import { codeRow, deskLayer } from "./desks";
import type { Light, Sky } from "./light";
import { LIGHTS, skyAt } from "./light";
import { drawActor, drawBubble, faceOf } from "./people";
import { ballSpot, drawBall, drawFlyers, drawWater, flyersOf, wavesOf } from "./pond-life";
import type { Paint } from "./props";
import { closePlant, inks, painter, place, toadstool } from "./props";
import type { Picture } from "./sprites";
import { DROP, isWadingAt, rowOverHead, sizeAt, spotOf, SPRITE_MIDDLE, TALL, WIDE } from "./sprites";
import type { View } from "./view";
import { CELL_ART, createView, depthOf, floorAt, wallFoot } from "./view";

export function paintPicture(before: Picture | null, world: World, hour: number, rows: number): Picture {
  const sky = skyAt(hour);
  const key = `${world.width} ${rows} ${sky}`;
  const picture = before?.key === key ? before : setUp(key, createView(world.width, rows), sky);
  picture.frame.data.set(picture.backdrop.data);
  drawWater(picture, world);
  const layers = [
    ...world.desks.map((_, index) => deskLayer(picture, world, index)),
    ...world.actors.map((actor) => ({
      depth: depthOf(actor.y),
      draw: () => drawActor(picture, world, actor),
    })),
    { depth: depthOf(world.ball.y), draw: () => drawBall(picture, world) },
  ];
  for (const layer of layers.sort((a, b) => a.depth - b.depth)) {
    layer.draw();
  }
  drawFlyers(picture, world);
  draw(picture.frame, picture.near, { x: 0, y: 0 });
  for (const actor of world.actors) {
    drawBubble(picture, world, actor);
  }
  return picture;
}

/** Everything in a frame that can change. The same look is the same frame. */
export function lookOf(world: World, hour: number, rows: number): string {
  const view = createView(world.width, rows);
  const sky = skyAt(hour);
  const actors = world.actors.map((actor) => {
    const { x, y } = spotOf(view, world, actor);
    const pose = poseOf(world, actor);
    const code = isSeated(actor) ? `${actor.seat} ${actor.doing} ${codeRow(world, actor)}` : "";
    const stand = `${x} ${y} ${isWadingAt(world, actor)} ${actor.facing}`;
    const body = `${pose.frame} ${pose.lift} ${pose.mark} ${isGlad(world, actor)} ${faceOf(actor, pose)}`;
    return `${actor.id} ${actor.tint} ${stand} ${body} ${code}`;
  });
  const { spot, lift } = ballSpot(view, world);

  return JSON.stringify([
    view.width,
    sky,
    actors,
    world.desks.map((desk) => Math.round(deskDrop(world, desk) * DROP)),
    [spot.x, spot.y, lift, Math.floor(world.ball.x) % 2],
    wavesOf(view, world),
    flyersOf(view, world, sky),
  ]);
}

export function actorNear(world: World, rows: number, across: number, down: number): Actor | undefined {
  const view = createView(world.width, rows);
  const x = across * view.width;
  const y = down * view.height;
  return [...world.actors]
    .sort((a, b) => b.y - a.y)
    .find((actor) => {
      const spot = spotOf(view, world, actor);
      const size = sizeAt(spot.scale);
      return Math.abs(x - spot.x) < WIDE[size] / 2 + 2 && y < spot.y + 3 && y > spot.y - TALL[size] - 4;
    });
}

/** Where the ball is from the pointer. It is only a cell or two, so one more at each side counts as the ball. */
export function ballNear(world: World, rows: number, across: number, down: number): BallSide {
  const view = createView(world.width, rows);
  const x = across * view.width;
  const y = down * view.height;
  const { spot, width, lift } = ballSpot(view, world);
  const isNear =
    Math.abs(x - spot.x) <= width / 2 + CELL_ART.width &&
    y <= spot.y - lift + CELL_ART.height / 2 &&
    y >= spot.y - lift - width - CELL_ART.height / 2;
  if (!isNear) {
    return 0;
  }
  return x < spot.x ? 1 : -1;
}

/** Where somebody stands whose feet are under the pointer; null over the wall and the sky. */
export function floorNear(world: World, rows: number, across: number, down: number): Spot | null {
  const view = createView(world.width, rows);
  const y = down * view.height;
  if (y < wallFoot(view)) {
    return null;
  }
  const spot = floorAt(view, across * view.width, y);
  return { x: spot.across * world.width - SPRITE_MIDDLE, y: BACK + spot.depth * (FRONT - BACK) };
}

/** The first column of an actor in the picture, and the row over its head. */
export function placeOf(world: World, rows: number, actor: Actor): { left: number; top: number } {
  const spot = spotOf(createView(world.width, rows), world, actor);
  const size = sizeAt(spot.scale);
  return {
    left: Math.max(0, Math.floor((spot.x - WIDE[size] / 2) / CELL_ART.width)),
    top: rowOverHead(spot),
  };
}

function setUp(key: string, view: View, sky: Sky): Picture {
  const palette = createPalette();
  const light = LIGHTS[sky];
  const paint = painter(palette, light);
  const backdrop = drawBackdrop(palette, view, light, sky);
  return {
    key,
    palette,
    view,
    light,
    sky,
    backdrop,
    near: toSprite(drawNear(palette, view, light, paint)),
    frame: createCanvas(view.width, view.height),
    sprites: new Map(),
    paint,
    shade: shifted(palette, light, -1),
    glow: shifted(palette, light, 1),
  };
}

function shifted(palette: Palette, light: Light, by: -1 | 1): Uint8Array {
  const table = Uint8Array.from({ length: 256 }, (_, index) => index);
  for (const ramp of [light.moss, light.path, light.water]) {
    const tones = inks(palette, ramp);
    tones.forEach((tone, index) => {
      const next = Math.min(tones.length - 1, Math.max(0, index + by));
      table[tone] = tones[next] ?? tone;
    });
  }
  return table;
}

function drawNear(palette: Palette, view: View, light: Light, paint: Paint): Canvas {
  const { width, height } = view;
  const canvas = createCanvas(width, height);
  const floor = height + 2;
  place(canvas, closePlant(palette, light, 38), { x: 1, y: floor });
  const right = closePlant(palette, light, 30);
  place(canvas, { ...right, canvas: mirrored(right.canvas) }, { x: width - 1, y: floor });
  place(canvas, toadstool(paint, 20), { x: width - 24, y: height - 1 });
  place(canvas, toadstool(paint, 12), { x: width - 38, y: height - 1 });
  const metal = inks(palette, ["#6E7787", "#3A404E"]);
  box(canvas, { x: 0, y: 0, width, height: 1 }, metal[0]!);
  box(canvas, { x: 0, y: 1, width, height: 1 }, metal[1]!);
  box(canvas, { x: 0, y: height - 1, width, height: 1 }, metal[1]!);
  return canvas;
}

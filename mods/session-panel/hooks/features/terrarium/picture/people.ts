import type { Actor, World } from "../world/actors";
import { MAIN } from "../world/actors";
import type { MarkName } from "../world/art";
import { hash } from "../world/hash";
import { isGlad, poseOf } from "../world/pose";
import type { Canvas, Palette, Sprite } from "./canvas";
import { box, createCanvas, draw, ink, recolor, stampGrid } from "./canvas";
import type { Face, Figure, Size } from "./figure";
import { drawFigure, FIGURE_HEIGHT, FIGURE_WIDTH, WEARS } from "./figure";
import type { Picture } from "./sprites";
import { isWadingAt, LIFT, rowOverHead, sizeAt, spotOf, spriteOf, TALL, WIDE } from "./sprites";
import { CELL_ART } from "./view";

const KNIT_COUNT = 5;

const SINK: Readonly<Record<Size, number>> = { small: 3, middle: 4, large: 5 };

export function drawActor(picture: Picture, world: World, actor: Actor): void {
  const { frame, view } = picture;
  const pose = poseOf(world, actor);
  const spot = spotOf(view, world, actor);
  const size = sizeAt(spot.scale);
  const sprite = figureOf(picture, actor, pose.frame, faceOf(actor, pose), size);
  const x = spot.x - FIGURE_WIDTH / 2;
  const lift = Math.round(pose.lift * LIFT * spot.scale);
  if (!isWadingAt(world, actor)) {
    const width = WIDE[size] - Math.min(4, lift);
    const left = spot.x - Math.floor(width / 2) + 1;
    recolor(frame, { x: left, y: spot.y - 1, width, height: 1 }, picture.shade);
    const under = { x: left + 1, y: spot.y, width: width - 2, height: 1 };
    recolor(frame, under, picture.shade);
    draw(frame, sprite, { x, y: spot.y - FIGURE_HEIGHT - lift });
    return;
  }
  const sink = SINK[size];
  const top = { x, y: spot.y - FIGURE_HEIGHT + sink };
  draw(frame, sprite, top, sprite.height - sink);
  const wave = ink(picture.palette, picture.light.water[3]);
  const half = WIDE[size] / 2;
  box(frame, { x: spot.x - half - 1, y: spot.y, width: 3, height: 1 }, wave);
  box(frame, { x: spot.x + half - 2, y: spot.y, width: 3, height: 1 }, wave);
}

export function faceOf(actor: Actor, pose: { frame: string; mark: string | null }): Face {
  if (pose.mark === "heart" && pose.frame !== "shut") {
    return "happy";
  }
  if (actor.mood === "fail") {
    return "hurt";
  }
  if (pose.frame === "shut") {
    return "shut";
  }
  if (actor.mood === "done") {
    return "happy";
  }
  return actor.mood === "wait" || actor.mood === "ask" ? "wide" : "calm";
}

function figureOf(picture: Picture, actor: Actor, pose: Figure["frame"], face: Face, size: Size): Sprite {
  const seed = hash(actor.id);
  const isMain = actor.id === MAIN;
  const wear = WEARS[(seed >>> 8) % WEARS.length] ?? "sprout";
  const figure: Figure = {
    character: actor.character,
    tint: actor.tint,
    wear: isMain ? "beanie" : wear,
    color: isMain ? 0 : (seed >>> 16) % KNIT_COUNT,
    frame: pose === "shut" ? "stand" : pose,
    face,
    facing: actor.facing < 0 ? -1 : 1,
    size,
  };
  const key = Object.values(figure).join(" ");
  return spriteOf(picture, key, () => drawFigure(picture.palette, figure));
}

const BUBBLE = [
  ".ccccccccc.",
  "ccccccccccc",
  "ccccccccccc",
  "ccccccccccc",
  "ccccccccccc",
  "ccccccccccc",
  "ccccccccccc",
  ".ccccccccc.",
  "..cc.......",
  "..c........",
];

const BUBBLE_ROOM = { width: 11, height: 8 };

const SIGNS: Readonly<Record<MarkName, readonly string[]>> = {
  think1: ["d...."],
  think2: ["d.d.."],
  think3: ["d.d.d"],
  check: ["......g", ".....gg", "gg..gg.", ".gggg..", "..gg..."],
  alert: ["oo", "oo", "oo", "..", "oo"],
  ask: [".ooo.", "...oo", "..oo.", ".....", "..oo."],
  error: ["rr.rr", ".rrr.", "..r..", ".rrr.", "rr.rr"],
  sleep1: ["zzz", ".z.", "zzz"],
  sleep2: ["zzzzz", "...z.", "..z..", ".z...", "zzzzz"],
  heart: [".r.r.", "rrrrr", "rrrrr", ".rrr.", "..r.."],
};

export function drawBubble(picture: Picture, world: World, actor: Actor): void {
  const { frame, view, palette } = picture;
  const { mark, lift } = poseOf(world, actor);
  if (mark === null) {
    return;
  }
  const spot = spotOf(view, world, actor);
  const tall = TALL[sizeAt(spot.scale)] + Math.round(lift * LIFT * spot.scale);
  const sprite = spriteOf(picture, `bubble ${mark}`, () => bubbleOf(palette, mark));
  const x = spot.x + 5;
  // The pointer is on who is petted, so the card is there, and its name would cover the heart.
  const foot = isGlad(world, actor) ? rowOverHead(spot) * CELL_ART.height : spot.y - tall + 1;
  const y = foot - sprite.height;
  draw(frame, sprite, {
    x: Math.min(view.width - sprite.width - 2, Math.max(2, x)),
    y: Math.max(3, y),
  });
}

function bubbleOf(palette: Palette, mark: MarkName): Canvas {
  const canvas = createCanvas(BUBBLE_ROOM.width, BUBBLE.length);
  stampGrid(canvas, BUBBLE, { c: ink(palette, "#FFF8EA") }, { x: 0, y: 0 });
  const signs = {
    d: ink(palette, "#6B7180"),
    g: ink(palette, "#3C9A50"),
    o: ink(palette, "#D9822B"),
    r: ink(palette, "#D9534F"),
    z: ink(palette, "#4A76B8"),
  };
  const sign = SIGNS[mark];
  stampGrid(canvas, sign, signs, {
    x: Math.floor((BUBBLE_ROOM.width - (sign[0]?.length ?? 0)) / 2),
    y: Math.floor((BUBBLE_ROOM.height - sign.length) / 2),
  });
  return canvas;
}

import type { Actor, World } from "../world/actors";
import { isInPond } from "../world/tank";
import type { Canvas, Palette, Sprite } from "./canvas";
import { toSprite } from "./canvas";
import type { Size } from "./figure";
import type { Light, Sky } from "./light";
import type { Paint } from "./props";
import type { Point, View } from "./view";
import { CELL_ART, depthOf, project } from "./view";

export type Picture = {
  key: string;
  palette: Palette;
  view: View;
  light: Light;
  sky: Sky;
  backdrop: Canvas;
  near: Sprite;
  frame: Canvas;
  sprites: Map<string, Sprite>;
  paint: Paint;
  shade: Uint8Array;
  glow: Uint8Array;
};

export type Layer = { depth: number; draw: () => void };

const MAX_SPRITES = 300;

export const SPRITE_MIDDLE = 3;

export const LIFT = 3;

export const DROP = 4;

const SMALL_BELOW = 0.7;

const MIDDLE_BELOW = 0.86;

export const TALL: Readonly<Record<Size, number>> = {
  small: 11,
  middle: 15,
  large: 19,
};

export const WIDE: Readonly<Record<Size, number>> = {
  small: 10,
  middle: 14,
  large: 18,
};

export function isWadingAt(world: World, actor: Actor): boolean {
  return isInPond(world.width, {
    x: Math.round(actor.x),
    y: Math.round(actor.y),
  });
}

export function sizeAt(scale: number): Size {
  if (scale < SMALL_BELOW) {
    return "small";
  }
  return scale < MIDDLE_BELOW ? "middle" : "large";
}

export function spotOf(view: View, world: World, actor: Actor): Point {
  const across = (actor.x + SPRITE_MIDDLE) / world.width;
  return project(view, across, depthOf(actor.y));
}

/** The row of cells over a head, where the card has its name. */
export function rowOverHead(spot: Point): number {
  return Math.floor((spot.y - TALL[sizeAt(spot.scale)]) / CELL_ART.height) - 1;
}

export function spriteOf({ sprites }: Picture, key: string, make: () => Canvas): Sprite {
  const known = sprites.get(key);
  if (known !== undefined) {
    return known;
  }
  if (sprites.size >= MAX_SPRITES) {
    sprites.clear();
  }
  const sprite = toSprite(make());
  sprites.set(key, sprite);
  return sprite;
}

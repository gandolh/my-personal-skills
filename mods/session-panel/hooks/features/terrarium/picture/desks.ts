import type { Actor, Doing, World } from "../world/actors";
import { deskDrop, isSeated } from "../world/pose";
import { stationSpot } from "../world/tank";
import { noise } from "./backdrop";
import type { Area, Canvas, Spot } from "./canvas";
import { box, draw, ink, recolor } from "./canvas";
import type { Size } from "./figure";
import type { Drawn } from "./props";
import { glassOf, laptop, stump } from "./props";
import type { Layer, Picture } from "./sprites";
import { DROP, sizeAt, spriteOf, WIDE } from "./sprites";
import { depthOf, project } from "./view";

const DESK_MIDDLE = 8.7;

const SCROLL_MS = 1000;

const CODE: Readonly<Record<Doing, readonly string[]>> = {
  file: ["#8EC1E8", "#B9B6C2", "#5C86AD", "#8EC1E8"],
  command: ["#9AD79E", "#4FA05A", "#B9B6C2", "#9AD79E"],
  net: ["#F5C97A", "#D9922B", "#B9B6C2", "#F5C97A"],
  think: ["#4A5570", "#3A435A", "", "#4A5570"],
};

export function codeRow(world: World, worker: Actor): number {
  return Math.floor((world.now + worker.phase) / SCROLL_MS);
}

/** A patch of other light on the floor, with its corners cut. */
function tintFloor(frame: Canvas, area: Area, table: Uint8Array): void {
  const cut = Math.min(2, Math.floor(area.height / 2));
  for (let row = 0; row < area.height; row += 1) {
    const edge = Math.min(row, area.height - 1 - row);
    const less = Math.max(0, cut - edge) * 2;
    const x = area.x + less;
    const line = {
      x,
      y: area.y + row,
      width: area.width - less * 2,
      height: 1,
    };
    recolor(frame, line, table);
  }
}

function stand(picture: Picture, key: string, make: () => Drawn, spot: Spot): Spot {
  const sprite = spriteOf(picture, key, () => make().canvas);
  const left = spot.x - Math.floor(sprite.width / 2);
  const top = spot.y - sprite.height;
  draw(picture.frame, sprite, { x: left, y: top });
  return { x: left, y: top };
}

export function deskLayer(picture: Picture, world: World, index: number): Layer {
  const { frame, view, paint, sky } = picture;
  const spot = stationSpot(index);
  const depth = depthOf(spot.y);
  return {
    depth: depth - 0.01,
    draw: () => {
      const foot = project(view, (spot.x + DESK_MIDDLE) / world.width, depth);
      const drop = deskDrop(world, world.desks[index] ?? { bornAt: 0 });
      const size = sizeAt(foot.scale);
      const wide = WIDE[size] + 2;
      const worker = world.actors.find((actor) => actor.seat === index && isSeated(actor));
      if (worker !== undefined && sky !== "day") {
        const glow = {
          x: foot.x - wide * 2,
          y: foot.y - 4,
          width: wide * 3,
          height: 9,
        };
        tintFloor(frame, glow, picture.glow);
      }
      const shadow = {
        x: foot.x - wide / 2 + 1,
        y: foot.y - 1,
        width: wide,
        height: 2,
      };
      recolor(frame, shadow, picture.shade);
      const seat = { x: foot.x, y: foot.y - Math.round(drop * DROP) };
      const top = stand(picture, `stump ${size}`, () => stump(paint, size), seat);
      const screen = { x: foot.x, y: top.y + 1 };
      const make = (): Drawn => laptop(paint, size);
      const corner = stand(picture, `laptop ${size}`, make, screen);
      if (worker !== undefined) {
        drawCode(picture, world, worker, corner, size);
      }
    },
  };
}

function drawCode({ frame, palette }: Picture, world: World, worker: Actor, corner: Spot, size: Size): void {
  const colors = CODE[worker.doing];
  const glass = glassOf(size);
  const first = codeRow(world, worker);
  for (let row = 0; row * 2 + 1 < glass.height; row += 1) {
    const seed = noise(first + row, worker.phase);
    const color = colors[Math.floor(seed * colors.length)] ?? "";
    if (color === "") {
      continue;
    }
    const indent = Math.floor(seed * 97) % 3;
    const room = glass.width - 2 - indent;
    const width = Math.min(room, 2 + (Math.floor(seed * 193) % 6));
    const x = corner.x + 3 + indent;
    box(frame, { x, y: corner.y + 2 + row * 2, width, height: 1 }, ink(palette, color));
  }
}

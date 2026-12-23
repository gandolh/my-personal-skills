import { expect, test } from "claude-code/testing";

import type { Member } from "../world/actors";
import { SCENE_ROWS } from "../world/tank";
import { createWorld, step } from "../world/world";
import type { Canvas } from "./canvas";
import { createCanvas, createPalette, ink } from "./canvas";
import { paintPicture } from "./picture";
import type { Picture } from "./sprites";
import type { Tile } from "./tiles";
import { changedTiles, createTiles } from "./tiles";

const CELL = { width: 8, height: 16 };

const COLUMNS = 60;

const SIZE = { columns: COLUMNS, rows: SCENE_ROWS };

function member(id: string, mood: Member["mood"]): Member {
  return { id, name: id, character: "walker", tint: "blue", mood, doing: "file" };
}

/** The pixels of the frame that lie under a tile. */
function under(frame: Canvas, tile: Tile): string {
  const rows = Array.from({ length: tile.height }, (_, y) => {
    const from = (tile.y + y) * frame.width + tile.x;
    return frame.data.slice(from, from + tile.width).join(" ");
  });
  return rows.join(",");
}

/** Each frame of the same minute, painted into one picture. */
function* minute(before: Picture | null): Generator<Picture> {
  const members = [member("main", "work"), member("a1", "idle"), member("a2", "done"), member("a3", "wait")];
  const world = createWorld(COLUMNS, members, false);
  let picture = before;
  for (let at = 0; at < 60_000; at += 250) {
    picture = paintPicture(picture, world, 12, 12);
    yield picture;
    step(world, 250);
  }
}

test("tiles: a minute of the scene names just the tiles that changed, and they show the frame", () => {
  // Played once before, so every color is in the palette and in every file.
  const picture = [...minute(null)].at(-1)!;
  const tiles = createTiles(picture.palette, SIZE, CELL);
  const seen = new Map<string, string>();
  let quietRows = 0;
  for (const { frame } of minute(picture)) {
    const changed = changedTiles(tiles, frame).map((tile) => tile.key);
    const expected = tiles.all.filter((tile) => under(frame, tile) !== seen.get(tile.key));
    expect(changed).toEqual(expected.map((tile) => tile.key));
    for (const tile of expected) {
      seen.set(tile.key, under(frame, tile));
    }
    quietRows += tiles.rows.filter((row) => !row.some((tile) => changed.includes(tile.key))).length;
  }
  expect(quietRows).toBeGreaterThan(0);
  const fresh = createTiles(picture.palette, SIZE, CELL);
  changedTiles(fresh, picture.frame);
  expect(tiles.all.map((tile) => tile.png)).toEqual(fresh.all.map((tile) => tile.png));
});

test("tiles: one pixel in the last row of tiles is one changed tile", () => {
  const palette = createPalette();
  const [grass, flower] = [ink(palette, "#224422"), ink(palette, "#EE9CBC")];
  const frame = createCanvas(COLUMNS * 4, SCENE_ROWS * 8);
  frame.data.fill(grass);
  const tiles = createTiles(palette, SIZE, CELL);
  expect(changedTiles(tiles, frame)).toHaveLength(40);
  expect(changedTiles(tiles, frame)).toHaveLength(0);
  frame.data[frame.data.length - 1] = flower;
  expect(changedTiles(tiles, frame).map((tile) => tile.key)).toEqual(["tile-3-9"]);
  frame.data[0] = flower;
  frame.data[frame.data.length - 1] = grass;
  expect(changedTiles(tiles, frame).map((tile) => tile.key)).toEqual(["tile-0-0", "tile-3-9"]);
});

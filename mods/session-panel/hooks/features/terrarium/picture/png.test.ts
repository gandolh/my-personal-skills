import { expect, test } from "claude-code/testing";

import type { Member } from "../world/actors";
import { CHARACTER_NAMES } from "../world/art";
import { SCENE_ROWS } from "../world/tank";
import { createWorld, step } from "../world/world";
import type { Canvas, Palette } from "./canvas";
import { paintPicture } from "./picture";
import type { Picture } from "./sprites";
import type { Tile, Tiles } from "./tiles";
import { changedTiles, createTiles } from "./tiles";

type Cell = Tiles["cell"];

type Shown = { size: string; palette: string; rows: Uint8Array };

const MOODS: readonly Member["mood"][] = ["work", "idle", "wait", "ask", "done", "fail", "sleep"];

/** Each cell size with the scenes it is tried on, and how many tiles those have. */
const CELLS: readonly { cell: Cell; scenes: number; count: number }[] = [
  // 7, 8, 10, 10 and 12 tiles across, 4 down, and each width twice.
  { cell: { width: 6, height: 12 }, scenes: 10, count: 376 },
  { cell: { width: 8, height: 16 }, scenes: 10, count: 376 },
  { cell: { width: 10, height: 20 }, scenes: 10, count: 376 },
  { cell: { width: 12, height: 24 }, scenes: 10, count: 376 },
  // No whole number of the terminal's pixels for one of the scene's.
  { cell: { width: 7, height: 15 }, scenes: 2, count: 60 },
  { cell: { width: 11, height: 25 }, scenes: 2, count: 60 },
  // A row is shown five times, so more is repeated than one order of deflate can say.
  { cell: { width: 12, height: 36 }, scenes: 2, count: 60 },
];

/** Ten scenes: other widths, hours and casts, each some seconds into its story. */
const SCENES = Array.from({ length: 10 }, (_, index) => ({
  columns: [40, 43, 57, 60, 72][index % 5]!,
  hour: [12, 19, 23][index % 3]!,
  seconds: index * 2,
  cast: 1 + (index % 5),
}));

type Scene = (typeof SCENES)[number];

function frameOf({ columns, hour, seconds, cast }: Scene): Picture {
  const members = Array.from({ length: cast }, (_, index) => ({
    id: index === 0 ? "main" : `a${index}`,
    name: `Task ${index}`,
    character: CHARACTER_NAMES[index % CHARACTER_NAMES.length]!,
    tint: "blue" as const,
    mood: MOODS[(index + seconds) % MOODS.length]!,
    doing: "file" as const,
  }));
  const world = createWorld(columns, members, false);
  for (let at = 0; at < seconds; at += 1) {
    step(world, 1000);
  }
  return paintPicture(null, world, hour, 12);
}

const frames = new Map<Scene, Picture>();

/** Each scene is painted once for all the cell sizes. */
function kept(scene: Scene): Picture {
  const picture = frames.get(scene) ?? frameOf(scene);
  frames.set(scene, picture);
  return picture;
}

function artOf(frame: Canvas, tile: Tile): Uint8Array {
  const art = new Uint8Array(tile.width * tile.height);
  for (let y = 0; y < tile.height; y += 1) {
    const from = (tile.y + y) * frame.width + tile.x;
    art.set(frame.data.subarray(from, from + tile.width), y * tile.width);
  }
  return art;
}

function bytesOf(base64: string): Uint8Array {
  return Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0));
}

function textOf(bytes: Uint8Array): string {
  return (Uint8Array.from(bytes) as Uint8Array & { toBase64: () => string }).toBase64();
}

function wordAt(bytes: Uint8Array, at: number): number {
  return ((bytes[at]! << 24) | (bytes[at + 1]! << 16) | (bytes[at + 2]! << 8) | bytes[at + 3]!) >>> 0;
}

/** Reads a PNG as a terminal does, and throws where one of its checksums is wrong. */
function shownBy(png: Uint8Array): Shown {
  const chunks = new Map<string, Uint8Array>();
  for (let at = 8; at < png.length;) {
    const size = wordAt(png, at);
    const name = String.fromCharCode(...png.subarray(at + 4, at + 8));
    if (crcOf(png.subarray(at + 4, at + 8 + size)) !== wordAt(png, at + 8 + size)) {
      throw new Error(`the checksum of ${name} is wrong`);
    }
    chunks.set(name, png.subarray(at + 8, at + 8 + size));
    at += size + 12;
  }
  const header = chunks.get("IHDR")!;
  const [width, height] = [wordAt(header, 0), wordAt(header, 4)];
  const packed = chunks.get("IDAT")!;
  const rows = inflated(packed.subarray(2, -4), (width + 1) * height);
  if (adlerOf(rows) !== wordAt(packed, packed.length - 4)) {
    throw new Error("the checksum of the pixels is wrong");
  }
  return { size: `${width}x${height}`, palette: textOf(chunks.get("PLTE")!), rows };
}

/** The checksum of one byte, worked out bit by bit as the PNG specification says. */
const CRC_OF_BYTE = Array.from({ length: 256 }, (_, byte) => {
  let crc = byte;
  for (let bit = 0; bit < 8; bit += 1) {
    crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  return crc;
});

function crcOf(bytes: Uint8Array): number {
  const { length } = bytes;
  let crc = -1;
  for (let index = 0; index < length; index += 1) {
    crc = CRC_OF_BYTE[(crc ^ bytes[index]!) & 0xff]! ^ (crc >>> 8);
  }
  return ~crc >>> 0;
}

function adlerOf(bytes: Uint8Array): number {
  const { length } = bytes;
  let a = 1;
  let b = 0;
  for (let index = 0; index < length; index += 1) {
    a += bytes[index]!;
    b += a;
  }
  a %= 65_521;
  b %= 65_521;
  return ((b << 16) | a) >>> 0;
}

/** Deflate without its third kind of block, by RFC 1951. */
function inflated(packed: Uint8Array, size: number): Uint8Array {
  const result = new Uint8Array(size);
  let filled = 0;
  let at = 0;
  const bit = (): number => {
    const value = (packed[at >> 3]! >> (at & 7)) & 1;
    at += 1;
    return value;
  };
  const number = (width: number): number => {
    let value = 0;
    for (let index = 0; index < width; index += 1) {
      value |= bit() << index;
    }
    return value;
  };
  const code = (width: number, start = 0): number => {
    let value = start;
    for (let index = 0; index < width; index += 1) {
      value = (value << 1) | bit();
    }
    return value;
  };
  const symbol = (): number => {
    const short = code(7);
    if (short < 24) {
      return 256 + short;
    }
    const long = code(1, short);
    if (long < 192) {
      return long - 48;
    }
    return long < 200 ? 280 + long - 192 : 144 + code(1, long) - 400;
  };
  const plain = (): void => {
    at = (at + 7) & ~7;
    const length = number(16);
    if ((number(16) ^ 0xffff) !== length) {
      throw new Error("a plain block has a wrong length");
    }
    result.set(packed.subarray(at >> 3, (at >> 3) + length), filled);
    filled += length;
    at += length * 8;
  };
  const copied = (value: number): void => {
    const wide = value < 265 || value === 285 ? 0 : (value - 261) >> 2;
    const base = value < 265 ? value - 254 : 3 + ((4 + ((value - 265) & 3)) << wide);
    const length = value === 285 ? 258 : base + number(wide);
    const far = code(5);
    const more = far < 4 ? 0 : (far >> 1) - 1;
    const distance = far < 4 ? far + 1 : 1 + ((2 + (far & 1)) << more) + number(more);
    for (let left = length; left > 0;) {
      const part = Math.min(left, distance);
      result.copyWithin(filled, filled - distance, filled - distance + part);
      filled += part;
      left -= part;
    }
  };
  for (let isLast = false; !isLast;) {
    isLast = bit() === 1;
    const kind = number(2);
    if (kind === 0) {
      plain();
      continue;
    }
    if (kind !== 1) {
      throw new Error(`a block of kind ${kind}`);
    }
    for (let value = symbol(); value !== 256; value = symbol()) {
      if (value > 256) {
        copied(value);
      } else {
        result[filled] = value;
        filled += 1;
      }
    }
  }
  if (filled !== size) {
    throw new Error(`${filled} bytes in place of ${size}`);
  }
  return result;
}

/** What the writer before this one showed: every pixel of the terminal, worked out one by one. */
function enlarged(palette: Palette, art: Uint8Array, tile: Tile, cell: Cell): Shown {
  const width = tile.columns * cell.width;
  const height = tile.rows * cell.height;
  const rows = new Uint8Array((width + 1) * height);
  const columns = Array.from({ length: width }, (_, x) => Math.floor((x * tile.width) / width));
  for (let y = 0; y < height; y += 1) {
    const from = Math.floor((y * tile.height) / height) * tile.width;
    rows.set(
      columns.map((x) => art[from + x]!),
      y * (width + 1) + 1,
    );
  }
  const colors = palette.colors.flatMap((color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)));
  return { size: `${width}x${height}`, palette: textOf(Uint8Array.from(colors)), rows };
}

function isSame(a: Shown, b: Shown): boolean {
  return a.size === b.size && a.palette === b.palette && textOf(a.rows) === textOf(b.rows);
}

for (const { cell, scenes, count } of CELLS) {
  test(`png: ${scenes} scenes show the scene's own pixels as sharp blocks, in a cell of ${cell.width}x${cell.height}`, () => {
    let found = 0;
    for (const scene of SCENES.slice(0, scenes)) {
      const { palette, frame } = kept(scene);
      const tiles = createTiles(palette, { columns: scene.columns, rows: SCENE_ROWS }, cell);
      for (const tile of changedTiles(tiles, frame)) {
        const shown = shownBy(bytesOf(tile.png));
        const art = artOf(frame, tile);
        if (!isSame(shown, enlarged(palette, art, tile, cell))) {
          throw new Error(`${tile.key} at ${scene.columns} columns differs`);
        }
        found += 1;
      }
    }
    expect(found).toBe(count);
  });
}

test("png: one pixel of another color is another picture", () => {
  const cell = { width: 8, height: 16 };
  const { palette, frame } = frameOf(SCENES[0]!);
  const [tile] = changedTiles(createTiles(palette, { columns: 40, rows: SCENE_ROWS }, cell), frame);
  const art = artOf(frame, tile!);
  const shown = shownBy(bytesOf(tile!.png));
  expect(isSame(shown, enlarged(palette, art, tile!, cell))).toBe(true);
  art[300] = art[300]! + 1;
  expect(isSame(shown, enlarged(palette, art, tile!, cell))).toBe(false);
});

test("png: a tile takes less than half the bytes of the pixels it shows", () => {
  const cell = { width: 12, height: 24 };
  const { palette, frame } = frameOf(SCENES[3]!);
  for (const tile of changedTiles(createTiles(palette, { columns: 60, rows: SCENE_ROWS }, cell), frame)) {
    // Beside the pixels a file holds 3 bytes a color and 69 more.
    const pixels = bytesOf(tile.png).length - palette.colors.length * 3 - 69;
    expect(pixels).toBeLessThan((72 * 72) / 2);
  }
});

import type { Palette } from "./canvas";

/** Pixels of the scene, each the number of a color in the palette. */
type Art = { pixels: Uint8Array; width: number; height: number };

/** Gives a PNG of `width` by `height` that shows the art, each of its pixels a sharp block. */
export type PngWriter = (art: Art, width: number, height: number) => Uint8Array;

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const INDEXED = [8, 3, 0, 0, 0];

const CHUNK_ROOM = 12;

const ADLER = 65_521;

/** Before a row: its length twice, then the byte that says the row is stored as it is. */
const ROW_ROOM = 5;

/** After the last row: an empty block, then an empty last one. */
const LAST_BLOCKS = [0, 0, 0xff, 0xff, 1, 0, 0, 0xff, 0xff];

/** The most bytes that one order of deflate repeats, and the fewest. */
const MAX_REPEAT = 258;

const MIN_REPEAT = 3;

const CRC_TABLES = crcTables();

/** What every tile of one shape shares. */
type Shape = {
  head: Uint8Array;
  /** Where each column of the art starts in a row of the picture, and where the last one ends. */
  edges: readonly number[];
  /** How many rows of the picture each row of the art fills. */
  counts: readonly number[];
  /** What says "the last row again" after a row, by how many rows it fills. */
  orders: ReadonlyMap<number, Uint8Array>;
};

/**
 * Stores each row of the art once and lets the PNG repeat it. A mod's JavaScript has no compiler, so nothing here walks
 * the enlarged picture: both checksums come from the art, too.
 */
export function pngWriter(palette: Palette): PngWriter {
  const shapes = new Map<string, Shape>();
  const end = chunk("IEND", new Uint8Array(0));
  return (art, width, height) => {
    const key = `${width} ${height} ${art.width} ${art.height} ${palette.colors.length}`;
    const shape = shapes.get(key) ?? shapeOf(palette, art, width, height);
    shapes.set(key, shape);
    return joined([shape.head, chunk("IDAT", packed(art, width, shape)), end]);
  };
}

function shapeOf(palette: Palette, art: Art, width: number, height: number): Shape {
  const tops = edgesOf(art.height, height);
  const counts = tops.slice(1).map((top, y) => top - tops[y]!);
  return {
    head: headOf(palette, width, height),
    edges: edgesOf(art.width, width),
    counts,
    orders: new Map(counts.map((count) => [count, repeatOrder(width + 1, count - 1)])),
  };
}

function edgesOf(parts: number, size: number): number[] {
  return Array.from({ length: parts + 1 }, (_, index) => Math.ceil((index * size) / parts));
}

function packed({ pixels, width: columns }: Art, width: number, { edges, counts, orders }: Shape): Uint8Array {
  const size = width + 1;
  const room = counts.reduce((sum, count) => sum + ROW_ROOM + width + orders.get(count)!.length, 0);
  const body = new Uint8Array(3 + room + LAST_BLOCKS.length + 4);
  body.set([0x78, 0x01]);
  let at = 3;
  let a = 1;
  let b = 0;
  for (let y = 0; y < counts.length; y += 1) {
    body[at] = size;
    body[at + 1] = size >> 8;
    body[at + 2] = ~size;
    body[at + 3] = ~size >> 8;
    const row = at + ROW_ROOM;
    const first = y * columns;
    // What the row adds to the two sums of Adler's checksum, a run of one color at a time.
    let sum = 0;
    let weighted = 0;
    for (let x = 0; x < columns;) {
      const color = pixels[first + x]!;
      const from = edges[x]!;
      do {
        x += 1;
      } while (x < columns && pixels[first + x] === color);
      const to = edges[x]!;
      body.fill(color, row + from, row + to);
      const added = color * (to - from);
      sum += added;
      weighted += added * (width - (from + to - 1) / 2);
    }
    const count = counts[y]!;
    for (let index = 0; index < count; index += 1) {
      b += size * a + weighted;
      a += sum;
    }
    a %= ADLER;
    b %= ADLER;
    const order = orders.get(count)!;
    body.set(order, row + width);
    at = row + width + order.length;
  }
  body.set(LAST_BLOCKS, at);
  writeWord(body, at + LAST_BLOCKS.length, ((b << 16) | a) >>> 0);
  return body;
}

/** A block of deflate that says: the last `size` bytes again, `times` times. It ends in the start of a stored block. */
function repeatOrder(size: number, times: number): Uint8Array {
  const bits: number[] = [];
  if (times > 0) {
    bits.push(0, 1, 0);
    for (let left = size * times; left > 0;) {
      const length = left <= MAX_REPEAT ? left : Math.min(MAX_REPEAT, left - MIN_REPEAT);
      bits.push(...lengthBits(length), ...distanceBits(size));
      left -= length;
    }
    bits.push(...highFirst(0, 7));
  }
  bits.push(0, 0, 0);
  const bytes = new Uint8Array(Math.ceil(bits.length / 8));
  bits.forEach((bit, index) => {
    bytes[index >> 3]! |= bit << (index & 7);
  });
  return bytes;
}

/** A length in deflate's fixed codes, by the table in RFC 1951, 3.2.5. */
function lengthBits(length: number): number[] {
  if (length === MAX_REPEAT) {
    return highFirst(0b11000101, 8);
  }
  if (length <= 10) {
    return highFirst(length - 2, 7);
  }
  const value = length - MIN_REPEAT;
  const extra = highestBit(value) - 2;
  const code = 5 + 4 * extra + ((value >> extra) & 3);
  const bits = code < 24 ? highFirst(code, 7) : highFirst(0b11000000 + code - 24, 8);
  return [...bits, ...lowFirst(value, extra)];
}

/** A distance of three bytes or more, by the same table. */
function distanceBits(distance: number): number[] {
  const value = distance - 1;
  const extra = highestBit(value) - 1;
  return [...highFirst(2 * extra + 2 + ((value >> extra) & 1), 5), ...lowFirst(value, extra)];
}

function highestBit(value: number): number {
  return 31 - Math.clz32(value);
}

function highFirst(value: number, width: number): number[] {
  return lowFirst(value, width).reverse();
}

function lowFirst(value: number, width: number): number[] {
  return Array.from({ length: width }, (_, index) => (value >> index) & 1);
}

function headOf(palette: Palette, width: number, height: number): Uint8Array {
  const header = new Uint8Array(8 + INDEXED.length);
  writeWord(header, 0, width);
  writeWord(header, 4, height);
  header.set(INDEXED, 8);
  const colors = palette.colors.flatMap((color) => [
    parseInt(color.slice(1, 3), 16),
    parseInt(color.slice(3, 5), 16),
    parseInt(color.slice(5, 7), 16),
  ]);
  return joined([Uint8Array.from(SIGNATURE), chunk("IHDR", header), chunk("PLTE", Uint8Array.from(colors))]);
}

function chunk(name: string, body: Uint8Array): Uint8Array {
  const result = new Uint8Array(body.length + CHUNK_ROOM);
  writeWord(result, 0, body.length);
  for (let index = 0; index < name.length; index += 1) {
    result[4 + index] = name.charCodeAt(index);
  }
  result.set(body, 8);
  const stop = body.length + 8;
  const [last, third, second, first] = CRC_TABLES;
  const words = new Int32Array(result.buffer, 0, stop >> 2);
  let crc = -1;
  for (let index = 1; index < words.length; index += 1) {
    crc ^= words[index]!;
    crc = first[crc & 0xff]! ^ second[(crc >>> 8) & 0xff]! ^ third[(crc >>> 16) & 0xff]! ^ last[crc >>> 24]!;
  }
  for (let index = words.length * 4; index < stop; index += 1) {
    crc = last[(crc ^ result[index]!) & 0xff]! ^ (crc >>> 8);
  }
  writeWord(result, stop, ~crc >>> 0);
  return result;
}

/** The checksum takes four bytes a turn: a table for the last of the four, then one for each byte that more follow. */
function crcTables(): readonly [Int32Array, Int32Array, Int32Array, Int32Array] {
  const last = Int32Array.from({ length: 256 }, (_, index) => {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    return value;
  });
  const before = (table: Int32Array): Int32Array => table.map((value) => last[value & 0xff]! ^ (value >>> 8));
  const third = before(last);
  const second = before(third);
  return [last, third, second, before(second)];
}

function writeWord(target: Uint8Array, at: number, value: number): void {
  target.set([value >>> 24, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff], at);
}

function joined(parts: readonly Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

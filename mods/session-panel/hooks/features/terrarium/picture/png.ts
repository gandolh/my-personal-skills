import type { Palette } from "./canvas";

export type PngWriter = (pixels: Uint8Array, width: number, height: number) => Uint8Array;

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const INDEXED = [8, 3, 0, 0, 0];

const CHUNK_ROOM = 12;

const ZLIB_ROOM = 11;

const ADLER = 65_521;

const ADLER_RUN = 3800;

const CRC_TABLE = Int32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  return value;
});

/** Packs nothing: a mod's JavaScript has no compiler, and small tiles need none. */
export function pngWriter(palette: Palette): PngWriter {
  const heads = new Map<string, Uint8Array>();
  const end = chunk("IEND", new Uint8Array(0));
  return (pixels, width, height) => {
    const key = `${width} ${height} ${palette.colors.length}`;
    const head = heads.get(key) ?? headOf(palette, width, height);
    heads.set(key, head);
    return joined([head, chunk("IDAT", stored(pixels, width, height)), end]);
  };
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

function stored(pixels: Uint8Array, width: number, height: number): Uint8Array {
  const size = (width + 1) * height;
  const body = new Uint8Array(size + ZLIB_ROOM);
  body.set([0x78, 0x01, 0x01, size & 0xff, size >> 8]);
  body.set([~size & 0xff, (~size >> 8) & 0xff], 5);
  for (let y = 0; y < height; y += 1) {
    const row = pixels.subarray(y * width, (y + 1) * width);
    body.set(row, 7 + y * (width + 1) + 1);
  }
  let a = 1;
  let b = 0;
  for (let start = 7; start < 7 + size; start += ADLER_RUN) {
    const stop = Math.min(7 + size, start + ADLER_RUN);
    for (let index = start; index < stop; index += 1) {
      a += body[index]!;
      b += a;
    }
    a %= ADLER;
    b %= ADLER;
  }
  writeWord(body, 7 + size, ((b << 16) | a) >>> 0);
  return body;
}

function chunk(name: string, body: Uint8Array): Uint8Array {
  const result = new Uint8Array(body.length + CHUNK_ROOM);
  writeWord(result, 0, body.length);
  for (let index = 0; index < name.length; index += 1) {
    result[4 + index] = name.charCodeAt(index);
  }
  result.set(body, 8);
  const table = CRC_TABLE;
  const stop = body.length + 8;
  let crc = -1;
  for (let index = 4; index < stop; index += 1) {
    crc = table[(crc ^ result[index]!) & 0xff]! ^ (crc >>> 8);
  }
  writeWord(result, stop, ~crc >>> 0);
  return result;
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

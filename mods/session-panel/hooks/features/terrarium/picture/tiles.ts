import type { Canvas, Palette } from "./canvas";
import type { PngWriter } from "./png";
import { pngWriter } from "./png";
import { CELL_ART } from "./view";

export type Tile = {
  key: string;
  columns: number;
  rows: number;
  x: number;
  y: number;
  width: number;
  height: number;
  pixels: string;
  png: string;
};

export type Tiles = {
  rows: readonly (readonly Tile[])[];
  all: readonly Tile[];
  write: PngWriter;
  known: Map<string, string>;
  cell: { width: number; height: number };
};

export const TILE_COLUMNS = 6;

export const TILE_ROWS = 3;

const MAX_KNOWN = 240;

export function createTiles(
  palette: Palette,
  size: { columns: number; rows: number },
  cell: { width: number; height: number },
): Tiles {
  const rows = steps(size.rows, TILE_ROWS).map((top, down) =>
    steps(size.columns, TILE_COLUMNS).map((left, across) => {
      const columns = Math.min(TILE_COLUMNS, size.columns - left);
      const height = Math.min(TILE_ROWS, size.rows - top);
      return {
        key: `tile-${down}-${across}`,
        columns,
        rows: height,
        x: left * CELL_ART.width,
        y: top * CELL_ART.height,
        width: columns * CELL_ART.width,
        height: height * CELL_ART.height,
        pixels: "",
        png: "",
      };
    }),
  );
  return {
    rows,
    all: rows.flat(),
    write: pngWriter(palette),
    known: new Map(),
    cell,
  };
}

/** Reads the frame into the tiles and names the ones that look different now. */
export function changedTiles(tiles: Tiles, frame: Canvas): Tile[] {
  return tiles.all.filter((tile) => {
    const pixels = new Uint8Array(tile.width * tile.height);
    for (let y = 0; y < tile.height; y += 1) {
      const from = (tile.y + y) * frame.width + tile.x;
      pixels.set(frame.data.subarray(from, from + tile.width), y * tile.width);
    }
    const seen = base64(pixels);
    if (seen === tile.pixels) {
      return false;
    }
    tile.pixels = seen;
    const key = `${tile.width} ${seen}`;
    const png = tiles.known.get(key) ?? base64(written(tiles, tile, pixels));
    if (tiles.known.size >= MAX_KNOWN) {
      tiles.known.clear();
    }
    tiles.known.set(key, png);
    tile.png = png;
    return true;
  });
}

/** Blows the art up to the terminal's own pixels, so no edge gets blurred. */
function written(tiles: Tiles, tile: Tile, art: Uint8Array): Uint8Array {
  const width = tile.columns * tiles.cell.width;
  const height = tile.rows * tiles.cell.height;
  const pixels = new Uint8Array(width * height);
  let last = -1;
  for (let y = 0; y < height; y += 1) {
    const from = Math.floor((y * tile.height) / height) * tile.width;
    const row = y * width;
    if (from === last) {
      pixels.copyWithin(row, row - width, row);
      continue;
    }
    last = from;
    for (let x = 0; x < width; x += 1) {
      pixels[row + x] = art[from + Math.floor((x * tile.width) / width)]!;
    }
  }
  return tiles.write(pixels, width, height);
}

function steps(size: number, by: number): number[] {
  return Array.from({ length: Math.ceil(size / by) }, (_, index) => index * by);
}

function base64(bytes: Uint8Array): string {
  return (bytes as Uint8Array & { toBase64: () => string }).toBase64();
}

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
  /** Each row of tiles as it was in the last frame. */
  bands: string[];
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
    bands: [],
    cell,
  };
}

/** Reads the frame into the tiles and names the ones that look different now. */
export function changedTiles(tiles: Tiles, frame: Canvas): Tile[] {
  return changedRows(tiles, frame).filter((tile) => {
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

/** The tiles of the rows where something moved. The other rows are passed over with one comparison each. */
function changedRows({ rows, bands }: Tiles, frame: Canvas): Tile[] {
  return rows.flatMap((row, index) => {
    const { y, height } = row[0]!;
    const band = base64(frame.data.subarray(y * frame.width, (y + height) * frame.width));
    if (band === bands[index]) {
      return [];
    }
    bands[index] = band;
    return row;
  });
}

/** The art at the terminal's own pixels, so no edge gets blurred. */
function written({ write, cell }: Tiles, { columns, rows, width, height }: Tile, pixels: Uint8Array): Uint8Array {
  return write({ pixels, width, height }, columns * cell.width, rows * cell.height);
}

function steps(size: number, by: number): number[] {
  return Array.from({ length: Math.ceil(size / by) }, (_, index) => index * by);
}

function base64(bytes: Uint8Array): string {
  return (bytes as Uint8Array & { toBase64: () => string }).toBase64();
}

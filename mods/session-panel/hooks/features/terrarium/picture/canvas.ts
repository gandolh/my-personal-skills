export type Canvas = { width: number; height: number; data: Uint8Array };

export type Sprite = Canvas & { runs: Int32Array };

export type Palette = { colors: string[]; known: Map<string, number> };

export type Area = { x: number; y: number; width: number; height: number };

export type Spot = { x: number; y: number };

const CLEAR = 0;

const MAX_COLORS = 256;

export function createPalette(): Palette {
  return { colors: ["#000000"], known: new Map() };
}

export function ink(palette: Palette, color: string): number {
  const known = palette.known.get(color);
  if (known !== undefined) {
    return known;
  }
  if (palette.colors.length >= MAX_COLORS) {
    return palette.colors.length - 1;
  }
  palette.colors.push(color);
  palette.known.set(color, palette.colors.length - 1);
  return palette.colors.length - 1;
}

export function createCanvas(width: number, height: number): Canvas {
  return { width, height, data: new Uint8Array(width * height) };
}

export function put(canvas: Canvas, x: number, y: number, color: number): void {
  if (x >= 0 && x < canvas.width && y >= 0 && y < canvas.height) {
    canvas.data[y * canvas.width + x] = color;
  }
}

export function box(canvas: Canvas, area: Area, color: number): void {
  const from = Math.max(0, area.x);
  const to = Math.min(canvas.width, area.x + area.width);
  const bottom = Math.min(canvas.height, area.y + area.height);
  for (let y = Math.max(0, area.y); y < bottom && to > from; y += 1) {
    const row = y * canvas.width;
    canvas.data.fill(color, row + from, row + to);
  }
}

/** A flat box with one darker strip on its right: the light comes from the left. */
export function block(canvas: Canvas, area: Area, [base, shade]: readonly [number, number], strip: number): void {
  box(canvas, area, base);
  const width = Math.min(strip, area.width);
  box(canvas, { ...area, x: area.x + area.width - width, width }, shade);
}

/** Rows of the given widths, one under the other, around one middle. */
export function stack(
  canvas: Canvas,
  top: { middle: number; y: number },
  widths: readonly number[],
  tones: readonly [number, number],
  strip: number,
): void {
  widths.forEach((width, row) => {
    const x = top.middle - Math.floor(width / 2);
    block(canvas, { x, y: top.y + row, width, height: 1 }, tones, strip);
  });
}

export function stampGrid(
  canvas: Canvas,
  grid: readonly string[],
  inks: Readonly<Record<string, number>>,
  spot: Spot,
): void {
  grid.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx += 1) {
      const color = inks[row[dx] ?? "."];
      if (color !== undefined) {
        put(canvas, spot.x + dx, spot.y + dy, color);
      }
    }
  });
}

/** The runs of drawn pixels, three numbers each: row, first column, length. */
export function toSprite(canvas: Canvas): Sprite {
  const runs: number[] = [];
  for (let y = 0; y < canvas.height; y += 1) {
    const row = y * canvas.width;
    let start = -1;
    for (let x = 0; x <= canvas.width; x += 1) {
      const isDrawn = x < canvas.width && canvas.data[row + x] !== CLEAR;
      if (isDrawn && start < 0) {
        start = x;
      }
      if (!isDrawn && start >= 0) {
        runs.push(y, start, x - start);
        start = -1;
      }
    }
  }
  return { ...canvas, runs: Int32Array.from(runs) };
}

export function draw(canvas: Canvas, sprite: Sprite, spot: Spot, height = sprite.height): void {
  const { runs, data: from, width: step } = sprite;
  const { data, width, height: bottom } = canvas;
  for (let index = 0; index < runs.length; index += 3) {
    const row = runs[index]!;
    const y = spot.y + row;
    if (y < 0 || y >= bottom || row >= height) {
      continue;
    }
    const left = runs[index + 1]!;
    const x = Math.max(0, spot.x + left);
    const end = Math.min(width, spot.x + left + runs[index + 2]!);
    if (end > x) {
      const start = row * step + x - spot.x;
      data.set(from.subarray(start, start + end - x), y * width + x);
    }
  }
}

export function mirrored(canvas: Canvas): Canvas {
  const { width, height } = canvas;
  const result = createCanvas(width, height);
  for (let y = 0; y < height; y += 1) {
    const row = canvas.data.slice(y * width, (y + 1) * width).reverse();
    result.data.set(row, y * width);
  }
  return result;
}

/** Swaps every colour in an area for the one the table gives. */
export function recolor(canvas: Canvas, area: Area, table: Uint8Array): void {
  const { data, width, height } = canvas;
  const from = Math.max(0, area.x);
  const to = Math.min(width, area.x + area.width);
  const bottom = Math.min(height, area.y + area.height);
  for (let y = Math.max(0, area.y); y < bottom; y += 1) {
    for (let index = y * width + from; index < y * width + to; index += 1) {
      data[index] = table[data[index]!]!;
    }
  }
}

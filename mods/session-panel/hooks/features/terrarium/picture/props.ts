import type { Canvas, Palette, Spot } from "./canvas";
import { block, box, createCanvas, draw, ink, put, stack, stampGrid, toSprite } from "./canvas";
import type { Size } from "./figure";
import type { Light } from "./light";

/** Gives a color its number, dimmed by the light of the hour. */
export type Paint = (color: string) => number;

export type Drawn = { canvas: Canvas; foot: Spot };

const COLORS = {
  cap: ["#D9594C", "#B34238"],
  stem: ["#F1E4C6", "#D2BF98"],
  wood: ["#9A6E4B", "#7A5438"],
  ring: ["#C99B6C", "#B08357"],
  stone: ["#98A3A8", "#77838A"],
  bush: ["#4F9A55", "#3A7A45"],
  shell: ["#C3CAD4", "#949DAB"],
} as const;

const LAPTOPS: Readonly<Record<Size, { width: number; height: number }>> = {
  small: { width: 8, height: 5 },
  middle: { width: 10, height: 6 },
  large: { width: 12, height: 8 },
};

const STUMPS: Readonly<Record<Size, { width: number; height: number }>> = {
  small: { width: 10, height: 5 },
  middle: { width: 12, height: 6 },
  large: { width: 16, height: 8 },
};

export function place(canvas: Canvas, drawn: Drawn, spot: Spot): void {
  draw(canvas, toSprite(drawn.canvas), {
    x: spot.x - drawn.foot.x,
    y: spot.y - drawn.foot.y,
  });
}

export function house(paint: Paint, pane: number): Drawn {
  const canvas = createCanvas(32, 30);
  const wood = pair(paint, COLORS.wood);
  const dot = paint("#FFF3E0");
  block(canvas, { x: 7, y: 14, width: 18, height: 16 }, pair(paint, COLORS.stem), 4);
  stack(canvas, { middle: 16, y: 0 }, CAP_ROWS, pair(paint, COLORS.cap), 4);
  box(canvas, { x: 5, y: 14, width: 22, height: 1 }, paint("#8A332D"));
  for (const [x, y, width, height] of DOTS) {
    box(canvas, { x, y, width, height }, dot);
  }
  block(canvas, { x: 13, y: 20, width: 7, height: 10 }, wood, 2);
  box(canvas, { x: 14, y: 19, width: 5, height: 1 }, wood[0]);
  put(canvas, 17, 25, paint("#FFD27A"));
  for (const x of [9, 21]) {
    box(canvas, { x, y: 18, width: 3, height: 4 }, pane);
    box(canvas, { x, y: 22, width: 3, height: 1 }, wood[1]);
  }
  return { canvas, foot: { x: 16, y: 30 } };
}

const CAP_ROWS = [10, 10, 16, 20, 20, 24, 26, 26, 28, 30, 30, 32, 32, 32];

const DOTS: readonly (readonly [number, number, number, number])[] = [
  [13, 1, 4, 3],
  [6, 6, 4, 3],
  [21, 5, 3, 3],
  [14, 8, 3, 3],
  [2, 11, 3, 2],
  [25, 10, 4, 3],
];

export function toadstool(paint: Paint, size: number): Drawn {
  const cap = CAP_SHAPE.map((part) => Math.max(2, Math.round((size * part) / 2) * 2));
  const tall = Math.max(3, Math.round(size / 16));
  const rows = cap.flatMap((width) => Array<number>(Math.max(1, tall - 2)).fill(width));
  const stem = {
    width: Math.max(2, Math.round(size / 3)),
    height: Math.max(2, Math.round(size / 2.6)),
  };
  const canvas = createCanvas(size + 2, rows.length + stem.height);
  const middle = Math.floor(size / 2) + 1;
  const strip = Math.max(1, Math.round(size / 7));
  const area = {
    x: middle - Math.floor(stem.width / 2),
    y: rows.length,
    ...stem,
  };
  block(canvas, area, pair(paint, COLORS.stem), Math.max(1, Math.floor(stem.width / 3)));
  stack(canvas, { middle, y: 0 }, rows, pair(paint, COLORS.cap), strip);
  const dot = paint("#FFF3E0");
  const side = Math.max(1, Math.round(size / 7));
  const top = Math.max(1, Math.floor(rows.length / 4));
  box(canvas, { x: middle - side * 2, y: top, width: side, height: side }, dot);
  box(canvas, { x: middle + side, y: top + 1, width: side, height: side }, dot);
  return { canvas, foot: { x: middle, y: canvas.height } };
}

const CAP_SHAPE = [0.4, 0.7, 0.85, 1, 1];

export function stump(paint: Paint, size: Size): Drawn {
  const { width, height } = STUMPS[size];
  const canvas = createCanvas(width + 2, height + 2);
  const wood = pair(paint, COLORS.wood);
  const ring = pair(paint, COLORS.ring);
  const strip = size === "small" ? 2 : 3;
  block(canvas, { x: 1, y: 1, width, height: height + 1 }, wood, strip);
  box(canvas, { x: 0, y: height + 1, width: width + 2, height: 1 }, wood[1]);
  box(canvas, { x: 2, y: 0, width: width - 2, height: 1 }, ring[0]);
  box(canvas, { x: 1, y: 1, width, height: 1 }, ring[0]);
  box(canvas, { x: 4, y: 1, width: width - 7, height: 1 }, ring[1]);
  for (let x = 3; x < width - strip; x += 4) {
    box(canvas, { x, y: 4, width: 1, height: height - 4 }, wood[1]);
  }
  return { canvas, foot: { x: Math.floor(width / 2) + 1, y: height + 2 } };
}

export function laptop(paint: Paint, size: Size): Drawn {
  const { width, height } = LAPTOPS[size];
  const canvas = createCanvas(width + 2, height + 1);
  const shell = pair(paint, COLORS.shell);
  box(canvas, { x: 1, y: 0, width, height }, shell[0]);
  box(canvas, { x: 2, y: 1, width: width - 2, height: height - 1 }, paint("#141B2A"));
  box(canvas, { x: 0, y: height, width: width + 2, height: 1 }, shell[1]);
  return { canvas, foot: { x: Math.floor(width / 2) + 1, y: height + 1 } };
}

/** The dark part of the screen, seen from the laptop's top left corner. */
export function glassOf(size: Size): { width: number; height: number } {
  const { width, height } = LAPTOPS[size];
  return { width: width - 2, height: height - 1 };
}

export function stone(paint: Paint, isWide: boolean): Drawn {
  const canvas = createCanvas(9, 4);
  const rows = isWide ? [4, 6, 8, 8] : [2, 4, 5];
  const tones = pair(paint, COLORS.stone);
  stack(canvas, { middle: 4, y: 4 - rows.length }, rows, tones, 2);
  return { canvas, foot: { x: 4, y: 4 } };
}

export function bush(paint: Paint, isWide: boolean, berry: string): Drawn {
  const rows = isWide ? [6, 10, 10, 14, 16, 16, 16] : [4, 8, 8, 10, 10];
  const canvas = createCanvas(18, rows.length);
  stack(canvas, { middle: 9, y: 0 }, rows, pair(paint, COLORS.bush), 3);
  const light = paint("#7DC06F");
  const dot = paint(berry);
  const left = isWide ? 3 : 5;
  box(canvas, { x: left + 3, y: 1, width: 2, height: 1 }, light);
  box(canvas, { x: left + 1, y: 3, width: 2, height: 1 }, light);
  put(canvas, left + 5, 3, dot);
  if (isWide) {
    box(canvas, { x: 9, y: 4, width: 2, height: 1 }, light);
    put(canvas, 4, 5, dot);
    put(canvas, 12, 2, dot);
  }
  return { canvas, foot: { x: 9, y: rows.length } };
}

const FLOWER = [".p.", "phP", ".P.", ".s."];

export function flower(paint: Paint, color: string, shade: string): Drawn {
  const canvas = createCanvas(3, 4);
  const colors = {
    p: paint(color),
    P: paint(shade),
    h: paint("#FFD95E"),
    s: paint(COLORS.bush[1]),
  };
  stampGrid(canvas, FLOWER, colors, { x: 0, y: 0 });
  return { canvas, foot: { x: 1, y: 4 } };
}

/** A plant right in front of the glass: broad leaves that climb in steps. */
export function closePlant(palette: Palette, light: Light, size: number): Drawn {
  const canvas = createCanvas(size * 2, size);
  const [edge, dark, base, rib] = inks(palette, light.near);
  for (const [lean, reach, broad] of LEAVES) {
    const count = Math.floor((size * reach) / 2);
    const steps = Array.from({ length: count }, (_, step) => {
      const part = step / count;
      const bow = Math.sin(Math.PI * (0.2 + part * 0.75));
      const x = size + Math.round(lean * size * part ** 1.3);
      const y = size - 2 - step * 2;
      return { x, y, half: Math.max(1, Math.round(size * broad * bow)) };
    });
    for (const { x, y, half } of steps) {
      const width = half * 2 + 3;
      box(canvas, { x: x - half - 1, y: y - 1, width, height: 4 }, edge!);
    }
    for (const { x, y, half } of steps) {
      box(canvas, { x: x - half, y, width: half, height: 2 }, base!);
      box(canvas, { x, y, width: half + 1, height: 2 }, dark!);
    }
    for (const { x, y } of steps.slice(0, -2)) {
      box(canvas, { x, y, width: 1, height: 2 }, rib!);
    }
  }
  return { canvas, foot: { x: size, y: size } };
}

const LEAVES: readonly (readonly [number, number, number])[] = [
  [-0.7, 0.5, 0.11],
  [0.75, 0.55, 0.11],
  [-0.22, 0.8, 0.13],
  [0.3, 1, 0.13],
];

export function painter(palette: Palette, light: Light): Paint {
  const [veil, share] = light.veil;
  return (color) => ink(palette, share === 0 ? color : mixed(color, veil, share));
}

function mixed(color: string, veil: string, share: number): string {
  const parts = [1, 3, 5].map((at) => {
    const own = parseInt(color.slice(at, at + 2), 16);
    const other = parseInt(veil.slice(at, at + 2), 16);
    const value = Math.round(own + (other - own) * share);
    return value.toString(16).padStart(2, "0");
  });
  return `#${parts.join("")}`;
}

export function pair(paint: Paint, [base, shade]: readonly [string, string]): readonly [number, number] {
  return [paint(base), paint(shade)];
}

export function inks(palette: Palette, colors: readonly string[]): number[] {
  return colors.map((color) => ink(palette, color));
}

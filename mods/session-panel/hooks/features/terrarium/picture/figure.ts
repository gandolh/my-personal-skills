import type { Character, FrameName, Tint } from "../world/art";
import type { Canvas, Palette } from "./canvas";
import { block, box, createCanvas, ink, put, stampGrid } from "./canvas";

export type Face = "calm" | "shut" | "happy" | "hurt" | "wide";

export type Size = "small" | "middle" | "large";

type Wear = "beanie" | "tophat" | "sprout" | "straw" | "headphones" | "flower" | "scarf";

export type Figure = {
  character: Character;
  tint: Tint;
  wear: Wear;
  color: number;
  frame: FrameName;
  face: Face;
  facing: 1 | -1;
  size: Size;
};

type Build = {
  width: number;
  height: number;
  leg: number;
  legWidth: number;
  arm: number;
  eye: number;
  shade: number;
};

type Body = { x: number; y: number; width: number; height: number };

type Pen = {
  canvas: Canvas;
  palette: Palette;
  build: Build;
  tones: readonly [number, number];
  figure: Figure;
};

export const FIGURE_WIDTH = 30;

export const FIGURE_HEIGHT = 32;

export const WEARS: readonly Wear[] = ["sprout", "beanie", "straw", "headphones", "tophat", "flower", "scarf"];

const MIDDLE = 15;

const BUILDS: Readonly<Record<Size, Build>> = {
  large: {
    width: 16,
    height: 11,
    leg: 4,
    legWidth: 2,
    arm: 4,
    eye: 2,
    shade: 2,
  },
  middle: {
    width: 13,
    height: 9,
    leg: 3,
    legWidth: 2,
    arm: 3,
    eye: 2,
    shade: 2,
  },
  small: {
    width: 10,
    height: 7,
    leg: 2,
    legWidth: 1,
    arm: 2,
    eye: 1,
    shade: 1,
  },
};

const TINTS: Readonly<Record<Tint, readonly [string, string]>> = {
  terracotta: ["#CC7F5F", "#AD6A4F"],
  amber: ["#E8B355", "#C68F38"],
  blue: ["#7AA7E0", "#5C86BF"],
  green: ["#96D08C", "#74AE6E"],
};

const KNITS: readonly (readonly [string, string])[] = [
  ["#29427C", "#7097E0"],
  ["#8E3240", "#E08088"],
  ["#2C6A5F", "#79C7B5"],
  ["#63407A", "#B68BD0"],
  ["#8A681C", "#EBC765"],
];

const INKS = {
  eye: "#000000",
  boot: "#D1D1C8",
  sole: "#B3B3A9",
  beak: "#F2A541",
  belly: "#FBF3E0",
  felt: "#51514C",
  feltDark: "#3D3D39",
  leaf: "#8FD36F",
  leafDark: "#5DA148",
  straw: "#EBCB7C",
  strawDark: "#C9A24F",
  petal: "#FFFFFF",
  heart: "#FFC83D",
  metal: "#3E4450",
} as const;

export function drawFigure(palette: Palette, figure: Figure): Canvas {
  const canvas = createCanvas(FIGURE_WIDTH, FIGURE_HEIGHT);
  const [base, shade] = TINTS[figure.tint];
  const pen: Pen = {
    canvas,
    palette,
    build: BUILDS[figure.size],
    tones: [ink(palette, base), ink(palette, shade)],
    figure,
  };
  const body = BODIES[figure.character](pen);
  drawEyes(pen, body);
  WEARING[figure.wear](pen, body);
  return canvas;
}

const BODIES: Readonly<Record<Character, (pen: Pen) => Body>> = {
  walker: drawWalker,
  hopper: drawHopper,
  flyer: drawFlyer,
};

function drawWalker(pen: Pen): Body {
  const { canvas, build, tones, figure, palette } = pen;
  const { frame, facing } = figure;
  const isFlat = frame === "squash";
  const width = build.width + (isFlat ? 2 : 0);
  const height = build.height - (isFlat ? 2 : 0);
  const leg = isFlat ? 1 : build.leg;
  const x = MIDDLE - Math.floor(width / 2);
  const y = FIGURE_HEIGHT - leg - height;
  const last = width - build.legWidth;
  const inner = build.legWidth * 2 - (build.legWidth === 1 ? -1 : 0);
  [0, inner, last - inner, last].forEach((left, index) => {
    const isUp = (frame === "step1" && index % 2 === 0) || (frame === "step2" && index % 2 === 1);
    const area = {
      x: x + left,
      y: y + height,
      width: build.legWidth,
      height: leg - (isUp ? 1 : 0),
    };
    box(canvas, area, tones[index === 3 ? 1 : 0]);
    if (figure.wear === "beanie" && leg > 1) {
      const sole = { ...area, y: area.y + area.height - 1, height: 1 };
      box(canvas, sole, ink(palette, INKS.boot));
      put(canvas, sole.x + (facing > 0 ? sole.width : -1), sole.y, ink(palette, INKS.sole));
    }
  });
  const swing = frame === "step1" ? 1 : frame === "step2" ? -1 : 0;
  const reach = build.arm > 2 ? 2 : 1;
  const armY = y + Math.floor(height / 2) - 1;
  const left = {
    x: x - reach,
    y: armY + swing,
    width: reach,
    height: build.arm,
  };
  box(canvas, left, tones[facing > 0 ? 0 : 1]);
  box(canvas, { ...left, x: x + width, y: armY - swing }, tones[1]);
  block(canvas, { x, y, width, height }, tones, build.shade);
  return { x, y, width, height };
}

const HOPS: Readonly<Record<FrameName, readonly [number, number]>> = {
  stand: [0, 0],
  shut: [0, 0],
  step1: [1, -2],
  step2: [-1, 2],
  squash: [2, -4],
};

function drawHopper(pen: Pen): Body {
  const { canvas, build, tones, figure } = pen;
  const [wider, taller] = HOPS[figure.frame];
  const isSmall = figure.size === "small";
  const width = build.width - 2 + wider;
  const height = Math.max(4, build.height + (isSmall ? taller / 2 : taller));
  const x = MIDDLE - Math.floor(width / 2);
  const y = FIGURE_HEIGHT - 1 - height;
  const ear = isSmall ? 2 : 3;
  const tall = Math.max(1, (isSmall ? 3 : 5) + Math.min(0, taller));
  for (const [index, left] of [1, width - ear - 1].entries()) {
    const area = { x: x + left, y: y - tall, width: ear, height: tall };
    box(canvas, area, tones[index === 0 ? 0 : 1]);
    if (!isSmall && tall > 2) {
      const pink = ink(pen.palette, "#F2A7A7");
      box(canvas, { x: area.x + 1, y: area.y + 1, width: 1, height: tall - 1 }, pink);
    }
  }
  block(canvas, { x, y, width, height }, tones, build.shade);
  const foot = isSmall ? 3 : 4;
  for (const [index, left] of [0, width - foot].entries()) {
    const area = { x: x + left, y: FIGURE_HEIGHT - 1, width: foot, height: 1 };
    box(canvas, area, tones[index === 0 ? 0 : 1]);
  }
  const tail = figure.facing > 0 ? x - 2 : x + width;
  const white = ink(pen.palette, INKS.belly);
  box(canvas, { x: tail, y: y + height - 4, width: 2, height: 2 }, white);
  return { x, y, width, height };
}

function drawFlyer(pen: Pen): Body {
  const { canvas, build, tones, figure, palette } = pen;
  const { frame, facing } = figure;
  const isFlat = frame === "squash";
  const isSmall = figure.size === "small";
  const width = build.width - (isSmall ? 2 : 3) + (isFlat ? 2 : 0);
  const height = build.height - (isFlat ? 2 : 0);
  const leg = isFlat ? 1 : isSmall ? 2 : 3;
  const x = MIDDLE - Math.floor(width / 2);
  const y = FIGURE_HEIGHT - leg - height;
  const beak = ink(palette, INKS.beak);
  const legs = [Math.floor(width / 3) - 1, width - Math.floor(width / 3)];
  legs.forEach((left, index) => {
    const isUp = frame === (index === 0 ? "step1" : "step2");
    const tall = leg - (isUp ? 1 : 0);
    box(canvas, { x: x + left, y: y + height, width: 1, height: tall }, beak);
    put(canvas, x + left + facing, y + height + tall - 1, beak);
  });
  const tail = isSmall ? 1 : 2;
  const back = facing > 0 ? x - tail : x + width;
  const tailTone = tones[facing > 0 ? 0 : 1];
  box(canvas, { x: back, y: y + 3, width: tail, height: tail }, tailTone);
  block(canvas, { x, y, width, height }, tones, build.shade);
  const belly = {
    width: Math.floor(width / 2),
    height: Math.floor(height / 2),
  };
  const front = facing > 0 ? x + width - belly.width - 1 : x + 1;
  box(canvas, { x: front, y: y + height - belly.height, ...belly }, ink(palette, INKS.belly));
  const nose = isSmall ? 2 : 3;
  const noseX = facing > 0 ? x + width : x - nose;
  const noseY = y + build.eye + (isSmall ? 1 : 2);
  box(canvas, { x: noseX, y: noseY, width: nose, height: isSmall ? 1 : 2 }, beak);
  const wing = isSmall ? { width: 3, height: 2 } : { width: 5, height: 4 };
  const wingX = facing > 0 ? x - 1 : x + width - wing.width + 1;
  const wingY = { step1: y - 2, step2: y + height - 3 }[frame as "step1"];
  box(canvas, { x: wingX, y: wingY ?? y + Math.floor(height / 2), ...wing }, tones[1]);
  return { x, y, width, height };
}

const FACES: Readonly<Record<Exclude<Face, "calm">, readonly string[]>> = {
  wide: ["ee", "ee", "ee"],
  shut: ["..", "ee"],
  happy: [".e.", "e.e"],
  hurt: ["e.e", ".e.", "e.e"],
};

const SMALL_FACES: Readonly<Record<Face, readonly string[]>> = {
  calm: ["e", "e"],
  wide: ["e", "e", "e"],
  shut: [".", "e"],
  happy: ["ee"],
  hurt: ["e.", ".e"],
};

function drawEyes({ canvas, palette, build, figure }: Pen, body: Body): void {
  const inks = { e: ink(palette, "#010101") };
  const isSmall = figure.size === "small";
  const isCalm = figure.face === "calm";
  const grid = isSmall ? SMALL_FACES[figure.face] : isCalm ? ["ee", "ee"] : FACES[figure.face as Exclude<Face, "calm">];
  const y = body.y + (isSmall ? 1 : 2);
  const gap = Math.round(body.width * 0.62);
  const first = body.x + (figure.facing > 0 ? body.width - build.eye - gap : 0);
  if (figure.character === "flyer") {
    const x = figure.facing > 0 ? body.x + body.width - build.eye - 2 : body.x + 2;
    stampGrid(canvas, grid, inks, { x, y });
    return;
  }
  stampGrid(canvas, grid, inks, { x: first, y });
  stampGrid(canvas, grid, inks, { x: first + gap, y });
}

const WEARING: Readonly<Record<Wear, (pen: Pen, body: Body) => void>> = {
  beanie: (pen, body) => {
    const { canvas, figure } = pen;
    const [dark, light] = knit(pen);
    const isSmall = figure.size === "small";
    const rows = isSmall ? [0, 2, 4] : [0, 0, 2, 4, 8];
    const back = figure.facing > 0 ? -1 : 1;
    rows.forEach((less, row) => {
      const width = body.width + 2 - less;
      const x = body.x - 1 + Math.floor(less / 2) + (row > 2 ? back : 0);
      const y = body.y - 1 - row;
      box(canvas, { x, y, width, height: 1 }, dark);
      if (row === 0) {
        return;
      }
      for (let spot = 1; spot < width - 1; spot += 4) {
        box(canvas, { x: x + spot, y, width: Math.min(3, width - 1 - spot), height: 1 }, light);
      }
    });
    const top = body.y - 1 - rows.length;
    const x = body.x + Math.floor(body.width / 2) + back * (isSmall ? 2 : 4);
    const size = isSmall ? 2 : 3;
    box(canvas, { x: x - 1, y: top - size + 1, width: size, height: size }, dark);
    put(canvas, x - 1, top - size + 1, light);
    put(canvas, x, top - size + 2, light);
  },
  tophat: (pen, body) => {
    const { canvas, palette, figure } = pen;
    const isSmall = figure.size === "small";
    const tall = isSmall ? 3 : 5;
    const inset = isSmall ? 3 : 4;
    const felt = [ink(palette, INKS.felt), ink(palette, INKS.feltDark)] as const;
    box(canvas, { x: body.x + 1, y: body.y - 1, width: body.width - 2, height: 1 }, felt[0]);
    const crown = {
      x: body.x + inset,
      y: body.y - 1 - tall,
      width: body.width - inset * 2,
      height: tall,
    };
    block(canvas, crown, felt, isSmall ? 1 : 2);
    box(canvas, { ...crown, y: body.y - 2, height: 1 }, knit(pen)[1]);
  },
  sprout: ({ canvas, palette, figure }, body) => {
    const leaf = ink(palette, INKS.leaf);
    const dark = ink(palette, INKS.leafDark);
    const x = body.x + Math.floor(body.width / 2);
    if (figure.size === "small") {
      box(canvas, { x, y: body.y - 2, width: 1, height: 2 }, dark);
      box(canvas, { x: x - 2, y: body.y - 3, width: 2, height: 1 }, leaf);
      box(canvas, { x: x + 1, y: body.y - 4, width: 2, height: 2 }, leaf);
      return;
    }
    box(canvas, { x, y: body.y - 3, width: 1, height: 3 }, dark);
    box(canvas, { x: x - 4, y: body.y - 5, width: 4, height: 2 }, leaf);
    box(canvas, { x: x - 3, y: body.y - 3, width: 3, height: 1 }, dark);
    box(canvas, { x: x + 1, y: body.y - 6, width: 4, height: 2 }, leaf);
    box(canvas, { x: x + 1, y: body.y - 4, width: 3, height: 1 }, dark);
  },
  straw: (pen, body) => {
    const { canvas, palette, figure } = pen;
    const isSmall = figure.size === "small";
    const straw = [ink(palette, INKS.straw), ink(palette, INKS.strawDark)] as const;
    block(canvas, { x: body.x - 2, y: body.y - 1, width: body.width + 4, height: 1 }, straw, 3);
    const tall = isSmall ? 2 : 4;
    const inset = isSmall ? 2 : 3;
    const crown = {
      x: body.x + inset,
      y: body.y - 1 - tall,
      width: body.width - inset * 2,
      height: tall,
    };
    block(canvas, crown, straw, isSmall ? 1 : 2);
    box(canvas, { ...crown, y: body.y - 2, height: 1 }, knit(pen)[0]);
  },
  headphones: (pen, body) => {
    const { canvas, palette, build } = pen;
    const metal = ink(palette, INKS.metal);
    const [dark, light] = knit(pen);
    box(canvas, { x: body.x, y: body.y - 1, width: body.width, height: 1 }, metal);
    for (const [index, x] of [body.x - 2, body.x + body.width].entries()) {
      put(canvas, x + (index === 0 ? 1 : 0), body.y, metal);
      const cup = { x, y: body.y + 1, width: 2, height: build.arm };
      box(canvas, cup, index === 0 ? light : dark);
    }
  },
  flower: ({ canvas, palette, figure }, body) => {
    const petal = ink(palette, INKS.petal);
    const x = body.x + (figure.facing > 0 ? 1 : body.width - 5);
    const y = body.y - 3;
    if (figure.size === "small") {
      box(canvas, { x, y: y + 1, width: 3, height: 1 }, petal);
      box(canvas, { x: x + 1, y, width: 1, height: 3 }, petal);
      put(canvas, x + 1, y + 1, ink(palette, INKS.heart));
      return;
    }
    box(canvas, { x, y: y - 1, width: 5, height: 3 }, petal);
    box(canvas, { x: x + 1, y: y - 2, width: 3, height: 5 }, petal);
    box(canvas, { x: x + 2, y: y - 1, width: 1, height: 3 }, ink(palette, INKS.heart));
    box(canvas, { x: x + 1, y, width: 3, height: 1 }, ink(palette, INKS.heart));
  },
  scarf: (pen, body) => {
    const { canvas, figure } = pen;
    const [dark, light] = knit(pen);
    const isSmall = figure.size === "small";
    const y = body.y + (isSmall ? 4 : Math.floor(body.height / 2));
    const thick = isSmall ? 1 : 2;
    box(canvas, { x: body.x - 1, y, width: body.width + 2, height: thick }, light);
    box(canvas, { x: body.x + body.width - 1, y, width: 2, height: thick }, dark);
    const x = figure.facing > 0 ? body.x + 1 : body.x + body.width - 4;
    const end = {
      x,
      y: y + thick,
      width: isSmall ? 2 : 3,
      height: isSmall ? 2 : 4,
    };
    box(canvas, end, light);
    box(canvas, { ...end, y: end.y + end.height - 1, height: 1 }, dark);
  },
};

function knit({ palette, figure }: Pen): [number, number] {
  const [dark, light] = KNITS[figure.color % KNITS.length] ?? KNITS[0]!;
  return [ink(palette, dark), ink(palette, light)];
}

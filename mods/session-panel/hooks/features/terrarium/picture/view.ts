import { BACK, FRONT, SCENE_ROWS } from "../world/tank";

export type View = { width: number; height: number; columns: number };

export type Point = { x: number; y: number; scale: number };

/** The scene's own pixels in one cell of the terminal. */
export const CELL_ART = { width: 4, height: 8 };

const FAR = 0.6;

const WALL_FOOT = 0.4;

const FLOOR_FOOT = 0.9;

export function createView(columns: number): View {
  return {
    width: columns * CELL_ART.width,
    height: SCENE_ROWS * CELL_ART.height,
    columns,
  };
}

export function depthOf(y: number): number {
  return (y - BACK) / (FRONT - BACK);
}

function scaleAt(depth: number): number {
  return 1 / (1 / FAR + (1 - 1 / FAR) * depth);
}

export function project(view: View, across: number, depth: number): Point {
  const scale = scaleAt(depth);
  const part = (scale - FAR) / (1 - FAR);
  return {
    x: Math.round(view.width / 2 + (across - 0.5) * view.width * scale),
    y: Math.round(view.height * (WALL_FOOT + (FLOOR_FOOT - WALL_FOOT) * part)),
    scale,
  };
}

export function floorAt(view: View, x: number, y: number): { across: number; depth: number; scale: number } {
  const part = (y / view.height - WALL_FOOT) / (FLOOR_FOOT - WALL_FOOT);
  const scale = Math.max(0.05, FAR + (1 - FAR) * part);
  const across = 0.5 + (x - view.width / 2) / (view.width * scale);
  const depth = (1 / scale - 1 / FAR) / (1 - 1 / FAR);
  return { across, depth, scale };
}

export function wallFoot(view: View): number {
  return Math.round(view.height * WALL_FOOT);
}

export function floorFoot(view: View): number {
  return Math.round(view.height * FLOOR_FOOT);
}

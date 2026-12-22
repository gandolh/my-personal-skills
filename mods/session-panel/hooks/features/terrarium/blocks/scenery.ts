import type { Grid } from "../world/art";

export type Sky = "day" | "dusk" | "night";

export type Air = {
  high: string;
  low: string;
  leaves: string;
  moss: string;
  mossDark: string;
  tuft: string;
  lamp: string;
  glint: string;
};

export const AIR: Readonly<Record<Sky, Air>> = {
  day: {
    high: "#34505C",
    low: "#42636A",
    leaves: "#2F5145",
    moss: "#3B5A3F",
    mossDark: "#345138",
    tuft: "#5F8F58",
    lamp: "#F5C97A",
    glint: "#4F737B",
  },
  dusk: {
    high: "#3D3850",
    low: "#6B4C55",
    leaves: "#33403F",
    moss: "#364C3A",
    mossDark: "#2F4334",
    tuft: "#55794F",
    lamp: "#D98A5B",
    glint: "#57506A",
  },
  night: {
    high: "#141A28",
    low: "#1B2435",
    leaves: "#1A2B2A",
    moss: "#24362C",
    mossDark: "#1F2F27",
    tuft: "#38583D",
    lamp: "#5A6B8C",
    glint: "#26304A",
  },
};

export const EDGE = "#1B1F2B";

export const LABEL_INK = "#FFF1D6";

export const PROPS: Readonly<Record<string, string>> = {
  k: "#1B2130",
  l: "#8A93A0",
  w: "#9A7350",
  d: "#6B4C36",
  e: "#543B2B",
  g: "#5FA05A",
  f: "#3C7A45",
  r: "#C4574A",
  q: "#9E4038",
  c: "#FFF1D6",
  b: "#D8C7A8",
  v: "#B5A285",
  n: "#7F8790",
  m: "#636B75",
  y: "#F0B45A",
  u: "#4F86A8",
  i: "#3F7090",
  a: "#A9D3E6",
  p: "#D79AB0",
};

export const GLASS = "#7F9AA3";

export const LID = "#2B303B";

export const SOIL = "#4A382C";

export const SOIL_DARK = "#3D2E24";

export const PEBBLE = "#75614E";

export const DESK: Grid = ["lllll", "lkkkl", "lkkkl", "wwwww", ".ded."];

export const HOUSE: Grid = [
  "...rrrr...",
  "..rrccrrr.",
  ".rcrrrrrcr",
  "rrrrrccrrr",
  "qqqqqqqqqq",
  "..bbbbbv..",
  "..bdddbv..",
  "..bdydbv..",
  "..bdddbv..",
];

export const FERN: Grid = ["..g..g.", "g..gg..", ".gfg.gg", "g.ffg..", ".gfgf.g", "..fff..", "...f..."];

export const BED: Grid = [".gggggg.", "gffffffg"];

export const STONE: Grid = [".nn.", "nnnm"];

export const SPROUT: Grid = ["g.g", ".f."];

export const FLOWER: Grid = [".p.", "pyp", ".f."];

export const TOADSTOOL: Grid = [".rr.", "rcrr", ".bb."];

export const VINE: Grid = ["f.f..", "g.f.g", "f.g.f", "..f.g", "..g.."];

export const BALL: Grid = ["yy", "yr"];

export const BUTTERFLY: readonly [Grid, Grid] = [
  ["p.p", ".p."],
  [".p.", ".p."],
];

export const WING: Readonly<Record<string, string>> = { p: "#F0C9D6" };

export const FIREFLY = "#F5E39A";

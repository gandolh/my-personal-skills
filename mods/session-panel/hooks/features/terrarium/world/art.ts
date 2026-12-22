export type Character = "walker" | "hopper" | "flyer";

export type Tint = "terracotta" | "amber" | "blue" | "green";

export type FrameName = "stand" | "shut" | "step1" | "step2" | "squash";

export type MarkName =
  "think1" | "think2" | "think3" | "check" | "alert" | "ask" | "error" | "sleep1" | "sleep2" | "heart";

export type Grid = readonly string[];

export const SPRITE_WIDTH = 6;

export const SPRITE_HEIGHT = 6;

export const CHARACTER_NAMES: readonly Character[] = ["walker", "hopper", "flyer"];

export const TINTS: Readonly<Record<Tint, Readonly<Record<string, string>>>> = {
  terracotta: { s: "#8C3A24", b: "#C8603C", h: "#F09A72" },
  amber: { s: "#8A5A14", b: "#D9922B", h: "#F5C97A" },
  blue: { s: "#1F4E7A", b: "#3F86C0", h: "#8EC1E8" },
  green: { s: "#2F6B3A", b: "#4FA05A", h: "#9AD79E" },
};

export const INKS: Readonly<Record<string, string>> = {
  o: "#171A22",
  y: "#F0B45A",
  c: "#FFF1D6",
  r: "#E0685A",
  g: "#9AD79E",
  z: "#8EC1E8",
  l: "#8FD07F",
  j: "#F2A0A0",
};

const WALKER: Record<FrameName, Grid> = {
  stand: [".l.l..", "..l...", ".hbb..", "hbobo.", "bjbbj.", ".s.s.."],
  shut: [".l.l..", "..l...", ".hbb..", "hbsbs.", "bjbbj.", ".s.s.."],
  step1: ["l.l...", "..l...", ".hbb..", "hbobo.", "bjbbj.", "s..s.."],
  step2: ["..l.l.", "..l...", ".hbb..", "hbobo.", "bjbbj.", ".ss..."],
  squash: ["......", "......", "ll....", ".lhb..", "hbsbs.", "bjbbjs"],
};

const HOPPER: Record<FrameName, Grid> = {
  stand: ["......", "......", ".hhbb.", "hbbbbb", "hbobbo", "bjbbbj"],
  shut: ["......", "......", ".hhbb.", "hbbbbb", "hbsbbs", "bjbbbj"],
  step1: ["......", "......", "......", ".hhbb.", "hbobbo", "bjbbbj"],
  step2: ["......", ".hhb..", "hbbbb.", "hbobo.", "bjbbj.", ".sss.."],
  squash: ["......", "......", "......", "......", ".hhbb.", "hbsbbs"],
};

const FLYER: Record<FrameName, Grid> = {
  stand: ["......", ".hhb..", ".hbbb.", ".hboby", "sbccb.", "..y.y."],
  shut: ["......", ".hhb..", ".hbbb.", ".hbsby", "sbccb.", "..y.y."],
  step1: ["......", ".hhb..", "shbbb.", "shboby", ".bccb.", "..y.y."],
  step2: ["......", ".hhb..", ".hbbb.", ".hboby", ".bccb.", "ssy.y."],
  squash: ["......", "......", "......", ".hhb..", ".hbsby", "sbccb."],
};

export const CHARACTERS: Readonly<Record<Character, Readonly<Record<FrameName, Grid>>>> = {
  walker: WALKER,
  hopper: HOPPER,
  flyer: FLYER,
};

export const MARKS: Readonly<Record<MarkName, Grid>> = {
  think1: ["c...."],
  think2: ["c.c.."],
  think3: ["c.c.c"],
  check: ["...g", "g.g.", ".g.."],
  alert: ["y", "y", ".", "y"],
  ask: ["yy.", "..y", ".y.", "...", ".y."],
  error: ["r.r", ".r.", "r.r"],
  sleep1: ["zz.", ".z.", ".zz"],
  sleep2: ["zzz", ".z.", "zzz"],
  heart: ["r.r", "rrr", ".r."],
};

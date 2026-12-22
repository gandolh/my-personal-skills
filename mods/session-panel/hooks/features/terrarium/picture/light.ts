export type Sky = "day" | "dusk" | "night";

export type Light = {
  air: readonly string[];
  hills: readonly [string, string, string];
  moss: readonly [string, string, string, string, string];
  path: readonly [string, string, string];
  water: readonly [string, string, string, string];
  wall: readonly [string, string, string];
  near: readonly [string, string, string, string];
  soil: readonly [string, string, string];
  glass: string;
  lamp: string;
  cloud: readonly [string, string];
  pine: readonly [string, string];
  rim: readonly [string, string];
  petals: readonly (readonly [string, string])[];
  veil: readonly [string, number];
};

export const LIGHTS: Readonly<Record<Sky, Light>> = {
  day: {
    air: ["#5E8FA3", "#6E9FAE", "#83B1B8", "#9BC2BF", "#B4D1C4"],
    hills: ["#7FA79A", "#5F8E7C", "#47745F"],
    moss: ["#2F4F38", "#3B6243", "#48764D", "#588A57", "#6D9F62"],
    path: ["#7C6549", "#99805C", "#B59A71"],
    water: ["#2F6480", "#3F7F9C", "#5BA0B8", "#A9DCE4"],
    wall: ["#3C5F69", "#466D76", "#547E85"],
    near: ["#14281E", "#1E3D2A", "#2C5638", "#4C8450"],
    soil: ["#33261D", "#46352A", "#5C4737"],
    glass: "#9FC3CB",
    lamp: "#FFE2A0",
    cloud: ["#EAF4F0", "#CFE3E2"],
    pine: ["#41805C", "#336A4C"],
    rim: ["#A3AEB2", "#7E8A90"],
    veil: ["#000000", 0],
    petals: [
      ["#F7A8C4", "#DE7FA3"],
      ["#FFF6E6", "#E3D3B8"],
      ["#B9A4F0", "#957DD6"],
    ],
  },
  dusk: {
    air: ["#4A3F62", "#6B4E6C", "#94616E", "#BE7D6C", "#DFA073"],
    hills: ["#7A5A6A", "#594A5E", "#3F4450"],
    moss: ["#26392F", "#304839", "#3C5843", "#4B6A4C", "#637D55"],
    path: ["#63503F", "#7D654C", "#98795A"],
    water: ["#3A4A68", "#565F80", "#8A7488", "#E0A98A"],
    wall: ["#383A50", "#44445B", "#544F67"],
    near: ["#131A1C", "#1D2B28", "#2B4035", "#4A6748"],
    soil: ["#2C211C", "#3D2E26", "#503D31"],
    glass: "#8E8BA8",
    lamp: "#F0A868",
    cloud: ["#D99A8E", "#B97C80"],
    pine: ["#3A4B4D", "#2E3C42"],
    rim: ["#7F7C90", "#625F74"],
    veil: ["#3F3560", 0.24],
    petals: [
      ["#D98AA6", "#B36A88"],
      ["#E6CDB4", "#BFA48E"],
      ["#9882C4", "#7763A3"],
    ],
  },
  night: {
    air: ["#0E1424", "#131B30", "#1A243D", "#22304B", "#2C3D58"],
    hills: ["#1D2B3E", "#182535", "#13202A"],
    moss: ["#14221D", "#1A2C24", "#21382C", "#2B4735", "#3B5C41"],
    path: ["#332C2A", "#423833", "#54483E"],
    water: ["#14263A", "#1C344C", "#2A4A66", "#8FB4D0"],
    wall: ["#121B29", "#182334", "#202E42"],
    near: ["#080D10", "#0D1818", "#142620", "#234034"],
    soil: ["#1B1513", "#271E1A", "#352A23"],
    glass: "#51627A",
    lamp: "#5E6E92",
    cloud: ["#22304B", "#1A243D"],
    pine: ["#1A2C35", "#13222A"],
    rim: ["#4B596B", "#374454"],
    veil: ["#0B1428", 0.52],
    petals: [
      ["#8E6A92", "#6C4F72"],
      ["#8C98B4", "#6A7590"],
      ["#6A67A8", "#504E85"],
    ],
  },
};

const DUSK_HOUR = 18;

const NIGHT_HOUR = 21;

const DAWN_HOUR = 6;

const DAY_HOUR = 8;

export function skyAt(hour: number): Sky {
  if (hour >= NIGHT_HOUR || hour < DAWN_HOUR) {
    return "night";
  }
  if (hour >= DUSK_HOUR || hour < DAY_HOUR) {
    return "dusk";
  }
  return "day";
}

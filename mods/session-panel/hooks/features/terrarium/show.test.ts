import type { EngineInterface } from "claude-code";
import { expect, test } from "claude-code/testing";

import { closeShow, forgetShow, playOn, pointAt, viewScene } from "./show";
import { TILE_COLUMNS } from "./picture/tiles";
import type { Member } from "./world/actors";

const COLUMNS = 72;

const PANE = "session-panel";

const CELL = { width: 8, height: 16 };

type Wait = { at: number; run: () => void };

/** How long an answer to a swapped tile takes, and how late the engine's timers come. */
type Delays = { answerMs?: number; lateMs?: number };

function member(id: string, mood: Member["mood"]): Member {
  return { id, name: id, character: "walker", tint: "blue", mood, doing: "file" };
}

/** An engine whose time only moves when the test says so, the mod's own reading of it too. */
function engine({ answerMs = 0, lateMs = 0 }: Delays = {}) {
  closeShow();
  forgetShow();
  let now = 0;
  let waits: Wait[] = [];
  const sent: number[] = [];
  const keys: string[] = [];
  const wait = (ms: number, run: () => void) => {
    const entry = { at: now + ms, run };
    waits.push(entry);
    return {
      cancel: () => {
        waits = waits.filter((other) => other !== entry);
      },
    };
  };
  globalThis.performance = { now: () => now };
  const parts = {
    clock: { after: (ms: number, run: () => void) => wait(ms + lateMs, run) },
    ui: {
      blit: ({ key }: { key: string }) => {
        sent.push(now);
        keys.push(key);
        return new Promise((resolve) => wait(answerMs, () => resolve({})));
      },
    },
  };
  return {
    $: parts as unknown as EngineInterface,
    /** When a tile was swapped, once for each. */
    sent,
    /** The tiles that were swapped, in the same order. */
    keys,
    waiting: () => waits.length,
    playUntil: async (end: number) => {
      for (;;) {
        await settled();
        const next = waits.filter((entry) => entry.at <= end).sort((a, b) => a.at - b.at)[0];
        if (next === undefined) {
          now = end;
          return;
        }
        waits = waits.filter((other) => other !== next);
        now = next.at;
        next.run();
      }
    },
  };
}

async function settled(): Promise<void> {
  for (let turn = 0; turn < 20; turn += 1) {
    await Promise.resolve();
  }
}

function view(members: readonly Member[], rows = 12) {
  return viewScene({ members, columns: COLUMNS, rows, now: 0, cell: CELL, isAway: false });
}

function gaps(moments: readonly number[]): number[] {
  return moments.slice(1).map((at, index) => at - moments[index]!);
}

/** Presses every place of the scene until somebody stands there. */
function pressSomebody(): string {
  for (let press = 1; press <= 400; press += 1) {
    const point = { across: (press % 20) / 20, down: Math.floor(press / 20) / 20, presses: press };
    const { open } = pointAt({ point });
    if (open !== "") {
      return open;
    }
  }
  return "";
}

// An agent comes out of the house at 63, 10 and runs to its stump at 7, 18, twelve columns a second: 56.57 columns.
for (const { name, delays, beatMs, beats, arrival } of [
  // 1.8 columns a beat: 31.4 beats.
  { name: "every 150 ms", delays: {}, beatMs: 150, beats: 32, arrival: 4800 },
  { name: "as often when the answers take a while", delays: { answerMs: 60 }, beatMs: 150, beats: 32, arrival: 4800 },
  // A beat waits 40 ms at least. After the first 1.8 columns a beat is 2.04: 26.8 more beats.
  {
    name: "in larger steps when the answers are slow",
    delays: { answerMs: 130 },
    beatMs: 170,
    beats: 28,
    arrival: 4740,
  },
  // 3 columns a beat: 18.9 beats.
  { name: "in larger steps when the timers are late", delays: { lateMs: 100 }, beatMs: 250, beats: 19, arrival: 4750 },
]) {
  test(`show: somebody who runs is drawn ${name}, and arrives on time`, async () => {
    const { $, sent, playUntil } = engine(delays);
    view([member("main", "work")]);
    view([member("main", "work"), member("a1", "work")]);
    playOn($, PANE);
    await playUntil(60_000);
    const moments = [...new Set(sent)];
    const running = moments.filter((at) => at <= arrival);
    expect(running).toHaveLength(beats);
    expect(running.at(-1)).toBe(arrival);
    expect(new Set(gaps(running))).toEqual(new Set([beatMs]));
    // Then both sit and type, and the scene has its calm beat.
    const calmMs = 500 + (delays.lateMs ?? 0);
    const typing = moments.slice(beats - 1);
    expect(gaps(typing).filter((gap) => gap % calmMs !== 0)).toEqual([]);
    expect(typing.length).toBeGreaterThan(20);
  });
}

test("show: after a quiet minute nothing waits, and a press gives it five seconds", async () => {
  const { $, sent, waiting, playUntil } = engine();
  view([member("main", "idle"), member("a1", "idle"), member("a2", "idle")]);
  playOn($, PANE);
  await playUntil(60_000);
  // A frame every 150 ms is the most there can be.
  expect(new Set(sent).size).toBeLessThan(401);
  expect(new Set(sent).size).toBeGreaterThan(120);
  await playUntil(61_000);
  expect(waiting()).toBe(0);
  sent.length = 0;
  await playUntil(600_000);
  expect(sent).toEqual([]);

  expect(pressSomebody()).not.toBe("");
  playOn($, PANE);
  await playUntil(660_000);
  expect(sent[0]).toBe(600_150);
  expect(sent.at(-1)).toBeGreaterThan(603_000);
  expect(sent.at(-1)).toBeLessThan(605_500);
  expect(waiting()).toBe(0);
});

test("show: a new height paints a new picture, with as many tiles as it needs", () => {
  engine();
  const members = [member("main", "idle")];
  const low = view(members).rows;
  const tall = view(members, 21).rows;
  expect([low.length, tall.length]).toEqual([4, 7]);
  // The last row of tiles is the soil at the front in both.
  expect(tall[6]!.map(({ rows }) => rows)).toEqual(low[3]!.map(({ rows }) => rows));
  expect(tall[0]!.map(({ png }) => png)).not.toEqual(low[0]!.map(({ png }) => png));
  expect(view(members, 21).rows).toBe(tall);
  expect(view(members).rows.map((row) => row.map(({ png }) => png))).toEqual(
    low.map((row) => row.map(({ png }) => png)),
  );
});

test("show: while another tab shows nothing waits, and its tab opens with everybody in place", async () => {
  const { $, sent, waiting, playUntil } = engine();
  view([member("main", "work")]);
  playOn($, PANE);
  await playUntil(5000);
  expect(waiting()).toBe(1);
  closeShow();
  expect(waiting()).toBe(0);
  playOn($, PANE);
  expect(waiting()).toBe(0);
  sent.length = 0;
  await playUntil(20_000);
  expect(sent).toEqual([]);

  // Two agents came while the tab was closed. Nobody walks in: they sit, so only the calm beat is there.
  view([member("main", "work"), member("a1", "work"), member("a2", "work")]);
  playOn($, PANE);
  await playUntil(30_000);
  const moments = [...new Set(sent)];
  expect(moments.length).toBeGreaterThan(5);
  expect(moments.filter((at) => (at - 20_000) % 500 !== 0)).toEqual([]);
});

test("show: the first press after its tab opened again counts, also with no move before it", () => {
  engine();
  const members = [member("main", "idle")];
  view(members);
  const places = Array.from({ length: 400 }, (_, place) => ({
    across: (place % 20) / 20,
    down: Math.floor(place / 20) / 20,
  }));
  const onMain = places.find((place) => pointAt({ point: { ...place, presses: 0 } }).isChanged)!;
  expect(pointAt({ point: { ...onMain, presses: 1 } }).open).toBe("main");
  closeShow();
  expect(pointAt({ point: { ...onMain, presses: 2 } })).toEqual({ open: "", isChanged: false });
  // The program over the scene starts again with its tab, and counts its presses from 1.
  view(members);
  expect(pointAt({ point: { ...onMain, presses: 1 } }).open).toBe("main");
});

test("show: who the pointer is on stands still, and walks on when the card goes", async () => {
  const { $, playUntil } = engine();
  const members = [member("main", "idle"), member("a1", "idle")];
  view(members);
  playOn($, PANE);
  const placeOfCard = () => view(members).card;
  const point = (): boolean => {
    for (let place = 0; place < 1600; place += 1) {
      const { isChanged } = pointAt({
        point: { across: (place % 40) / 40, down: Math.floor(place / 40) / 40, presses: 0 },
      });
      if (isChanged && placeOfCard()?.id === "main") {
        return true;
      }
    }
    return false;
  };
  const places = new Set<number | undefined>();
  for (let round = 1; round <= 8; round += 1) {
    expect(point()).toBe(true);
    const held = placeOfCard();
    places.add(held?.left);
    await playUntil(round * 7000 - 4000);
    expect(placeOfCard()).toEqual(held);
    await playUntil(round * 7000);
    expect(placeOfCard()).toBeNull();
  }
  // It went about between the rounds.
  expect(places.size).toBeGreaterThan(2);
});

/** The middle of a cell of the scene, as the program over it says where the pointer is. */
function cell(column: number, row: number, presses = 0) {
  return { point: { across: (column + 0.5) / COLUMNS, down: (row + 0.5) / 12, presses } };
}

const SKY = cell(4, 1);

// The ball lies at 58, 16 and is 5 of the picture's pixels wide, around 219 across and 60 to 65 down: cells 54 and 55 of row 7.
const BALL = { left: cell(54, 7, 1), right: cell(55, 7, 1) };

// 82 across and 68 down in the picture, where somebody is 15 high and 14 wide: from column 18 on, under a name in row 5.
const GRASS = cell(20, 8, 1);

const GRASS_CARD = { left: 18, top: 5 };

/** Everybody sat down to work first, at the left, away from the water and the ball. */
function viewAtStumps(members: readonly Member[]): void {
  view(members.map((entry) => ({ ...entry, mood: "work" })));
  view(members);
}

/** Everybody rests, and so does the scene. */
async function atRest(members: readonly Member[]) {
  const made = engine();
  viewAtStumps(members);
  playOn(made.$, PANE);
  await made.playUntil(100_000);
  expect(made.waiting()).toBe(0);
  made.sent.length = 0;
  made.keys.length = 0;
  return made;
}

/** The columns of tiles that were swapped. */
function columnsOf(keys: readonly string[], members: readonly Member[]): Set<number> {
  const rows = view(members).rows.map((row) => row.map(({ key }) => key));
  return new Set(keys.map((key) => Math.max(...rows.map((row) => row.indexOf(key)))));
}

for (const [side, away, back] of [
  ["left", 1, -1],
  ["right", -1, 1],
] as const) {
  test(`show: a press on the ${side} of the ball rolls it to the other side, and the scene rests after five seconds`, async () => {
    const members = [member("main", "fail")];
    const { $, sent, keys, waiting, playUntil } = await atRest(members);
    expect(pointAt(BALL[side])).toEqual({ open: "", isChanged: false });
    playOn($, PANE);
    await playUntil(100_450);
    expect(sent[0]).toBe(100_150);
    const tile = Math.floor(54 / TILE_COLUMNS);
    const columns = columnsOf(keys, members);
    expect(columns).toContain(tile + away);
    expect(columns).not.toContain(tile + back);
    // It rolls on for a second at least, on the quick beat to both sides.
    await playUntil(101_000);
    expect(gaps([...new Set(sent)])).toEqual(Array.from({ length: 5 }, () => 150));
    await playUntil(200_000);
    expect(sent.at(-1)).toBeLessThanOrEqual(105_500);
    expect(waiting()).toBe(0);
  });
}

/** The tile with the face of who is under a card. */
function faceTile(members: readonly Member[], card: { left: number; top: number }): string {
  const row = view(members).rows[Math.floor((card.top + 1) / 3)]!;
  return row[Math.floor((card.left + 1) / TILE_COLUMNS)]!.png;
}

/** A place where the pointer is on somebody. */
function placeOn(id: string, members: readonly Member[]) {
  for (let place = 0; place < COLUMNS * 12; place += 1) {
    const point = cell(place % COLUMNS, Math.floor(place / COLUMNS));
    pointAt(point);
    const { card } = view(members);
    if (card?.id === id) {
      pointAt(SKY);
      return { point, card };
    }
  }
  throw new Error(`${id} is not in the picture`);
}

for (const [name, comings, isPat] of [
  ["three times in two seconds", [0, 1000, 2000], true],
  ["twice", [0, 1000], false],
  ["three times in more than two seconds", [0, 1000, 2001], false],
  ["three times in four seconds", [0, 2000, 4000], false],
  ["a third time after a long rest", [0, 500, 30_000], false],
] as const) {
  test(`show: the pointer comes ${name} onto somebody, ${isPat ? "who is glad for two seconds" : "and nothing happens"}`, async () => {
    const members = [member("main", "fail")];
    const { $, sent, waiting, playUntil } = await atRest(members);
    const { point, card } = placeOn("main", members);
    const plain = faceTile(members, card);
    for (const at of comings) {
      await playUntil(110_000 + at);
      pointAt(SKY);
      pointAt(point);
      playOn($, PANE);
    }
    const last = 110_000 + comings.at(-1)!;
    await playUntil(last + 200);
    expect(faceTile(members, card) !== plain).toBe(isPat);
    await playUntil(last + 1900);
    expect(faceTile(members, card) !== plain).toBe(isPat);
    await playUntil(last + 2700);
    expect(faceTile(members, card)).toBe(plain);
    await playUntil(last + 60_000);
    expect(waiting()).toBe(0);
    expect(sent.at(-1) ?? 0).toBeLessThanOrEqual(last + 5500);
  });
}

test("show: the pointer that moves about on somebody is no pat", async () => {
  const members = [member("main", "fail")];
  const { $, playUntil } = await atRest(members);
  const { point, card } = placeOn("main", members);
  const plain = faceTile(members, card);
  for (let move = 0; move < 6; move += 1) {
    pointAt(point);
    playOn($, PANE);
    await playUntil(100_000 + (move + 1) * 200);
  }
  expect(faceTile(members, card)).toBe(plain);
});

test("show: the pointer that goes to and fro between two of them is glad for each on its third coming", async () => {
  // The third one parts them, so neither heart is over the other's face.
  const members = [member("main", "fail"), member("a1", "fail"), member("a2", "fail")];
  const { $, playUntil } = await atRest(members);
  const main = placeOn("main", members);
  const other = placeOn("a1", members);
  playOn($, PANE);
  await playUntil(109_000);
  const plain = [faceTile(members, main.card), faceTile(members, other.card)];
  for (const [index, { point }] of [main, other, main, other, main].entries()) {
    await playUntil(110_000 + index * 400);
    pointAt(point);
    playOn($, PANE);
  }
  await playUntil(111_800);
  expect(faceTile(members, main.card)).not.toBe(plain[0]);
  expect(faceTile(members, other.card)).toBe(plain[1]);
  await playUntil(200_000);
});

test("show: a press on the grass brings the nearest idle one there in four seconds, and it stays", async () => {
  // The main conversation begins at 54, 18 and the agent at 47, 12: it is the nearer one.
  const members = [member("main", "idle"), member("a1", "done")];
  const { $, sent, waiting, playUntil } = engine();
  view(members);
  playOn($, PANE);
  expect(pointAt(GRASS)).toEqual({ open: "", isChanged: false });
  playOn($, PANE);
  await playUntil(150);
  expect(sent.length).toBeGreaterThan(0);
  await playUntil(4200);
  pointAt(cell(20, 7, 1));
  expect(view(members).card).toEqual({ id: "a1", name: "a1", ...GRASS_CARD });
  pointAt(SKY);
  await playUntil(8900);
  pointAt(cell(20, 7, 1));
  expect(view(members).card).toEqual({ id: "a1", name: "a1", ...GRASS_CARD });
  pointAt(SKY);
  await playUntil(200_000);
  expect(waiting()).toBe(0);
});

test("show: a press on the grass gives a scene at rest five seconds, and one on the sky nothing", async () => {
  const members = [member("main", "idle")];
  const { $, sent, waiting, playUntil } = await atRest(members);
  const beside = (placeOn("main", members).card.left + COLUMNS / 2) % COLUMNS;
  playOn($, PANE);
  await playUntil(110_000);
  sent.length = 0;
  for (const [index, row] of [0, 2, 4].entries()) {
    pointAt(cell(beside, row, index + 1));
    playOn($, PANE);
    expect(waiting()).toBe(0);
  }
  // The pointer that only passes over the grass calls nobody.
  pointAt(cell(20, 8, 3));
  playOn($, PANE);
  expect(waiting()).toBe(0);
  await playUntil(120_000);
  pointAt(cell(20, 8, 4));
  playOn($, PANE);
  await playUntil(200_000);
  expect(sent[0]).toBe(120_150);
  expect(sent.at(-1)).toBeLessThanOrEqual(125_500);
  expect(waiting()).toBe(0);
  pointAt(cell(20, 7, 4));
  expect(view(members).card).toMatchObject({ id: "main", ...GRASS_CARD });
});

test("show: with nobody idle a press on the grass moves nobody and wakes nothing", async () => {
  const members = [member("main", "sleep"), member("a1", "fail"), member("a2", "wait")];
  const { $, waiting } = await atRest(members);
  pointAt(GRASS);
  playOn($, PANE);
  expect(waiting()).toBe(0);
});

test("show: somebody at work stays at its stump when the grass is pressed", async () => {
  const members = [member("main", "work")];
  const { $, playUntil } = engine();
  view(members);
  const before = placeOn("main", members).card;
  pointAt(GRASS);
  playOn($, PANE);
  await playUntil(5000);
  expect(placeOn("main", members).card).toEqual(before);
});

test("show: with less motion asked for the ball, a pat and a call do nothing", async () => {
  const atWork = engine();
  view([member("main", "work")]);
  pointAt({ still: true });
  pointAt(BALL.left);
  playOn(atWork.$, PANE);
  expect(atWork.waiting()).toBe(0);

  const members = [member("main", "idle")];
  const { $, sent, waiting, playUntil } = engine();
  view(members);
  const { point, card } = placeOn("main", members);
  const plain = faceTile(members, card);
  pointAt(GRASS);
  playOn($, PANE);
  expect(waiting()).toBe(0);
  for (const at of [1000, 1300, 1600]) {
    await playUntil(at);
    pointAt(SKY);
    pointAt(point);
    playOn($, PANE);
  }
  await playUntil(10_000);
  expect(sent).toEqual([]);
  // Nothing of it comes later either, when motion is asked for again.
  pointAt({ still: false });
  playOn($, PANE);
  await playUntil(10_200);
  expect(faceTile(members, card)).toBe(plain);
  await playUntil(200_000);
});

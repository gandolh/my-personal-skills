import type { EngineInterface } from "claude-code";
import { expect, test } from "claude-code/testing";

import { closeShow, forgetShow, playOn, pointAt, viewScene } from "./show";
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
  forgetShow();
  let now = 0;
  let waits: Wait[] = [];
  const sent: number[] = [];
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
      blit: () => {
        sent.push(now);
        return new Promise((resolve) => wait(answerMs, () => resolve({})));
      },
    },
  };
  return {
    $: parts as unknown as EngineInterface,
    /** When a tile was swapped, once for each. */
    sent,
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

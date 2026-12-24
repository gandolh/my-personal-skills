import type { AgentInfo, On, SessionState } from "claude-code";
import { expect, mock, test } from "claude-code/testing";
import type { Engine } from "claude-code/testing";
import type { UseRecord } from "../../../types";
import type { AgentNode } from "../agents/agent-tree";
import { paintScene } from "./blocks/paint";
import { castOf } from "./cast";
import { actorNear, lookOf, paintPicture } from "./picture/picture";
import type { Picture } from "./picture/sprites";
import { TILE_COLUMNS, TILE_ROWS } from "./picture/tiles";
import { PLAY_MS, TICK_MS } from "./show";
import type { Member, World } from "./world/actors";
import { CARD_MS } from "./world/actors";
import { CHARACTER_NAMES, SPRITE_HEIGHT } from "./world/art";
import { isSeated, poseOf } from "./world/pose";
import { BACK, FRONT, SCENE_ROWS, TANK_HEIGHT, doorSpot } from "./world/tank";
import { actorAt, createWorld, setCast, step } from "./world/world";

import { drawnElements, drawnText, keptFromBefore, paneOf, showTab, tabRow } from "../../../tests/support";

const NOW = 1_000_000_000;

const WIDTH = 72;

const TICK = 120;

type TileNode = { key: string; rows: number; source: { png: string } };

/** The tabs take two rows, the word about the limits one, and the blank row over it one: 12 are left. */
const PANE = { ...paneOf(WIDTH, 16), surface: "terminal" as const };

const TALL_PANE = { ...paneOf(WIDTH, 25), surface: "terminal" as const };

function member(id: string, fields: Partial<Member> = {}): Member {
  return {
    id,
    name: id,
    character: "walker",
    tint: "blue",
    mood: "idle",
    doing: "file",
    ...fields,
  };
}

function run(world: World, seconds: number): void {
  for (let at = 0; at < seconds * 1000; at += TICK) {
    step(world, TICK);
  }
}

function node(id: string, fields: Partial<AgentNode>): AgentNode {
  return {
    id,
    run: null,
    isListed: true,
    title: `Task ${id}`,
    type: "Explore",
    model: "",
    state: "working",
    startedAt: NOW - 60_000,
    endedAt: 0,
    held: 0,
    window: undefined,
    tokens: 0,
    activity: "",
    parentId: "",
    children: [],
    ...fields,
  };
}

function use(fields: Partial<UseRecord>): UseRecord {
  return {
    id: "u",
    agent: "",
    tool: "Read",
    kind: "file",
    op: "read",
    target: "/a",
    folder: "/",
    label: "a",
    outcome: "ok",
    summary: "",
    startedAt: NOW,
    endedAt: NOW,
    ...fields,
  };
}

function cast(agents: AgentNode[], status?: SessionState, uses: UseRecord[] = []) {
  return castOf({ status, agents, uses, now: NOW }, WIDTH);
}

function listed(id: string): AgentInfo {
  return {
    id,
    type: "Explore",
    description: `Task ${id}`,
    status: "running",
    kind: "local_agent",
    taskStatus: "running",
    label: `Task ${id}`,
    startTime: NOW,
    cwd: "/repo",
    tokenCount: 0,
    tokenSamples: [],
    hasRow: true,
  };
}

async function startPane($: Engine, on: On, agents = [listed("a1")], pane = PANE) {
  const clock = mock.clock(on, { now: NOW });
  on("agent.list", () => ({ value: agents }));
  on("command.register", (_$, e) => ({ value: { command: e.name } }));
  on("session.start", (_$, e) => ({ cwd: e.cwd }));
  await $.session.start({ cwd: "/", surface: "terminal", isInteractive: true });
  const ui = await $.ui.mount(pane);
  await showTab(ui, "terrarium");
  return { ui, clock };
}

function cellOf(id: string, rows: number): { x: number; y: number } {
  const members = [member("main"), member(id, { mood: "work" })];
  const world = createWorld(WIDTH, members, false);
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < WIDTH; x += 1) {
      const found = actorNear(world, rows, (x + 0.5) / WIDTH, (y + 0.5) / rows);
      if (found?.id === id) {
        return { x: x + 1, y: y + 1 };
      }
    }
  }
  throw new Error(`${id} is not in the picture`);
}

async function tilesOf(ui: { drawn: () => Promise<unknown> }): Promise<TileNode[]> {
  const found: TileNode[] = [];
  const visit = (entry: unknown): void => {
    if (Array.isArray(entry)) {
      entry.forEach(visit);
      return;
    }
    if (typeof entry !== "object" || entry === null) {
      return;
    }
    const { type, props, children } = entry as {
      type?: string;
      props?: TileNode;
      children?: unknown[];
    };
    if (type === "Image" && props !== undefined) {
      found.push(props);
    }
    visit(children ?? []);
  };
  visit(await ui.drawn());
  return found;
}

test("scene: a working agent sits at a desk, and a new one comes out of the house to its own", () => {
  const main = member("main", { mood: "work" });
  const world = createWorld(WIDTH, [main], false);
  expect(isSeated(world.actors[0]!)).toBe(true);
  expect(world.desks).toHaveLength(1);

  setCast(world, [main, member("a1", { mood: "work" })]);
  expect(world.desks).toHaveLength(2);
  expect(world.actors[1]).toMatchObject(doorSpot(WIDTH));
  run(world, 6);
  expect(isSeated(world.actors[1]!)).toBe(true);
  expect(world.actors[1]!.x).not.toBe(world.actors[0]!.x);
  expect(world.actors[1]!.y).not.toBe(world.actors[0]!.y);
});

test("scene: with more workers than desks, the agents sit and the main conversation walks", () => {
  const main = member("main", { mood: "work" });
  const world = createWorld(40, [main], false);
  expect(isSeated(world.actors[0]!)).toBe(true);
  setCast(world, [main, member("a1", { mood: "work" }), member("a2", { mood: "work" })]);
  run(world, 6);
  expect(world.actors.map((actor) => isSeated(actor))).toEqual([false, true, true]);
});

test("scene: an agent that is done cheers, then goes home", () => {
  const main = member("main");
  const world = createWorld(WIDTH, [main, member("a1", { mood: "work" })], false);
  setCast(world, [main, member("a1", { mood: "done" })]);
  step(world, TICK);
  expect(poseOf(world, world.actors[1]!)).toMatchObject({ mark: "check" });
  expect(poseOf(world, world.actors[1]!).lift).toBeGreaterThan(0);
  setCast(world, [main]);
  run(world, 10);
  expect(world.actors.map((actor) => actor.id)).toEqual(["main"]);
});

test("scene: nobody ever leaves the picture, and each frame has the same size", () => {
  for (const width of [40, 57, WIDTH, 120]) {
    const world = createWorld(
      width,
      [
        member("main", { mood: "work" }),
        member("a", { character: "flyer" }),
        member("b", { character: "hopper", mood: "done" }),
        member("c", { mood: "wait" }),
        member("d", { mood: "sleep" }),
      ],
      false,
    );
    const outside: string[] = [];
    for (let index = 0; index < 1500; index += 1) {
      step(world, TICK);
      outside.push(
        ...world.actors
          .filter(({ x, y }) => x < 1 || x > width - 7 || y < BACK || y > FRONT)
          .map((actor) => `${actor.id} at ${actor.x}, ${actor.y}`),
      );
      if (index % 100 === 0) {
        const rows = paintScene(world, index % 24, SCENE_ROWS);
        expect(rows).toHaveLength(SCENE_ROWS);
        for (const row of rows) {
          expect(row.map((part) => part.text).join("")).toHaveLength(width);
        }
      }
    }
    expect(outside).toEqual([]);
  }
});

test("scene: at rest a character walks around in depth, and is found where it stands", () => {
  const world = createWorld(WIDTH, [member("main"), member("a")], false);
  const rows = new Set<number>();
  for (let index = 0; index < 1500; index += 1) {
    step(world, TICK);
    rows.add(Math.round(world.actors[0]!.y));
  }
  expect(rows.size).toBeGreaterThan(5);
  const [main, other] = world.actors;
  Object.assign(main!, { x: 10, y: BACK });
  Object.assign(other!, { x: 10, y: FRONT });
  expect(actorAt(world, 12, BACK - 2)?.id).toBe("main");
  expect(actorAt(world, 12, FRONT - 2)?.id).toBe("a");
  expect(actorAt(world, 40, TANK_HEIGHT)).toBeUndefined();
});

test("scene: with less motion asked for, two moments look the same", () => {
  const world = createWorld(WIDTH, [member("main", { mood: "work" }), member("a", { mood: "sleep" })], true);
  step(world, TICK);
  const first = JSON.stringify(paintScene(world, 12, SCENE_ROWS));
  run(world, 5);
  expect(JSON.stringify(paintScene(world, 12, SCENE_ROWS))).toBe(first);
});

test("scene: the cast is the main conversation, then the active agents, then those just done", () => {
  const members = cast(
    [
      node("old", { state: "done", endedAt: NOW - 600_000 }),
      node("fresh", { state: "done", endedAt: NOW - 5000 }),
      node("busy", { state: "working" }),
      node("bad", { state: "failed", endedAt: NOW - 60_000 }),
    ],
    { status: "waiting", waitingFor: "permission prompt" },
    [use({ agent: "busy", kind: "command", outcome: "running" })],
  );
  expect(members.map((entry) => [entry.id, entry.mood])).toEqual([
    ["main", "wait"],
    ["busy", "work"],
    ["fresh", "done"],
    ["bad", "fail"],
  ]);
  expect(members[0]).toMatchObject({ character: "walker" });
  expect(members[1]).toMatchObject({ doing: "command" });
  expect(new Set(members.slice(1).map((entry) => entry.tint)).size).toBe(3);
});

test("scene: the main conversation asks, works, rests and falls asleep", () => {
  const mood = (status: SessionState | undefined, endedAt = NOW) => cast([], status, [use({ endedAt })])[0]?.mood;
  expect(mood({ status: "waiting", waitingFor: "input needed" })).toBe("ask");
  expect(mood({ status: "busy" })).toBe("work");
  expect(mood({ status: "idle" })).toBe("idle");
  expect(mood({ status: "idle" }, NOW - 600_000)).toBe("sleep");
});

test("scene: a terminal with pictures gets tiles, and only the changed ones are sent again", async ($, on) => {
  const sent: string[] = [];
  on("ui.blit", (_$, e) => {
    sent.push(e.key);
    return { value: {} };
  });
  const { ui, clock } = await startPane($, on);
  const tiles = await tilesOf(ui);
  expect(tiles).toHaveLength((WIDTH / TILE_COLUMNS) * (SCENE_ROWS / TILE_ROWS));
  expect(new Set(tiles.map(({ key }) => key)).size).toBe(tiles.length);
  for (const { source } of tiles) {
    expect(source.png.startsWith("iVBORw0KGgo")).toBe(true);
  }
  await clock.advance(TICK_MS * 20);
  expect(sent.length).toBeGreaterThan(3);
  expect(sent.length).toBeLessThan(tiles.length * 5);
  expect(await ui.find({ key: "scene" })).toBeUndefined();
  await ui.unmount();
});

test("scene: a terminal without pictures gets the block scene, and it moves", async ($, on) => {
  on("ui.blit", () => ({ value: { deny: "the Image draws its alt here" } }));
  const { ui, clock } = await startPane($, on);
  await clock.advance(TICK_MS * 10);
  expect(await tilesOf(ui)).toHaveLength(0);
  expect(await ui.find({ key: "scene" })).toBeDefined();
  const first = JSON.stringify(await ui.drawn({ in: "scene" }));
  await ui.advance(3000);
  const later = JSON.stringify(await ui.drawn({ in: "scene" }));
  expect(later).not.toBe(first);
  await ui.setWindowFocused(false);
  await ui.advance(3000);
  expect(JSON.stringify(await ui.drawn({ in: "scene" }))).toBe(later);
  await ui.unmount();
});

test("scene: with nobody at work it stands still after a minute, and opening its tab again wakes it", async ($, on) => {
  const sent: string[] = [];
  on("ui.blit", (_$, e) => {
    sent.push(e.key);
    return { value: {} };
  });
  const { ui, clock } = await startPane($, on, []);
  await clock.advance(PLAY_MS / 2);
  expect(sent.length).toBeGreaterThan(10);
  await clock.advance(PLAY_MS);
  sent.length = 0;
  await clock.advance(PLAY_MS);
  expect(sent).toEqual([]);
  await showTab(ui, "files");
  await showTab(ui, "terrarium");
  await clock.advance(2000);
  expect(sent.length).toBeGreaterThan(0);
  await ui.unmount();
});

test("scene: a closed pane is not given pictures", async ($, on) => {
  const sent: string[] = [];
  on("ui.blit", (_$, e) => {
    sent.push(e.key);
    return { value: { deny: "no such drawing" } };
  });
  const { ui, clock } = await startPane($, on);
  await ui.unmount();
  await clock.advance(10_000);
  sent.length = 0;
  await clock.advance(3000);
  expect(sent).toEqual([]);
});

type Ui = {
  drawn: () => Promise<unknown>;
  pointer: (event: {
    type: "move" | "leave" | "down";
    x: number;
    y: number;
    button?: "left";
    in: string;
  }) => Promise<void>;
  resize: (size: { columns: number; rows: number; in: string }) => Promise<void>;
};

/** The card over a character: its name, its press, and the place and size of its box. */
async function cardOn(ui: Pick<Ui, "drawn">) {
  const boxes = drawnElements(await ui.drawn()).filter(({ props }) => props?.["position"] === "absolute");
  const box = boxes.find((entry) => drawnText(entry).includes("↗"));
  const inner = drawnElements(box?.children ?? []).find(({ type }) => type === "Box");
  return box === undefined
    ? null
    : {
        name: drawnText(box),
        top: box.props?.["top"],
        left: box.props?.["left"],
        width: inner?.props?.["width"],
        height: inner?.props?.["height"],
      };
}

/** What Claude is asked to show, and its answer. */
function views(on: On, answer: { deny?: string } = {}): unknown[] {
  const asked: unknown[] = [];
  on("ui.view", (_$, e) => {
    asked.push(e.agentId ?? "back to the main one");
    return { value: answer };
  });
  return asked;
}

const OVER = { in: "scene-over" } as const;

/** Points at a character of the picture. */
async function pointTo(ui: Ui, id: string, rows: number): Promise<{ x: number; y: number }> {
  const spot = cellOf(id, rows);
  await ui.resize({ columns: WIDTH, rows, ...OVER });
  await ui.pointer({ type: "move", ...spot, ...OVER });
  return spot;
}

/** Moves the pointer over the floor of the picture until the main conversation has its card. */
async function findMain(ui: Ui & { find: (query: { key: string }) => Promise<unknown> }): Promise<void> {
  await ui.resize({ columns: WIDTH, rows: 12, ...OVER });
  for (let place = 0; place < 168; place += 1) {
    await ui.pointer({ type: "move", x: (place % 24) * 3, y: 11 - Math.floor(place / 24), ...OVER });
    if ((await ui.find({ key: "over:main" })) !== undefined) {
      return;
    }
  }
  throw new Error("the main conversation is not in the picture");
}

// The agent has the first seat, one step in front of the back wall, where a character is 0.63 of its size: 11 pixels high
// and 10 wide. Its feet are at 69 across, and at 42 down in 12 rows and 76 in 18. A cell is 4 by 8, and the bar of the card takes one more at the left.
for (const [rows, pane, top] of [
  [12, PANE, 2],
  [18, TALL_PANE, 7],
] as const) {
  test(`scene: at ${rows} rows a card with the name and ↗ stands over the character under the pointer`, async ($, on) => {
    on("ui.blit", () => ({ value: {} }));
    const { ui } = await startPane($, on, undefined, pane);
    expect(await cardOn(ui)).toBeNull();
    const spot = await pointTo(ui, "a1", rows);
    const card = (await cardOn(ui))!;
    expect(card).toEqual({ name: " Task a1 ↗ ", top, left: 15, width: 11, height: 5 });
    // The pointer is in it, below the name.
    expect(spot.y).toBeGreaterThan(top);
    expect(spot.y).toBeLessThan(top + 5);
    // The only place that has the name.
    expect(drawnText(await ui.drawn()).match(/Task a1/g)).toHaveLength(1);
    await ui.unmount();
  });
}

test("scene: a leave as the card comes up leaves it there, and a move over empty ground takes it away", async ($, on) => {
  on("ui.blit", () => ({ value: {} }));
  const { ui } = await startPane($, on);
  const spot = await pointTo(ui, "a1", 12);
  await ui.pointer({ type: "leave", ...spot, ...OVER });
  expect(await cardOn(ui)).toMatchObject({ name: " Task a1 ↗ " });
  await ui.pointer({ type: "move", x: 40, y: 0, ...OVER });
  expect(await cardOn(ui)).toBeNull();
  await ui.unmount();
});

test("scene: three seconds after the last word of the pointer the card goes by itself", async ($, on) => {
  on("ui.blit", () => ({ value: {} }));
  // Nobody works and the minute is over, so the pointer has to wake the scene.
  const { ui, clock } = await startPane($, on, []);
  await clock.advance(PLAY_MS * 2);
  await findMain(ui);
  expect(await cardOn(ui)).toMatchObject({ name: " Main conversation ↗ " });
  await clock.advance(CARD_MS);
  expect(await cardOn(ui)).not.toBeNull();
  // It goes at a beat, and there are two in a second.
  await clock.advance(1000);
  expect(await cardOn(ui)).toBeNull();
  await ui.unmount();
});

test("scene: a card goes by itself also where the system asks for less motion", async ($, on) => {
  on("ui.blit", () => ({ value: {} }));
  const { ui, clock } = await startPane($, on);
  await ui.post({ still: true }, OVER);
  await pointTo(ui, "a1", 12);
  expect(await cardOn(ui)).not.toBeNull();
  await clock.advance(CARD_MS + 1000);
  expect(await cardOn(ui)).toBeNull();
  await ui.post({ still: false }, OVER);
  await ui.unmount();
});

test("scene: a press on the card shows the agent in Claude, and the pane stays on the scene", async ($, on) => {
  on("ui.blit", () => ({ value: {} }));
  const asked = views(on);
  const { ui } = await startPane($, on);
  await pointTo(ui, "a1", 12);
  await ui.press({ key: "over:a1" });
  expect(asked).toEqual(["a1"]);
  expect((await tabRow(ui)).chosen).toBe("✿");
  await findMain(ui);
  await ui.press({ key: "over:main" });
  expect(asked).toEqual(["a1", "back to the main one"]);
  expect((await tabRow(ui)).chosen).toBe("✿");
  await ui.unmount();
});

test("scene: a press on the card makes the character hop at once", async ($, on) => {
  let sent = 0;
  on("ui.blit", () => {
    sent += 1;
    return { value: {} };
  });
  views(on);
  const { ui, clock } = await startPane($, on, []);
  await findMain(ui);
  await clock.advance(1000);
  await ui.press({ key: "over:main" });
  // Everybody stands, so without a hop there is one beat in half a second at most.
  let beats = 0;
  for (let beat = 0; beat < 3; beat += 1) {
    sent = 0;
    await clock.advance(TICK_MS);
    beats += Number(sent > 0);
  }
  expect(beats).toBe(3);
  await ui.unmount();
});

test("scene: where Claude refuses, a press on the card opens the agent's page in Agents", async ($, on) => {
  on("ui.blit", () => ({ value: {} }));
  const asked = views(on, { deny: "no agent under that id" });
  const { ui } = await startPane($, on);
  await pointTo(ui, "a1", 12);
  await ui.press({ key: "over:a1" });
  expect(asked).toEqual(["a1"]);
  expect((await tabRow(ui)).chosen).toBe("Agents");
  expect(await ui.find({ key: "agents:back" })).toBeDefined();
  expect(await ui.find({ type: "Text", text: /Task a1/ })).toBeDefined();
  await ui.unmount();
});

test("scene: a press that reaches the character before its card opens the agent's page, and odd words do nothing", async ($, on) => {
  on("ui.blit", () => ({ value: {} }));
  const { ui } = await startPane($, on);
  const spot = cellOf("a1", 12);
  await ui.resize({ columns: WIDTH, rows: 12, ...OVER });
  await ui.pointer({ type: "down", ...spot, button: "left", ...OVER });
  expect(await ui.find({ key: "agents:back" })).toBeDefined();
  await ui.press({ key: "agents:back" });
  await showTab(ui, "terrarium");
  await ui.post({ open: 7 }, OVER);
  await ui.post({ point: "here" }, OVER);
  expect((await tabRow(ui)).chosen).toBe("✿");
  expect(await cardOn(ui)).toBeNull();
  await ui.unmount();
});

test("scene: a long name is cut so that the card stays in the scene", async ($, on) => {
  on("ui.blit", () => ({ value: {} }));
  const name = "Count the pages of the big book ".repeat(4).trim();
  const { ui } = await startPane($, on, [{ ...listed("a1"), label: name, description: name }]);
  await pointTo(ui, "a1", 12);
  const card = (await cardOn(ui))!;
  expect(card.name.length).toBeLessThanOrEqual(WIDTH - 1);
  expect(card.name).toMatch(/^ Count the pages.*… ↗ $/);
  expect(Number(card.left) + 1 + Number(card.width)).toBeLessThanOrEqual(WIDTH);
  await ui.unmount();
});

test("world: who the pointer is on keeps its place over ten beats, and goes on after them", () => {
  const world = createWorld(WIDTH, [member("main"), member("a1")], false);
  const [main] = world.actors;
  const places = () => world.actors.map(({ x, y }) => `${x} ${y}`);
  // Long enough that both have walked.
  const start = places();
  run(world, 20);
  expect(places()[0]).not.toBe(start[0]);
  while (!main!.isWalking) {
    step(world, TICK);
  }
  world.heldId = "main";
  const held = places()[0];
  for (let beat = 0; beat < 10; beat += 1) {
    step(world, TICK);
    expect(places()[0]).toBe(held!);
    expect(main!.isWalking).toBe(false);
  }
  world.heldId = "";
  step(world, TICK);
  expect(places()[0]).not.toBe(held!);
});

/** The rows that the scene of block characters shows. */
async function blockRows(ui: { drawn: (scope: { in: string }) => Promise<unknown> }): Promise<string[]> {
  const [column] = drawnElements(await ui.drawn({ in: "scene" }));
  return (column?.children ?? []).map((row) => drawnText(row));
}

test("scene: one of block characters has the same card over who stands under the pointer", async ($, on) => {
  on("ui.blit", () => ({ value: { deny: "the Image draws its alt here" } }));
  const asked = views(on);
  const { ui, clock } = await startPane($, on, undefined, TALL_PANE);
  await clock.advance(TICK_MS * 10);
  expect(await blockRows(ui)).toHaveLength(18);
  const world = createWorld(WIDTH, [member("main"), member("a1", { mood: "work" })], false);
  const { x, y } = world.actors[1]!;
  // Two pixels a row, and six rows of sky over the tank. The name stands over the six pixels of the body.
  const spot = { x: Math.round(x) + 3, y: 6 + Math.floor((y - 2) / 2) };
  await ui.pointer({ type: "move", ...spot, in: "scene" });
  const top = 6 + Math.floor((y - SPRITE_HEIGHT) / 2) - 1;
  const card = { name: " Task a1 ↗ ", top, left: Math.round(x) - 1, width: 11, height: 5 };
  expect(await cardOn(ui)).toEqual(card);
  await ui.pointer({ type: "leave", x: 40, y: 0, in: "scene" });
  expect(await cardOn(ui)).toEqual(card);

  await ui.press({ key: "over:a1" });
  expect(asked).toEqual(["a1"]);
  expect((await tabRow(ui)).chosen).toBe("✿");

  await ui.pointer({ type: "move", x: 40, y: 0, in: "scene" });
  expect(await cardOn(ui)).toBeNull();
  await ui.pointer({ type: "move", ...spot, in: "scene" });
  await ui.advance(CARD_MS + 400);
  expect(await cardOn(ui)).toBeNull();

  await ui.pointer({ type: "move", ...spot, in: "scene" });
  await showTab(ui, "files");
  await showTab(ui, "terrarium");
  expect(await cardOn(ui)).toBeNull();

  await ui.pointer({ type: "down", ...spot, button: "left", in: "scene" });
  expect((await tabRow(ui)).chosen).toBe("Agents");
  expect(await ui.find({ key: "agents:back" })).toBeDefined();
  await ui.unmount();
});

test("scene: one of block characters hops at every press on its card", async ($, on) => {
  on("ui.blit", () => ({ value: { deny: "the Image draws its alt here" } }));
  views(on);
  const { ui, clock } = await startPane($, on, []);
  await clock.advance(TICK_MS * 10);
  for (let place = 0; place < 168 && (await cardOn(ui)) === null; place += 1) {
    await ui.pointer({ type: "move", x: (place % 24) * 3, y: 11 - Math.floor(place / 24), in: "scene" });
  }
  // The cells of the card, without those of a butterfly beside it.
  const { left, top } = (await cardOn(ui))!;
  const rows = async () =>
    (await blockRows(ui))
      .slice(Number(top) + 1, Number(top) + 5)
      .map((row) => row.slice(Number(left) + 1, Number(left) + 7))
      .join("\n");
  await ui.advance(1000);
  for (let press = 0; press < 2; press += 1) {
    const before = await rows();
    await ui.advance(200);
    expect(await rows()).toBe(before);
    await ui.press({ key: "over:main" });
    await ui.advance(200);
    expect(await rows()).not.toBe(before);
    await ui.advance(600);
  }
  await ui.unmount();
});

test("scene: in the picture the nearer of two characters is the one found", () => {
  const world = createWorld(WIDTH, [member("far"), member("near")], false);
  const [far, near] = world.actors;
  const middle = WIDTH / 2 - 3;
  Object.assign(far!, { x: middle, y: BACK });
  Object.assign(near!, { x: middle, y: FRONT });
  expect(actorNear(world, SCENE_ROWS, 0.5, 0.3)?.id).toBe("far");
  expect(actorNear(world, SCENE_ROWS, 0.5, 0.8)?.id).toBe("near");
  expect(actorNear(world, SCENE_ROWS, 0.1, 0.8)).toBeUndefined();
});

test("scene: the picture shows every mood at every hour, in one palette", () => {
  const moods = ["work", "idle", "wait", "ask", "done", "fail", "sleep"] as const;
  for (const hour of [3, 12, 19]) {
    const members = moods.map((mood, index) =>
      member(index === 0 ? "main" : mood, {
        mood,
        character: CHARACTER_NAMES[index % CHARACTER_NAMES.length]!,
      }),
    );
    const world = createWorld(WIDTH, members, false);
    let picture: Picture | null = null;
    for (let index = 0; index < 15; index += 1) {
      step(world, 1600);
      picture = paintPicture(picture, world, hour, SCENE_ROWS);
    }
    expect(picture!.palette.colors.length).toBeLessThan(200);
    expect(picture!.frame.data.includes(0)).toBe(false);
  }
});

test("scene: the same look is the same frame, so an unchanged one is never drawn", () => {
  for (const hour of [13, 23]) {
    const world = createWorld(
      WIDTH,
      [
        member("main", { mood: "work", doing: "command" }),
        member("a1", { character: "flyer", mood: "work" }),
        member("a2", { character: "hopper", mood: "wait" }),
      ],
      false,
    );
    let picture: Picture | null = null;
    let look = "";
    let frame = "";
    let repeats = 0;
    for (let index = 0; index < 150; index += 1) {
      step(world, TICK_MS);
      picture = paintPicture(picture, world, hour, SCENE_ROWS);
      const nextLook = lookOf(world, hour, SCENE_ROWS);
      const nextFrame = String(picture.frame.data);
      if (nextLook === look) {
        repeats += 1;
        expect(nextFrame === frame).toBe(true);
      }
      look = nextLook;
      frame = nextFrame;
    }
    expect(repeats).toBeGreaterThan(5);
  }
});

test("scene: its tab is there from 40 columns on, and only in the terminal", async ($, on) => {
  mock.clock(on, { now: NOW });
  const withScene = ["Agents", "Files", "Network", "✿", "Questions"];
  const without = ["Agents", "Files", "Network", "Questions"];
  for (const [surface, bodyColumns, labels] of [
    ["terminal", 44, withScene],
    ["terminal", 40, withScene],
    ["terminal", 39, without],
    ["vscode", 90, without],
    ["desktop", 90, without],
    ["mobile", 90, without],
  ] as const) {
    const ui = await $.ui.mount({ ...PANE, props: { ...PANE.props, bodyColumns }, surface });
    expect((await tabRow(ui)).labels).toEqual(labels);
    await ui.unmount();
  }
});

test("scene: a pane that gets too narrow shows the first tab, and the scene again when it is wide", async ($, on) => {
  on("ui.blit", () => ({ value: {} }));
  const { ui } = await startPane($, on);
  expect((await tabRow(ui)).chosen).toBe("✿");
  await ui.redraw({ ...PANE.props, bodyColumns: 39 });
  expect((await tabRow(ui)).chosen).toBe("Agents");
  expect(await ui.find({ type: "Text", text: /^Main conversation/ })).toBeDefined();
  await ui.redraw(PANE.props);
  expect((await tabRow(ui)).chosen).toBe("✿");
  await ui.unmount();
});

test("scene: it takes the room under the tabs in whole tiles, 12 rows at least and 18 at most", async ($, on) => {
  on("ui.blit", () => ({ value: {} }));
  mock.clock(on, { now: NOW });
  const resetsAt = new Date(NOW + 3_600_000).toISOString();
  on("session.usage", () => ({
    value: {
      startedAt: 0,
      context: { window: 200_000 },
      rateLimits: ["five_hour", "seven_day", "spend_limit"].map((kind) => ({ kind, percentUsed: 1, resetsAt })),
    },
  }));
  for (const [bodyRows, room, rows] of [
    [28, 22, 18],
    [24, 18, 18],
    [23, 17, 15],
    [60, 54, 18],
    [18, 12, 12],
    [14, 8, 12],
  ] as const) {
    const ui = await $.ui.mount({ ...PANE, props: { ...PANE.props, scroll: { offset: 0, bodyRows } } });
    await showTab(ui, "terrarium");
    const across = Math.ceil(WIDTH / TILE_COLUMNS);
    const tiles = await tilesOf(ui);
    const high = tiles.filter((_, index) => index % across === 0).reduce((sum, tile) => sum + tile.rows, 0);
    expect([bodyRows, high]).toEqual([bodyRows, rows]);
    expect((await ui.find({ type: "Client", key: "scene-over" }))?.props).toMatchObject({ width: WIDTH, height: rows });
    const boxes = drawnElements(await ui.drawn()).filter(({ type }) => type === "Box");
    // Nothing scrolls. The box around the scene is the room, and what does not fit is cut at the top.
    expect(boxes.filter(({ props }) => props?.["overflowY"] === "scroll")).toEqual([]);
    const [, around] = boxes.filter(({ props }) => props?.["overflow"] === "hidden");
    expect(around?.props).toMatchObject({ height: room });
    const scene = boxes.find(({ props }) => props?.["marginTop"] !== undefined);
    expect(scene?.props?.["marginTop"]).toBe(Math.min(0, room - rows));
    await ui.unmount();
  }
});

test("scene: with another tab open nothing plays, and it plays again when its tab opens", async ($, on) => {
  const sent: string[] = [];
  on("ui.blit", (_$, e) => {
    sent.push(e.key);
    return { value: {} };
  });
  const { ui, clock } = await startPane($, on);
  await clock.advance(3000);
  expect(sent.length).toBeGreaterThan(0);
  for (const tab of ["files", "agents", "network", "questions"]) {
    await showTab(ui, tab);
    expect(await ui.find({ type: "Image" })).toBeUndefined();
    sent.length = 0;
    await clock.advance(10_000);
    expect(sent).toEqual([]);
  }
  await showTab(ui, "terrarium");
  await clock.advance(3000);
  expect(sent.length).toBeGreaterThan(0);
  await ui.unmount();
});

test("scene: another surface that draws the session's pane does not stop the terminal's scene", async ($, on) => {
  const sent: string[] = [];
  on("ui.blit", (_$, e) => {
    sent.push(e.key);
    return { value: {} };
  });
  const { ui, clock } = await startPane($, on);
  const desktop = await $.ui.mount({ ...PANE, requestId: "session-panel", surface: "desktop" });
  sent.length = 0;
  await clock.advance(3000);
  expect(sent.length).toBeGreaterThan(0);
  await desktop.unmount();
  await ui.unmount();
});

test("scene: a session that had 1.9.0 with its scene folded has the tab, and the kept fold is gone", async ($, on) => {
  const kept: Record<string, unknown> = { sceneSize: "folded", other: 1 };
  on("store.get", (_$, e) => ({ value: kept[e.key] }));
  on("store.delete", (_$, e) => {
    delete kept[e.key];
    return { value: undefined };
  });
  on("ui.blit", () => ({ value: {} }));
  keptFromBefore(on, { pane: { shape: "pane-7", value: { tab: "questions", folded: [] } }, sceneSize: "folded" });
  mock.clock(on, { now: NOW });
  on("agent.list", () => ({ value: [] }));
  on("command.register", (_$, e) => ({ value: { command: e.name } }));
  on("session.start", (_$, e) => ({ cwd: e.cwd }));
  await $.session.start({ cwd: "/", surface: "terminal", isInteractive: true });
  expect(kept).toEqual({ other: 1 });
  const ui = await $.ui.mount(PANE);
  expect((await tabRow(ui)).chosen).toBe("Questions");
  expect(await ui.find({ type: "Text", text: /Terrarium/ })).toBeUndefined();
  await showTab(ui, "terrarium");
  expect(await tilesOf(ui)).toHaveLength((WIDTH / TILE_COLUMNS) * (SCENE_ROWS / TILE_ROWS));
  await ui.unmount();
});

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
        const rows = paintScene(
          world,
          index % 24,
          {
            text: " main ",
            x: 0,
            row: 1,
          },
          SCENE_ROWS,
        );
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
  const first = JSON.stringify(paintScene(world, 12, null, SCENE_ROWS));
  run(world, 5);
  expect(JSON.stringify(paintScene(world, 12, null, SCENE_ROWS))).toBe(first);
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

for (const [rows, pane] of [
  [12, PANE],
  [18, TALL_PANE],
] as const) {
  test(`scene: at ${rows} rows pointing at a character names it, and a click opens its agent`, async ($, on) => {
    on("ui.blit", () => ({ value: {} }));
    const { ui } = await startPane($, on, undefined, pane);
    const over = { in: "scene-over" } as const;
    const spot = cellOf("a1", rows);
    await ui.resize({ columns: WIDTH, rows, ...over });
    await ui.pointer({ type: "move", ...spot, ...over });
    expect(await ui.find({ type: "Text", text: /Task a1/ })).toBeDefined();
    await ui.pointer({ type: "leave", ...spot, ...over });
    expect(await ui.find({ type: "Text", text: /Task a1/ })).toBeUndefined();
    await ui.pointer({ type: "down", ...spot, button: "left", ...over });
    expect(await ui.find({ key: "agents:back" })).toBeDefined();
    expect(await ui.find({ type: "Text", text: /Task a1/ })).toBeDefined();
    await ui.press({ key: "agents:back" });
    await showTab(ui, "terrarium");
    await ui.post({ open: 7 }, over);
    await ui.post({ point: "here" }, over);
    expect(await ui.find({ key: "agents:back" })).toBeUndefined();
    await ui.unmount();
  });
}

/** The rows that the scene of block characters shows. */
async function blockRows(ui: { drawn: (scope: { in: string }) => Promise<unknown> }): Promise<string[]> {
  const [column] = drawnElements(await ui.drawn({ in: "scene" }));
  return (column?.children ?? []).map((row) => drawnText(row));
}

test("scene: a tall one of block characters names and opens who stands under the pointer", async ($, on) => {
  on("ui.blit", () => ({ value: { deny: "the Image draws its alt here" } }));
  const { ui, clock } = await startPane($, on, undefined, TALL_PANE);
  await clock.advance(TICK_MS * 10);
  expect(await blockRows(ui)).toHaveLength(18);
  const world = createWorld(WIDTH, [member("main"), member("a1", { mood: "work" })], false);
  const { x, y } = world.actors[1]!;
  // Two pixels a row, and six rows of sky over the tank. The name stands over the six pixels of the body.
  const spot = { x: Math.round(x) + 3, y: 6 + Math.floor((y - 2) / 2) };
  await ui.pointer({ type: "move", ...spot, in: "scene" });
  const named = (await blockRows(ui)).findIndex((row) => row.includes(" Task a1 "));
  expect(named).toBe(6 + Math.floor((y - SPRITE_HEIGHT) / 2) - 1);
  await ui.pointer({ type: "down", x: spot.x, y: spot.y - 6, button: "left", in: "scene" });
  expect((await tabRow(ui)).chosen).toBe("✿");
  await ui.redraw(PANE.props);
  expect(await blockRows(ui)).toHaveLength(12);
  await ui.redraw(TALL_PANE.props);
  await ui.pointer({ type: "down", ...spot, button: "left", in: "scene" });
  expect((await tabRow(ui)).chosen).toBe("Agents");
  expect(await ui.find({ key: "agents:back" })).toBeDefined();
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
    const around = boxes.find(({ props }) => props?.["overflow"] === "hidden");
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

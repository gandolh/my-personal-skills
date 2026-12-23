import type { ClientSurface, RenderElement } from "claude-code";

import type { Card, Member, World } from "../world/actors";
import { CARD_MS, WAKE_MS } from "../world/actors";
import { SPRITE_HEIGHT } from "../world/art";
import { SCENE_ROWS } from "../world/tank";
import { actorAt, createWorld, isMoving, isWorking, poke, resize, setCast, step } from "../world/world";
import type { Run } from "./paint";
import { paintScene } from "./paint";

type SceneProps = {
  members: readonly Member[];
  columns: number;
  rows: number;
  hour: number;
  /** Who was pressed on its card last, and the number of presses so far. */
  poke: { id: string; count: number };
};

type Stage = {
  world: World;
  height: number;
  cast: string;
  hour: number;
  pokes: number;
  /** What the pane was told of who is under the pointer. */
  told: string;
  pointedMs: number;
  drawn: string;
  rows: Run[][];
  quietMs: number;
  waitedMs: number;
};

type SceneState = { stage: Stage; frame: number };

const TICK_MS = 200;

const CALM_TICK_MS = 400;

const PLAY_MS = 60_000;

export default function Scene(props: SceneProps, surface: ClientSurface<SceneState>): RenderElement {
  const stage = surface.state?.stage ?? startStage(props, surface);
  followProps(stage, props, surface);
  const { Box } = surface.elements;
  return <Box flexDirection="column">{stage.rows.map((row) => sceneRow(surface, row))}</Box>;
}

function sceneRow(surface: ClientSurface<SceneState>, row: readonly Run[]): RenderElement {
  const { Text } = surface.elements;
  return (
    <Text wrap="truncate-end">
      {row.map((run) => (
        <Text color={run.color === "" ? undefined : run.color} backgroundColor={run.background}>
          {run.text}
        </Text>
      ))}
    </Text>
  );
}

function startStage(props: SceneProps, surface: ClientSurface<SceneState>): Stage {
  const stage: Stage = {
    world: createWorld(props.columns, props.members, surface.isMotionReduced),
    height: props.rows,
    cast: JSON.stringify(props.members),
    hour: props.hour,
    pokes: props.poke.count,
    told: "null",
    pointedMs: 0,
    drawn: "",
    rows: [],
    quietMs: 0,
    waitedMs: 0,
  };
  let frame = 0;
  surface.setState({ stage, frame });
  surface.every(TICK_MS, () => {
    stage.pointedMs += TICK_MS;
    if (stage.world.heldId !== "" && stage.pointedMs >= CARD_MS) {
      stage.world.heldId = "";
      tell(stage, surface);
    }
    if (!surface.isWindowFocused || stage.world.isStill) {
      return;
    }
    if (stage.quietMs >= PLAY_MS && !isWorking(stage.world)) {
      return;
    }
    stage.quietMs += TICK_MS;
    stage.waitedMs += TICK_MS;
    if (!isMoving(stage.world) && stage.waitedMs < CALM_TICK_MS) {
      return;
    }
    step(stage.world, stage.waitedMs);
    stage.waitedMs = 0;
    if (paint(stage)) {
      frame += 1;
      surface.setState({ stage, frame });
    }
  });
  surface.onPointer((event) => {
    // It leaves the scene as well when the card comes up under it.
    if (event.type === "leave") {
      return;
    }
    const actor = actorAt(stage.world, event.x, (event.y - skyOver(stage)) * 2);
    stage.world.heldId = actor?.id ?? "";
    if (actor !== undefined) {
      wake(stage);
    }
    if (event.type === "down" && actor !== undefined) {
      poke(stage.world, actor.id);
      surface.post({ card: cardOf(stage), open: actor.id });
      return;
    }
    tell(stage, surface);
  });
  return stage;
}

function followProps(stage: Stage, props: SceneProps, surface: ClientSurface<SceneState>): void {
  const cast = JSON.stringify(props.members);
  if (cast !== stage.cast) {
    stage.cast = cast;
    stage.quietMs = 0;
    setCast(stage.world, props.members);
  }
  resize(stage.world, props.columns);
  stage.hour = props.hour;
  stage.height = props.rows;
  if (props.poke.count !== stage.pokes) {
    stage.pokes = props.poke.count;
    poke(stage.world, props.poke.id);
    wake(stage);
  }
  stage.world.isStill = surface.isMotionReduced;
  if (stage.world.isStill) {
    step(stage.world, 0);
  }
  paint(stage);
}

function paint(stage: Stage): boolean {
  const rows = paintScene(stage.world, stage.hour, stage.height);
  const drawn = JSON.stringify(rows);
  if (drawn === stage.drawn) {
    return false;
  }
  stage.rows = rows;
  stage.drawn = drawn;
  return true;
}

function wake(stage: Stage): void {
  stage.quietMs = Math.min(stage.quietMs, PLAY_MS - WAKE_MS);
  stage.pointedMs = 0;
}

/** The pane draws the card over the scene, so a press on it is the person's own. */
function tell(stage: Stage, surface: ClientSurface<SceneState>): void {
  const card = cardOf(stage);
  const told = JSON.stringify(card);
  if (told !== stage.told) {
    stage.told = told;
    surface.post({ card });
  }
}

function cardOf(stage: Stage): Card | null {
  const actor = stage.world.actors.find((entry) => entry.id === stage.world.heldId);
  if (actor === undefined) {
    return null;
  }
  const top = skyOver(stage) + Math.floor((actor.y - SPRITE_HEIGHT) / 2) - 1;
  return { id: actor.id, name: actor.name, left: Math.round(actor.x), top };
}

/** The rows of sky over the tank, whose own rows stand at the bottom. */
function skyOver(stage: Stage): number {
  return stage.height - SCENE_ROWS;
}

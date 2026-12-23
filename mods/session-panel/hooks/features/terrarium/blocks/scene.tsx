import type { ClientSurface, RenderElement } from "claude-code";

import type { Member, World } from "../world/actors";
import { SPRITE_HEIGHT } from "../world/art";
import { SCENE_ROWS } from "../world/tank";
import { actorAt, createWorld, isMoving, isWorking, poke, resize, setCast, step } from "../world/world";
import type { Label, Run } from "./paint";
import { paintScene } from "./paint";

type SceneProps = {
  members: readonly Member[];
  columns: number;
  rows: number;
  hour: number;
};

type Stage = {
  world: World;
  height: number;
  cast: string;
  hour: number;
  hovered: string;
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
    hovered: "",
    drawn: "",
    rows: [],
    quietMs: 0,
    waitedMs: 0,
  };
  let frame = 0;
  surface.setState({ stage, frame });
  surface.every(TICK_MS, () => {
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
    const actor = event.type === "leave" ? undefined : actorAt(stage.world, event.x, (event.y - skyOver(stage)) * 2);
    if (event.type === "down" && actor !== undefined) {
      poke(stage.world, actor.id);
      stage.quietMs = 0;
      surface.post({ open: actor.id });
    }
    stage.hovered = actor?.id ?? "";
    if (paint(stage)) {
      frame += 1;
      surface.setState({ stage, frame });
    }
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
  stage.world.isStill = surface.isMotionReduced;
  if (stage.world.isStill) {
    step(stage.world, 0);
  }
  paint(stage);
}

function paint(stage: Stage): boolean {
  const rows = paintScene(stage.world, stage.hour, labelOf(stage), stage.height);
  const drawn = JSON.stringify(rows);
  if (drawn === stage.drawn) {
    return false;
  }
  stage.rows = rows;
  stage.drawn = drawn;
  return true;
}

function labelOf(stage: Stage): Label | null {
  const actor = stage.world.actors.find((entry) => entry.id === stage.hovered);
  if (actor === undefined) {
    return null;
  }
  const text = ` ${actor.name.slice(0, Math.max(0, stage.world.width - 2))} `;
  const x = Math.min(Math.round(actor.x), stage.world.width - text.length);
  const row = Math.floor((actor.y - SPRITE_HEIGHT) / 2) - 1;
  return { text, x: Math.max(0, x), row: skyOver(stage) + Math.max(0, row) };
}

/** The rows of sky over the tank, whose own rows stand at the bottom. */
function skyOver(stage: Stage): number {
  return stage.height - SCENE_ROWS;
}

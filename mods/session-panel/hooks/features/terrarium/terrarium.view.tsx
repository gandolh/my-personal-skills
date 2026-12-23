import type { EngineInterface, RenderElement } from "claude-code";

import { cutEnd } from "../../common/format";
import { cellSize, isWindowBlurred, sessionStatus } from "../../common/session";
import type { PaneView } from "../../pane/pane.service";
import { settings } from "../../settings";
import type { Kit } from "../../ui/components";
import { flatten } from "../agents/agent-tree";
import { loadAgentTree } from "../agents/agents.service";
import { readUses } from "../capture/capture.service";
import { castOf } from "./cast";
import type { SceneWish } from "./show";
import { TILE_ROWS } from "./picture/tiles";
import { canShowPictures, playOn, viewScene } from "./show";
import type { Member } from "./world/actors";
import { SCENE_ROWS } from "./world/tank";

const MIN_COLUMNS = 40;

const MAX_ROWS = 18;

const CAPTION_MARGIN = 2;

const CAPTION_INK = "#F2EFE6";

const CAPTION_PAPER = "#1C2624";

type BlockProps = { members: readonly Member[]; columns: number; rows: number; hour: number };

/** Whether there is a scene to show here. Its tab is there only then. */
export function hasTerrarium({ els, isTerminal, bodyColumns }: Kit): boolean {
  return settings().isTerrariumOn && isTerminal && bodyColumns >= MIN_COLUMNS && "Client" in els;
}

export async function drawTerrarium($: EngineInterface, view: PaneView): Promise<RenderElement[]> {
  const { kit, now, requestId } = view;
  const rows = sceneRows(view.room);
  const members = castOf(
    {
      status: await sessionStatus($),
      agents: flatten(await loadAgentTree($)),
      uses: await readUses($),
      now,
    },
    kit.bodyColumns,
  );
  const scene = canShowPictures()
    ? pictureScene(kit, {
        members,
        columns: kit.bodyColumns,
        rows,
        now,
        cell: await cellSize($),
        isAway: await isWindowBlurred($),
      })
    : blockScene(kit, { members, columns: kit.bodyColumns, rows, hour: new Date(now).getHours() });
  playOn($, requestId);
  return scene === null ? [] : [atTheBottom(view, scene, rows)];
}

/** As high as the room, in whole tiles. */
function sceneRows(room: number): number {
  return Math.min(MAX_ROWS, Math.max(SCENE_ROWS, room - (room % TILE_ROWS)));
}

/** In a room that is too low the scene loses its sky, and keeps its floor. */
function atTheBottom({ kit, room }: PaneView, scene: RenderElement, rows: number): RenderElement {
  const { Box } = kit.els;
  return (
    <Box flexShrink={0} marginTop={Math.min(0, room - rows)}>
      {scene}
    </Box>
  );
}

function pictureScene(kit: Kit, wish: SceneWish): RenderElement | null {
  const { els, bodyColumns: columns } = kit;
  if (!("Image" in els) || !("Client" in els)) {
    return null;
  }
  const { Box, Client, Image } = els;
  const { rows } = wish;
  const view = viewScene(wish);
  return (
    <Box width={columns} height={rows} flexShrink={0}>
      <Box flexDirection="column">
        {view.rows.map((row) => (
          <Box flexDirection="row">
            {row.map((tile) => (
              <Image key={tile.key} source={{ png: tile.png }} columns={tile.columns} rows={tile.rows} alt=" " />
            ))}
          </Box>
        ))}
      </Box>
      <Box position="absolute" top={0} left={0}>
        <Client key="scene-over" module="./over.tsx" width={columns} height={rows} props={{ columns, rows }} />
      </Box>
      {caption(kit, view.caption, rows - 1)}
    </Box>
  );
}

function caption(kit: Kit, name: string, top: number): RenderElement | null {
  if (name === "") {
    return null;
  }
  const { Box, Text } = kit.els;
  const room = kit.bodyColumns - CAPTION_MARGIN * 2 - 2;
  return (
    <Box position="absolute" top={top} left={CAPTION_MARGIN}>
      <Text color={CAPTION_INK} backgroundColor={CAPTION_PAPER}>
        {` ${cutEnd(name, room)} `}
      </Text>
    </Box>
  );
}

function blockScene(kit: Kit, props: BlockProps): RenderElement | null {
  if (!("Client" in kit.els)) {
    return null;
  }
  const { Client } = kit.els;
  return <Client key="scene" module="./blocks/scene.tsx" width={props.columns} height={props.rows} props={props} />;
}

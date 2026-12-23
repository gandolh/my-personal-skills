import type { EngineInterface, RenderElement } from "claude-code";

import { cellSize, isWindowBlurred, sessionStatus } from "../../common/session";
import type { PaneView } from "../../pane/pane.service";
import { settings } from "../../settings";
import type { Kit } from "../../ui/components";
import { flatten } from "../agents/agent-tree";
import { loadAgentTree } from "../agents/agents.service";
import { readUses } from "../capture/capture.service";
import { drawCard } from "./card";
import { castOf } from "./cast";
import type { Poke, SceneWish } from "./show";
import { TILE_ROWS } from "./picture/tiles";
import { canShowPictures, playOn, viewBlocks, viewScene } from "./show";
import type { Member } from "./world/actors";
import { SCENE_ROWS } from "./world/tank";

const MIN_COLUMNS = 40;

const MAX_ROWS = 18;

type BlockProps = { members: readonly Member[]; columns: number; rows: number; hour: number; poke: Poke };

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
    ? pictureScene($, view, {
        members,
        columns: kit.bodyColumns,
        rows,
        now,
        cell: await cellSize($),
        isAway: await isWindowBlurred($),
      })
    : blockScene($, view, {
        members,
        columns: kit.bodyColumns,
        rows,
        hour: new Date(now).getHours(),
        poke: viewBlocks().poke,
      });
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

function pictureScene($: EngineInterface, { kit, requestId }: PaneView, wish: SceneWish): RenderElement | null {
  const { els, bodyColumns: columns } = kit;
  if (!("Image" in els) || !("Client" in els)) {
    return null;
  }
  const { Box, Client, Image } = els;
  const { rows } = wish;
  const scene = viewScene(wish);
  return (
    <Box width={columns} height={rows} flexShrink={0}>
      <Box flexDirection="column">
        {scene.rows.map((row) => (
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
      {drawCard($, kit, scene.card, columns, requestId)}
    </Box>
  );
}

function blockScene($: EngineInterface, { kit, requestId }: PaneView, props: BlockProps): RenderElement | null {
  if (!("Client" in kit.els)) {
    return null;
  }
  const { Box, Client } = kit.els;
  const { columns, rows } = props;
  return (
    <Box width={columns} height={rows} flexShrink={0}>
      <Client key="scene" module="./blocks/scene.tsx" width={columns} height={rows} props={props} />
      {drawCard($, kit, viewBlocks().card, columns, requestId)}
    </Box>
  );
}

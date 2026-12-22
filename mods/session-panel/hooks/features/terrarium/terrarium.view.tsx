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
import { canShowPictures, playOn, stopPlaying, viewScene } from "./show";
import type { Member } from "./world/actors";
import { SCENE_ROWS } from "./world/tank";

const MIN_COLUMNS = 40;

const MIN_ROWS = 30;

const CAPTION_MARGIN = 2;

const CAPTION_INK = "#F2EFE6";

const CAPTION_PAPER = "#1C2624";

export async function drawTerrarium(
  $: EngineInterface,
  view: PaneView,
  isWanted: boolean,
): Promise<RenderElement | null> {
  const { kit, now, requestId } = view;
  if (!isWanted || !hasRoom(view)) {
    stopPlaying();
    return null;
  }
  const members = castOf(
    {
      status: await sessionStatus($),
      agents: flatten(await loadAgentTree($)),
      uses: await readUses($),
      now,
    },
    kit.bodyColumns,
  );
  if (!canShowPictures()) {
    return blockScene(kit, now, members);
  }
  const scene = pictureScene(kit, {
    members,
    columns: kit.bodyColumns,
    now,
    cell: await cellSize($),
    isAway: await isWindowBlurred($),
  });
  playOn($, requestId);
  return scene;
}

function hasRoom({ kit }: PaneView): boolean {
  const isLarge = kit.bodyColumns >= MIN_COLUMNS && kit.bodyRows >= MIN_ROWS;
  return settings().isTerrariumOn && kit.isTerminal && isLarge;
}

function pictureScene(kit: Kit, wish: SceneWish): RenderElement | null {
  const { els, bodyColumns: columns } = kit;
  if (!("Image" in els) || !("Client" in els)) {
    return null;
  }
  const { Box, Client, Image } = els;
  const view = viewScene(wish);
  return (
    <Box width={columns} height={SCENE_ROWS} flexShrink={0}>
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
        <Client
          key="scene-over"
          module="./over.tsx"
          width={columns}
          height={SCENE_ROWS}
          props={{ columns, rows: SCENE_ROWS }}
        />
      </Box>
      {caption(kit, view.caption)}
    </Box>
  );
}

function caption(kit: Kit, name: string): RenderElement | null {
  if (name === "") {
    return null;
  }
  const { Box, Text } = kit.els;
  const room = kit.bodyColumns - CAPTION_MARGIN * 2 - 2;
  return (
    <Box position="absolute" top={SCENE_ROWS - 1} left={CAPTION_MARGIN}>
      <Text color={CAPTION_INK} backgroundColor={CAPTION_PAPER}>
        {` ${cutEnd(name, room)} `}
      </Text>
    </Box>
  );
}

function blockScene(kit: Kit, now: number, members: readonly Member[]): RenderElement | null {
  const { els, bodyColumns: columns } = kit;
  if (!("Client" in els)) {
    return null;
  }
  const { Client } = els;
  return (
    <Client
      key="scene"
      module="./blocks/scene.tsx"
      width={columns}
      height={SCENE_ROWS}
      props={{ members, columns, hour: new Date(now).getHours() }}
    />
  );
}

import type { EngineInterface, RenderElement } from "claude-code";

import { joinMeta, shortFolder } from "../../common/format";
import type { CellSize } from "../../common/session";
import { cellSize } from "../../common/session";
import type { PaneView } from "../../pane/pane.service";
import type { Kit } from "../../ui/components";
import { Note, oneRowCut, plainOn } from "../../ui/components";
import type { Content, OpenedFile } from "./opened-file";
import { fileTitle } from "./pasted-images";
import { pressClose, pressMove } from "./preview.actions";
import { readPreview } from "./preview.repository";
import { openedFile } from "./preview.service";

/** The tabs, the quota, the heading and the gaps between them. */
const OTHER_ROWS = 13;

const MIN_ROWS = 6;

/** The most cells an Image takes on a side. */
const MAX_CELLS = 255;

const MAX_ZOOM = 2;

const DEFAULT_CELL: CellSize = { width: 8, height: 16 };

export async function drawPreview($: EngineInterface, { kit }: PaneView): Promise<RenderElement[]> {
  const { path, at } = await readPreview($);
  if (path === "") {
    return [Note(kit, "Click a file's name to see it here.")];
  }
  const file = openedFile($, path, at, "Image" in kit.els);
  const heading = drawHeading($, kit, path, file);
  if (file === null) {
    return [heading, Note(kit, "Opening the file…")];
  }
  return [heading, drawContent(kit, file, (await cellSize($)) ?? DEFAULT_CELL)];
}

function drawHeading($: EngineInterface, kit: Kit, path: string, file: OpenedFile | null): RenderElement {
  const { Box, Button, Text } = kit.els;
  return (
    <Box flexDirection="column">
      <Box flexDirection="row" flexWrap="nowrap" gap="sm" alignItems="center">
        <Box flexGrow={1} flexShrink={1}>
          <Text bold wrap={oneRowCut(kit, "truncate-middle")}>
            {fileTitle(path)}
          </Text>
        </Box>
        <Button key="preview:close" plain={plainOn(kit)} onPress={pressClose($)}>
          ✕
        </Button>
      </Box>
      {drawPlace(kit, joinMeta(file?.part ?? "", folderOf(path)))}
      {drawMoves($, kit, file)}
    </Box>
  );
}

function drawPlace(kit: Kit, place: string): RenderElement | null {
  if (place === "") {
    return null;
  }
  const { Text } = kit.els;
  return (
    <Text dimColor wrap={oneRowCut(kit, "truncate-middle")}>
      {place}
    </Text>
  );
}

/** The folder in few letters; empty for a file in the project root. */
function folderOf(path: string): string {
  const end = path.lastIndexOf("/");
  return end === -1 ? "" : shortFolder(path.slice(0, end) || "/");
}

function drawMoves($: EngineInterface, kit: Kit, file: OpenedFile | null): RenderElement | null {
  if (file?.previous === undefined && file?.next === undefined) {
    return null;
  }
  const { Box } = kit.els;
  return (
    <Box flexDirection="row" gap="md">
      {moveButton($, kit, "previous", file.previous)}
      {moveButton($, kit, "next", file.next)}
    </Box>
  );
}

function moveButton(
  $: EngineInterface,
  kit: Kit,
  name: "previous" | "next",
  at: number | undefined,
): RenderElement | null {
  if (at === undefined) {
    return null;
  }
  const { Button } = kit.els;
  return (
    <Button
      key={`preview:${name}`}
      plain={plainOn(kit)}
      hotkey={name === "next" ? "n" : "p"}
      onPress={pressMove($, at)}
    >
      {name === "next" ? "Next ›" : "‹ Previous"}
    </Button>
  );
}

function drawContent(kit: Kit, { path, content }: OpenedFile, cell: CellSize): RenderElement {
  const { Code, Markdown } = kit.els;
  switch (content.kind) {
    case "problem":
      return Note(kit, content.text);
    case "markdown":
      return <Markdown text={content.text} />;
    case "text":
      return <Code source={content.text} path={path} startLine={content.firstLine} />;
    case "picture":
      return drawPicture(kit, path, content, cell);
  }
}

function drawPicture(
  kit: Kit,
  path: string,
  picture: Extract<Content, { kind: "picture" }>,
  cell: CellSize,
): RenderElement {
  const { els } = kit;
  if (!("Image" in els)) {
    return Note(kit, "Pictures show only in a terminal that can draw them.");
  }
  const { Image } = els;
  const natural = { columns: picture.width / cell.width, rows: picture.height / cell.height };
  const rows = picture.fit === "width" ? MAX_CELLS : Math.max(MIN_ROWS, kit.bodyRows - OTHER_ROWS);
  const zoom = Math.min(
    MAX_ZOOM,
    Math.min(MAX_CELLS, kit.columns) / natural.columns,
    Math.min(MAX_CELLS, rows) / natural.rows,
  );
  return (
    <Image
      key="preview"
      source={{ png: picture.png }}
      columns={Math.max(1, Math.round(natural.columns * zoom))}
      rows={Math.max(1, Math.round(natural.rows * zoom))}
      alt={`${fileTitle(path)}: this terminal draws no pictures`}
    />
  );
}

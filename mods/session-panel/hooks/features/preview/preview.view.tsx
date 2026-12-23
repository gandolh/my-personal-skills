import type { EngineInterface, RenderElement } from "claude-code";

import { joinMeta, shortFolder } from "../../common/format";
import type { CellSize } from "../../common/session";
import { cellSize } from "../../common/session";
import type { PaneView } from "../../pane/pane.service";
import type { Kit } from "../../ui/components";
import { Note, oneRowCut, plainOn } from "../../ui/components";
import type { Content, OpenedFile, Page } from "./opened-file";
import { fileTitle } from "./pasted-images";
import { pressBack, pressMove } from "./preview.actions";
import { readPreview } from "./preview.repository";
import { openedFile } from "./preview.service";

/** `‹ Back`, the name, what is shown, the row of moves and the blank row under them. */
const HEAD_ROWS = 5;

/** The most cells an Image takes on a side. */
const MAX_CELLS = 255;

const MAX_ZOOM = 2;

const DEFAULT_CELL: CellSize = { width: 8, height: 16 };

export async function drawPreview($: EngineInterface, { kit, room }: PaneView): Promise<RenderElement[]> {
  const shown = await readPreview($);
  const page = {
    rows: Math.max(1, room - HEAD_ROWS),
    columns: kit.columns,
    cell: (await cellSize($)) ?? DEFAULT_CELL,
  };
  const file = openedFile($, shown, page, "Image" in kit.els);
  const heading = drawHeading($, kit, shown.path, file);
  if (file === null) {
    return [heading, Note(kit, "Opening the file…")];
  }
  return [heading, drawContent(kit, shown.path, file.content, page)];
}

function drawHeading($: EngineInterface, kit: Kit, path: string, file: OpenedFile | null): RenderElement {
  const { Box, Button, Text } = kit.els;
  return (
    <Box flexDirection="column">
      <Button key="preview:back" dimColor plain={plainOn(kit)} hotkey="b" onPress={pressBack($)}>
        ‹ Back
      </Button>
      <Text bold wrap={oneRowCut(kit, "truncate-middle")}>
        {fileTitle(path)}
      </Text>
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
    <Box flexDirection="row" flexWrap="nowrap" gap={3}>
      {file.previous === undefined ? noPrevious(kit) : moveButton($, kit, "previous", file.previous)}
      {file.next === undefined ? null : moveButton($, kit, "next", file.next)}
    </Box>
  );
}

/** On the first page it keeps the place of the button, so `Next ›` never moves. */
function noPrevious(kit: Kit): RenderElement {
  const { Text } = kit.els;
  return (
    <Text>
      <Text color="suggestion">p</Text>
      {": "}
      <Text dimColor>‹ Previous</Text>
    </Text>
  );
}

function moveButton($: EngineInterface, kit: Kit, name: "previous" | "next", at: number): RenderElement {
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

function drawContent(kit: Kit, path: string, content: Content, page: Page): RenderElement {
  const { Code, Markdown } = kit.els;
  switch (content.kind) {
    case "problem":
      return Note(kit, content.text);
    case "markdown":
      return <Markdown text={content.text} />;
    case "text":
      return <Code source={content.text} path={path} startLine={content.firstLine} wrap="truncate-end" />;
    case "picture":
      return drawPicture(kit, path, content, page);
  }
}

function drawPicture(
  kit: Kit,
  path: string,
  picture: Extract<Content, { kind: "picture" }>,
  { rows, columns, cell }: Page,
): RenderElement {
  const { els } = kit;
  if (!("Image" in els)) {
    return Note(kit, "Pictures show only in a terminal that can draw them.");
  }
  const { Image } = els;
  const natural = { columns: picture.width / cell.width, rows: picture.height / cell.height };
  const zoom = Math.min(
    MAX_ZOOM,
    Math.min(MAX_CELLS, columns) / natural.columns,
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

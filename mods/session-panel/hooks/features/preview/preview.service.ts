import type { EngineInterface } from "claude-code";

import { windowFocus } from "../../common/session";
import { chosenTab, openPane, redrawPane, showTab } from "../../pane/pane.service";
import { readUses } from "../capture/capture.service";
import { placeOf } from "./file-links";
import { isLinked } from "./linked-files";
import { readFile } from "./open-file";
import type { OpenedFile } from "./opened-file";
import { changePreview, NO_FILE, readPreview } from "./preview.repository";

const TAB = "preview";

/** Lines shown above the one that a link names. */
const LINES_BEFORE = 4;

/** The one file held in memory: its content is never written to the session's state. */
let opened: OpenedFile | null = null;

export async function hasPreview($: EngineInterface): Promise<boolean> {
  return (await readPreview($)).path !== "";
}

/** Shows a file in the Preview tab, in place of the one that was there. */
export async function showPreview($: EngineInterface, path: string, line = 1): Promise<void> {
  if (path === "") {
    return;
  }
  opened = null;
  const from = await chosenTab($);
  await changePreview($, ({ back }) => ({
    path,
    at: Math.max(1, line - LINES_BEFORE),
    back: from === TAB ? back : from,
  }));
  await showTab($, TAB);
  await openPane($);
}

export async function showLinkedFile($: EngineInterface, link: string): Promise<void> {
  const { path, line } = placeOf(link);
  await showPreview($, path, line);
}

/** Every session of this computer hears a Ctrl+click. It counts in the one whose window has the focus. */
export async function showCtrlClicked($: EngineInterface, link: string): Promise<void> {
  const focus = await windowFocus($);
  if (focus === "focused" || (focus === "unknown" && (await isFromHere($, placeOf(link).path)))) {
    await showLinkedFile($, link);
  }
}

async function isFromHere($: EngineInterface, path: string): Promise<boolean> {
  return isLinked(path) || (await readUses($)).some((use) => use.target === path);
}

/** Closes the file and goes back to the tab that was open before it. */
export async function closePreview($: EngineInterface): Promise<void> {
  const { back } = await readPreview($);
  const isShown = (await chosenTab($)) === TAB;
  await forgetPreview($);
  if (isShown) {
    await showTab($, back);
  }
}

async function forgetPreview($: EngineInterface): Promise<void> {
  opened = null;
  await changePreview($, () => NO_FILE);
}

/** Moves in a long file: to a page of a PDF, or to a line of a text. */
export async function moveTo($: EngineInterface, at: number): Promise<void> {
  await changePreview($, () => ({ at }));
}

/** The file as it was read, or null while it is being read. The pane is drawn again when it is there. */
export function openedFile($: EngineInterface, path: string, at: number, canDrawPictures: boolean): OpenedFile | null {
  if (opened?.path === path && opened.at === at) {
    return opened.isReading ? null : opened;
  }
  const reading: OpenedFile = { path, at, isReading: true, content: { kind: "problem", text: "" } };
  opened = reading;
  void readFile($, path, at, canDrawPictures).then(async (file) => {
    if (opened === reading) {
      opened = file;
      await redrawPane($);
    }
  });
  return null;
}

import type { EngineInterface } from "claude-code";

import type { OpenedFile } from "./opened-file";
import { readPdf } from "./read-pdf";
import { readPicture } from "./read-picture";
import { readText } from "./read-text";

const PICTURE = /\.(?:png|jpe?g|gif|webp|bmp|svg)$/i;

const PDF = /\.pdf$/i;

/** Reads what the Preview tab shows of a file. It always resolves: a failure is a content too. */
export async function readFile(
  $: EngineInterface,
  path: string,
  at: number,
  canDrawPictures: boolean,
): Promise<OpenedFile> {
  try {
    const stat = await $.fs.stat(path).catch(() => null);
    if (stat === null) {
      return problem(path, at, "This file is not there.");
    }
    if (stat.kind !== "file") {
      return problem(path, at, "This is a folder, not a file.");
    }
    return { path, at, ...(await readByKind($, path, at, stat.size, canDrawPictures)) };
  } catch {
    return problem(path, at, "This file could not be opened.");
  }
}

async function readByKind(
  $: EngineInterface,
  path: string,
  at: number,
  size: number,
  canDrawPictures: boolean,
): Promise<Omit<OpenedFile, "path" | "at">> {
  if (PDF.test(path)) {
    return readPdf($, path, at, canDrawPictures);
  }
  const picture = PICTURE.test(path) && canDrawPictures ? await readPicture($, path, size) : null;
  return picture ?? readText($, path, at, size);
}

function problem(path: string, at: number, text: string): OpenedFile {
  return { path, at, content: { kind: "problem", text } };
}

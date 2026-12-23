import type { EngineInterface } from "claude-code";

import type { OpenedFile, Page } from "./opened-file";
import { readPdf } from "./read-pdf";
import { readPicture } from "./read-picture";
import { readText } from "./read-text";

const PICTURE = /\.(?:png|jpe?g|gif|webp|bmp|svg)$/i;

const PDF = /\.pdf$/i;

/** Reads what one page shows of a file. It always resolves: a failure is a content too. */
export async function readFile(
  $: EngineInterface,
  path: string,
  at: number,
  page: Page,
  canDrawPictures: boolean,
): Promise<OpenedFile> {
  try {
    const stat = await $.fs.stat(path).catch(() => null);
    if (stat === null) {
      return problem("This file is not there.");
    }
    if (stat.kind !== "file") {
      return problem("This is a folder, not a file.");
    }
    if (PDF.test(path)) {
      return await readPdf($, path, at, page, canDrawPictures);
    }
    const picture = PICTURE.test(path) && canDrawPictures ? await readPicture($, path, stat.size) : null;
    return picture ?? (await readText($, path, at, stat.size, page));
  } catch {
    return problem("This file could not be opened.");
  }
}

function problem(text: string): OpenedFile {
  return { content: { kind: "problem", text } };
}

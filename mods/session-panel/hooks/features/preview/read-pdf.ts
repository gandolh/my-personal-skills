import type { EngineInterface } from "claude-code";

import type { OpenedFile } from "./opened-file";
import { withTemporaryPng } from "./read-picture";

const RENDER_MS = 20_000;

/** The longer side of a page in pixels: sharp at a panel's width, and far below what an Image takes. */
const PAGE_SIDES = [1600, 1000] as const;

const NEEDS_POPPLER = "To see a PDF here, install poppler-utils (pdftoppm, pdfinfo and pdftotext).";

type Page = Pick<OpenedFile, "content" | "part" | "previous" | "next">;

/** One page as a picture, or as its text where the terminal draws no pictures. */
export async function readPdf($: EngineInterface, path: string, at: number, canDrawPictures: boolean): Promise<Page> {
  const pages = await countPages($, path);
  if (pages === 0) {
    return { content: { kind: "problem", text: NEEDS_POPPLER } };
  }
  const page = Math.min(at, pages);
  const content = canDrawPictures ? await drawPage($, path, page) : await readPage($, path, page);
  return {
    content: content ?? { kind: "problem", text: "This page could not be drawn." },
    part: `Page ${page} of ${pages}`,
    previous: page > 1 ? page - 1 : undefined,
    next: page < pages ? page + 1 : undefined,
  };
}

async function countPages($: EngineInterface, path: string): Promise<number> {
  const info = await $.process.run(["pdfinfo", path]).catch(() => null);
  return Number(/^Pages:\s+(\d+)/m.exec(info?.stdout ?? "")?.[1] ?? 0);
}

function drawPage($: EngineInterface, path: string, page: number): Promise<OpenedFile["content"] | null> {
  return withTemporaryPng($, PAGE_SIDES, "width", async (png, side) => {
    const only = String(page);
    const made = await $.process.run(
      ["pdftoppm", "-png", "-singlefile", "-f", only, "-l", only, "-scale-to", String(side), path, png.slice(0, -4)],
      { timeoutMs: RENDER_MS },
    );
    return made.exitCode === 0;
  });
}

async function readPage($: EngineInterface, path: string, page: number): Promise<OpenedFile["content"] | null> {
  const only = String(page);
  const { exitCode, stdout } = await $.process.run(["pdftotext", "-layout", "-f", only, "-l", only, path, "-"]);
  return exitCode === 0 ? { kind: "text", text: stdout.replaceAll("\f", ""), firstLine: 1 } : null;
}

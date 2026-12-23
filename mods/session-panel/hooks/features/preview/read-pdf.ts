import type { EngineInterface } from "claude-code";

import { joinMeta } from "../../common/format";
import type { Content, OpenedFile, Page } from "./opened-file";
import { withTemporaryPng } from "./read-picture";

const RENDER_MS = 20_000;

/** The longer side of a page in pixels: sharp at a panel's width, and far below what an Image takes. */
const PAGE_SIDES = [1600, 1000] as const;

/** Of the height of a page. A little more than one half, so a line of text in the middle is whole on one of them. */
const HALF = 0.52;

const NEEDS_POPPLER = "To see a PDF here, install poppler-utils (pdftoppm, pdfinfo and pdftotext).";

/** A page of a PDF: its number, and its sides in points as it is seen. */
type Sheet = { number: number; width: number; height: number };

type Half = "" | "upper half" | "lower half";

const A4 = { width: 595, height: 842 };

/**
 * One page as a picture, or as its text where the surface draws no pictures. `at` is the number of the page, and half a
 * page more for its lower half. A page that is shown whole takes both for the same.
 */
export async function readPdf(
  $: EngineInterface,
  path: string,
  at: number,
  page: Page,
  canDrawPictures: boolean,
): Promise<OpenedFile> {
  const pages = await countPages($, path);
  if (pages === 0) {
    return { content: { kind: "problem", text: NEEDS_POPPLER } };
  }
  const sheet = await readSheet($, path, Math.min(Math.floor(at), pages));
  const { number } = sheet;
  const half = canDrawPictures && isTall(sheet, page) ? halfAt(at) : "";
  const content = canDrawPictures ? await drawSheet($, path, sheet, half) : await readPage($, path, number);
  return {
    content: content ?? { kind: "problem", text: "This page could not be drawn." },
    part: joinMeta(`page ${number} of ${pages}`, half),
    previous: half === "lower half" ? number : number > 1 ? number - 0.5 : undefined,
    next: half === "upper half" ? number + 0.5 : number < pages ? number + 1 : undefined,
  };
}

function halfAt(at: number): Half {
  return Number.isInteger(at) ? "upper half" : "lower half";
}

/** Whether a page as wide as the pane is higher than the room. */
function isTall({ width, height }: Sheet, { rows, columns, cell }: Page): boolean {
  return Math.round((columns * cell.width * height) / width / cell.height) > rows;
}

async function countPages($: EngineInterface, path: string): Promise<number> {
  const info = await $.process.run(["pdfinfo", path]).catch(() => null);
  return Number(/^Pages:\s+(\d+)/m.exec(info?.stdout ?? "")?.[1] ?? 0);
}

async function readSheet($: EngineInterface, path: string, number: number): Promise<Sheet> {
  const only = String(number);
  const { stdout } = await $.process.run(["pdfinfo", "-f", only, "-l", only, path]);
  const [, width = A4.width, height = A4.height] = (/^Page +\d+ size: +([\d.]+) x ([\d.]+)/m.exec(stdout) ?? []).map(
    Number,
  );
  const isTurned = /^Page +\d+ rot: +(?:90|270)$/m.test(stdout);
  return isTurned ? { number, width: height, height: width } : { number, width, height };
}

/** The sizes are those of the crop box, so `pdftoppm` has to draw that one too. */
function drawSheet($: EngineInterface, path: string, sheet: Sheet, half: Half): Promise<Content | null> {
  return withTemporaryPng($, PAGE_SIDES, async (png, side) => {
    const only = String(sheet.number);
    const size = ["-cropbox", "-scale-to", String(side), ...cutOf(sheet, half, side)];
    const made = await $.process.run(
      ["pdftoppm", "-png", "-singlefile", "-f", only, "-l", only, ...size, path, png.slice(0, -4)],
      { timeoutMs: RENDER_MS },
    );
    return made.exitCode === 0;
  });
}

function cutOf({ width, height }: Sheet, half: Half, side: number): string[] {
  if (half === "") {
    return [];
  }
  const whole = Math.ceil((side * height) / Math.max(width, height));
  const part = Math.ceil(whole * HALF);
  return ["-y", String(half === "upper half" ? 0 : whole - part), "-H", String(part)];
}

async function readPage($: EngineInterface, path: string, page: number): Promise<Content | null> {
  const only = String(page);
  const { exitCode, stdout } = await $.process.run(["pdftotext", "-layout", "-f", only, "-l", only, path, "-"]);
  return exitCode === 0 ? { kind: "text", text: stdout.replaceAll("\f", ""), firstLine: 1 } : null;
}

import type { EngineInterface } from "claude-code";

import type { Content, OpenedFile } from "./opened-file";

type Picture = Extract<Content, { kind: "picture" }>;

/** An Image takes 2 MiB at most, and a smaller one costs the terminal less. */
const MAX_BYTES = 1_500_000;

const MAX_SIDES = [1200, 700] as const;

const CONVERT_MS = 20_000;

const HEADER_BYTES = 24;

export async function readPicture(
  $: EngineInterface,
  path: string,
  size: number,
): Promise<Pick<OpenedFile, "content" | "part"> | null> {
  if (/\.png$/i.test(path) && size <= MAX_BYTES) {
    const picture = await readPng($, path, "room");
    if (picture !== null) {
      return { content: picture, part: sizeText(picture.width, picture.height) };
    }
  }
  return convertPicture($, path);
}

/** ImageMagick makes a PNG that fits, for the other formats and for large files. */
async function convertPicture($: EngineInterface, path: string): Promise<Pick<OpenedFile, "content" | "part"> | null> {
  let size = "";
  const content = await withTemporaryPng($, MAX_SIDES, "room", async (png, side) => {
    const fit = ["-thumbnail", `${side}x${side}>`, `png:${png}`];
    const { exitCode, stdout } = await $.process.run(
      ["convert", `${path}[0]`, "-auto-orient", "-format", "%w %h", "-write", "info:-", ...fit],
      { timeoutMs: CONVERT_MS },
    );
    const [width = 0, height = 0] = stdout.trim().split(" ").map(Number);
    size = sizeText(width, height);
    return exitCode === 0;
  });
  return content === null ? null : { content, part: size };
}

/** Has a program write a PNG, smaller at each try until an Image takes it, and removes the file. */
export async function withTemporaryPng(
  $: EngineInterface,
  sides: readonly number[],
  fit: Picture["fit"],
  write: (png: string, side: number) => Promise<boolean>,
): Promise<Picture | null> {
  const made = await $.process.run(["mktemp", "--suffix=.png"]);
  const png = made.stdout.trim();
  if (made.exitCode !== 0 || !png.startsWith("/")) {
    return null;
  }
  try {
    for (const side of sides) {
      if (await write(png, side)) {
        const { size } = await $.fs.stat(png);
        if (size > 0 && size <= MAX_BYTES) {
          return await readPng($, png, fit);
        }
      }
    }
    return null;
  } finally {
    await $.fs.remove(png).catch(() => undefined);
  }
}

async function readPng($: EngineInterface, file: string, fit: Picture["fit"]): Promise<Picture | null> {
  const { base64 } = await $.fs.read(file, { as: "bytes" });
  const head = headerOf(base64);
  const isPng = String.fromCharCode(...head.slice(1, 4)) === "PNG";
  const [width, height] = [wordAt(head, 16), wordAt(head, 20)];
  return isPng && width > 0 && height > 0 ? { kind: "picture", png: base64, width, height, fit } : null;
}

function headerOf(base64: string): number[] {
  const text = base64.slice(0, (HEADER_BYTES / 3) * 4);
  return Array.from(atob(text), (letter) => letter.charCodeAt(0));
}

function wordAt(bytes: readonly number[], at: number): number {
  return bytes.slice(at, at + 4).reduce((sum, byte) => sum * 256 + byte, 0);
}

function sizeText(width: number, height: number): string {
  return width > 0 && height > 0 ? `${width} × ${height}` : "";
}

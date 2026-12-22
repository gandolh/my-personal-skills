import type { EngineInterface } from "claude-code";

const PICTURE_NAME = /^(\d+)\.(?:png|jpe?g|gif|webp|bmp)$/i;

const PASTED_PATH = /^\/tmp\/claude-\d+\/.*\/images\/(\d+)\.\w+$/;

/** What the pane calls a file: a pasted picture has only a number for a name. */
export function fileTitle(path: string): string {
  const number = PASTED_PATH.exec(path)?.[1];
  return number === undefined ? path.slice(path.lastIndexOf("/") + 1) : `Image ${number}`;
}

/** Where Claude Code keeps the pictures pasted into this conversation, by their number. */
export async function pastedImages($: EngineInterface): Promise<ReadonlyMap<number, string>> {
  const { transcriptPath } = await $.session.info();
  const project = transcriptPath.split("/").at(-2) ?? "";
  const id = await $.session.id();
  if (project === "" || id === "") {
    return new Map();
  }
  const roots = (await $.fs.list("/tmp").catch(() => []))
    .filter(({ name, kind }) => kind === "dir" && /^claude-\d+$/.test(name))
    .map(({ name }) => `/tmp/${name}/${project}/${id}/images`);
  const found = new Map<number, string>();
  for (const root of roots) {
    for (const { name } of await $.fs.list(root).catch(() => [])) {
      const number = PICTURE_NAME.exec(name)?.[1];
      if (number !== undefined) {
        found.set(Number(number), `${root}/${name}`);
      }
    }
  }
  return found;
}

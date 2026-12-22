import type { EngineInterface } from "claude-code";

import type { LinkedText } from "./file-links";
import { absolutePath, filesNamedIn, linkFiles } from "./file-links";

/** Files looked up for one reply; the names after them stay plain text. */
const MAX_LOOKUPS = 80;

const MAX_KNOWN = 500;

const known = new Set<string>();

/** Whether a reply of this session names the file. */
export function isLinked(path: string): boolean {
  return known.has(path);
}

/** The reply with a link on every file it names that is on this computer. */
export async function linkedReply($: EngineInterface, markdown: string): Promise<LinkedText> {
  const named = filesNamedIn(markdown).slice(0, MAX_LOOKUPS);
  if (named.length === 0) {
    return { text: markdown, links: [] };
  }
  const home = (await $.env.get("HOME").catch(() => undefined)) ?? "";
  const cwd = await $.session.cwd().catch(() => "");
  const found = await Promise.all(
    named.map(async (target) => {
      const path = absolutePath(target, home, cwd);
      return [target, path, path !== "" && (await isFile($, path))] as const;
    }),
  );
  return linkFiles(markdown, new Map(found.flatMap(([target, path, isThere]) => (isThere ? [[target, path]] : []))));
}

async function isFile($: EngineInterface, path: string): Promise<boolean> {
  if (known.has(path)) {
    return true;
  }
  const stat = await $.fs.stat(path).catch(() => null);
  if (stat?.kind !== "file") {
    return false;
  }
  if (known.size >= MAX_KNOWN) {
    known.clear();
  }
  known.add(path);
  return true;
}

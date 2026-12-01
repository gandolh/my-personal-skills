import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

export function* foldersUp(start) {
  let dir = start;
  for (;;) {
    yield dir;
    if (existsSync(join(dir, ".git"))) return;
    const parent = dirname(dir);
    if (parent === dir) return;
    dir = parent;
  }
}

export function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

export async function readEvent() {
  let text = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) text += chunk;
  try {
    const event = JSON.parse(text);
    return event && typeof event === "object" ? event : null;
  } catch {
    return null;
  }
}

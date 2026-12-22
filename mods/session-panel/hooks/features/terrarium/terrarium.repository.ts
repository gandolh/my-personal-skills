import { atom, read, update } from "claude-code";
import type { EngineInterface } from "claude-code";

import type { SceneSize } from "../../../types";

const UNKNOWN: SceneSize = "";

/** The size a new session starts with. Every session of the computer shares it. */
const STORE_KEY = "sceneSize";

const sceneSize = atom({ plugin: "session-panel", key: "sceneSize" } as const, UNKNOWN);

export function readSize($: EngineInterface): Promise<SceneSize> {
  return read($, sceneSize);
}

export async function changeSize($: EngineInterface, change: (size: SceneSize) => SceneSize): Promise<void> {
  await update($, sceneSize, change);
}

export async function readLastSize($: EngineInterface): Promise<SceneSize> {
  return (await $.store.get(STORE_KEY)) === "folded" ? "folded" : "open";
}

export async function saveLastSize($: EngineInterface, size: SceneSize): Promise<void> {
  await $.store.set(STORE_KEY, size);
}

import type { EngineInterface } from "claude-code";

/** Versions before 1.10 could fold the scene, and kept that for every session of the computer. */
const OLD_SIZE_KEY = "sceneSize";

export async function forgetSceneSize($: EngineInterface): Promise<void> {
  await $.store.delete(OLD_SIZE_KEY);
}

import type { EngineInterface } from "claude-code";

import { changeSize, readLastSize, readSize, saveLastSize } from "./terrarium.repository";

/** A new session starts with the size the person chose last. After a reload the session keeps its own. */
export async function restoreScene($: EngineInterface): Promise<void> {
  const last = await readLastSize($);
  await changeSize($, (size) => size || last);
}

export async function isSceneFolded($: EngineInterface): Promise<boolean> {
  return (await readSize($)) === "folded";
}

/** Other open sessions keep the size they have. */
export async function toggleScene($: EngineInterface): Promise<void> {
  const size = (await isSceneFolded($)) ? "open" : "folded";
  await changeSize($, () => size);
  await saveLastSize($, size);
}

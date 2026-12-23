import type { EngineInterface } from "claude-code";

import { changeNetwork } from "./network.repository";

export async function offerNetworkCommand($: EngineInterface): Promise<void> {
  await $.command.register({ name: "http", description: "Show or hide the session pane on its network view" });
}

/** Closes a call's page, so the Network tab shows its list again. */
export async function closeCall($: EngineInterface): Promise<void> {
  await changeNetwork($, () => ({ endpoint: "" }));
}

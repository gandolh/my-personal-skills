import type { EngineInterface } from "claude-code";

import { changeNetwork } from "./network.repository";

export async function offerNetworkCommand($: EngineInterface): Promise<void> {
  await $.command.register({ name: "http", description: "Show or hide the session pane on its network view" });
}

export async function forgetNetwork($: EngineInterface): Promise<void> {
  await changeNetwork($, () => ({ endpoint: "" }));
}

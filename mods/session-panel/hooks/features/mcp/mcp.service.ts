import type { EngineInterface } from "claude-code";

import { mask } from "../../common/masking";

export type McpServer = {
  name: string;
  state: "connected" | "pending" | "failed" | "needs-auth" | "disabled";
};

const OWN_SERVER = "session-panel";

export async function loadServers($: EngineInterface): Promise<readonly McpServer[]> {
  const servers = await $.state.get({ plugin: "engine", key: "servers" }).catch(() => undefined);
  return (servers?.value ?? [])
    .filter(({ name }) => name !== OWN_SERVER)
    .map(({ name, state }) => ({ name: mask(name), state }));
}

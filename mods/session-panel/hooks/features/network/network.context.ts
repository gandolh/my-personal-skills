import type { EngineInterface } from "claude-code";

import type { CallRecord, NetworkState, StoredBody } from "../../../types";
import type { PaneView } from "../../pane/pane.service";
import type { AgentNames } from "../agents/agent-names";
import { loadAgentNames } from "../agents/agent-names";
import { readBodies, readCalls } from "../capture/capture.service";
import { readNetwork } from "./network.repository";

/** Everything the Network tab draws from. */
export type NetworkView = PaneView & {
  calls: readonly CallRecord[];
  /** The kept answers by endpoint; empty in the list of Activity, which needs none. */
  bodies: Readonly<Record<string, readonly StoredBody[]>>;
  names: AgentNames;
  shown: NetworkState;
};

export async function loadNetworkView($: EngineInterface, view: PaneView): Promise<NetworkView> {
  const shown = await readNetwork($);
  return {
    ...view,
    calls: await readCalls($),
    bodies: shown.view === "activity" && shown.endpoint === "" ? {} : await readBodies($),
    names: await loadAgentNames($),
    shown,
  };
}

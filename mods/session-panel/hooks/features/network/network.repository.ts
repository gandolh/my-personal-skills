import { atom, read, update } from "claude-code";
import type { EngineInterface } from "claude-code";

import type { NetworkState } from "../../../types";

const FIRST: NetworkState = { view: "activity", endpoint: "", isRaw: false };

const network = atom({ plugin: "session-panel", key: "network" } as const, FIRST, { shape: "network-2" });

export function readNetwork($: EngineInterface): Promise<NetworkState> {
  return read($, network);
}

export async function changeNetwork(
  $: EngineInterface,
  change: (state: NetworkState) => Partial<NetworkState>,
): Promise<void> {
  await update($, network, (state) => ({ ...state, ...change(state) }));
}

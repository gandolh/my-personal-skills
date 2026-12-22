import type { EngineInterface } from "claude-code";

import type { NetworkViewName } from "../../../types";
import { changeNetwork } from "./network.repository";

export const NETWORK_VIEWS: readonly { value: NetworkViewName; label: string; hotkey: string }[] = [
  { value: "activity", label: "Activity", hotkey: "a" },
  { value: "writes", label: "Writes", hotkey: "w" },
  { value: "diff", label: "Diff", hotkey: "d" },
];

export function selectNetworkView($: EngineInterface): (value: string) => Promise<void> {
  return async function onSelect(value: string) {
    const chosen = NETWORK_VIEWS.find((option) => option.value === value);
    if (chosen !== undefined) {
      await changeNetwork($, () => ({ view: chosen.value }));
    }
  };
}

/** Opens the diff on one endpoint; empty picks the newest pair. */
export function openDiff($: EngineInterface, endpoint: string): () => Promise<void> {
  return function onPress() {
    return changeNetwork($, () => ({ view: "diff", endpoint }));
  };
}

export function toggleRaw($: EngineInterface): () => Promise<void> {
  return function onPress() {
    return changeNetwork($, ({ isRaw }) => ({ isRaw: !isRaw }));
  };
}

export function selectPair($: EngineInterface): (endpoint: string) => Promise<void> {
  return function onSelect(endpoint: string) {
    return changeNetwork($, () => ({ endpoint }));
  };
}

/** Moves along the pairs, the newest first, and stops at both ends. */
export function stepPair(
  $: EngineInterface,
  pairs: readonly string[],
  endpoint: string,
  by: number,
): () => Promise<void> {
  return async function onPress() {
    const at = pairs.indexOf(endpoint);
    const next = pairs[at < 0 ? 0 : Math.min(Math.max(at + by, 0), pairs.length - 1)];
    if (next !== undefined) {
      await changeNetwork($, () => ({ endpoint: next }));
    }
  };
}

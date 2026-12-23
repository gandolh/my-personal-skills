import type { EngineInterface } from "claude-code";

import type { NetworkViewName } from "../../../types";
import { chooseTab } from "../../pane/pane.service";
import { changeNetwork } from "./network.repository";
import { closeCall } from "./network.service";

export const NETWORK_VIEWS: readonly { value: NetworkViewName; label: string; hotkey: string }[] = [
  { value: "activity", label: "Activity", hotkey: "a" },
  { value: "writes", label: "Writes", hotkey: "w" },
];

/** Shows Activity or Writes, on its first page. */
export function selectNetworkView($: EngineInterface): (value: string) => Promise<void> {
  return async function onSelect(value: string) {
    const chosen = NETWORK_VIEWS.find((option) => option.value === value);
    if (chosen !== undefined) {
      await changeNetwork($, () => ({ view: chosen.value }));
      await chooseTab($, "network");
    }
  };
}

/** Opens the page of the calls to one endpoint, on what changed. */
export function openCall($: EngineInterface, endpoint: string): () => Promise<void> {
  return function onPress() {
    return changeNetwork($, () => ({ endpoint, isRaw: false }));
  };
}

export function pressBack($: EngineInterface): () => Promise<void> {
  return function onPress() {
    return closeCall($);
  };
}

export function toggleRaw($: EngineInterface): () => Promise<void> {
  return function onPress() {
    return changeNetwork($, ({ isRaw }) => ({ isRaw: !isRaw }));
  };
}

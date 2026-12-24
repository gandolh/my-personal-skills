import type { EngineInterface } from "claude-code";

import type { NetworkViewName } from "../../../types";
import { FIRST_SECTION, pressedSection } from "../../common/open-section";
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
    return changeNetwork($, () => ({ endpoint, isRaw: false, section: FIRST_SECTION }));
  };
}

export function pressBack($: EngineInterface): () => Promise<void> {
  return function onPress() {
    return closeCall($);
  };
}

/** Shows the last answer whole, or what changed again: either one from its top. */
export function toggleRaw($: EngineInterface): () => Promise<void> {
  return function onPress() {
    return changeNetwork($, ({ isRaw }) => ({ isRaw: !isRaw, section: FIRST_SECTION }));
  };
}

/** Opens a section of a call's page, or folds it again. */
export function toggleSection($: EngineInterface, of: string): (key: string) => () => Promise<void> {
  return function toggle(key: string) {
    return () => changeNetwork($, ({ section = FIRST_SECTION }) => ({ section: pressedSection(section, of, key) }));
  };
}

/** Turns a section of a call's page. */
export function turnSection($: EngineInterface, of: string): (key: string) => (page: number) => Promise<void> {
  return function turn(key: string) {
    return (page: number) => changeNetwork($, () => ({ section: { of, key, page } }));
  };
}

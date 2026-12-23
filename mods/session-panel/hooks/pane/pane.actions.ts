import type { EngineInterface } from "claude-code";

import { changeFold, chooseTab, savePage } from "./pane.service";

export function selectTab($: EngineInterface): (tab: string) => Promise<void> {
  return function onSelect(tab: string) {
    return chooseTab($, tab);
  };
}

/** Turns the list of a tab to a page. */
export function turnPage($: EngineInterface, tab: string): (page: number) => Promise<void> {
  return function onTurn(page: number) {
    return savePage($, tab, page);
  };
}

export function toggleFold($: EngineInterface, key: string): () => Promise<void> {
  return function onToggle() {
    return changeFold($, key);
  };
}

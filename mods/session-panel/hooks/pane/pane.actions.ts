import type { EngineInterface } from "claude-code";

import { changeFold, showTab } from "./pane.service";

export function selectTab($: EngineInterface): (tab: string) => Promise<void> {
  return function onSelect(tab: string) {
    return showTab($, tab);
  };
}

export function toggleFold($: EngineInterface, key: string): () => Promise<void> {
  return function onToggle() {
    return changeFold($, key);
  };
}

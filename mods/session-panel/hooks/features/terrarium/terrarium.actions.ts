import type { EngineInterface } from "claude-code";

import { toggleScene } from "./terrarium.service";

export function pressFold($: EngineInterface): () => Promise<void> {
  return function onFold() {
    return toggleScene($);
  };
}

import type { EngineInterface } from "claude-code";

import { closePreview, moveTo } from "./preview.service";

export function pressClose($: EngineInterface): () => Promise<void> {
  return function onPress() {
    return closePreview($);
  };
}

export function pressMove($: EngineInterface, at: number): () => Promise<void> {
  return function onPress() {
    return moveTo($, at);
  };
}

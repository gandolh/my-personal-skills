import type { EngineInterface } from "claude-code";

import type { KeptNote } from "../../../types";
import { startReply, takeOff } from "./notes.service";

export function replyTo($: EngineInterface, item: KeptNote): () => Promise<void> {
  return async function onPress() {
    await startReply($, item).catch(() => undefined);
  };
}

export function takeNoteOff($: EngineInterface, item: KeptNote): () => Promise<void> {
  return function onPress() {
    return takeOff($, item);
  };
}

import type { EngineInterface } from "claude-code";

import type { OpenQuestion } from "../../../types";
import { startReply } from "./questions.service";

export function replyTo($: EngineInterface, item: OpenQuestion): () => Promise<void> {
  return async function onPress() {
    await startReply($, item).catch(() => undefined);
  };
}

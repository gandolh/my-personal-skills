import type { EngineInterface } from "claude-code";

import { showCtrlClicked } from "./preview.service";

/**
 * On Linux, Claude Code answers a Ctrl+click on a file's link by asking the desktop,
 * over D-Bus, to show the file in its file manager. That message is the only sign of
 * the click, so this listens for it. Where there is no D-Bus the plain click still works.
 */
const LISTEN = ["dbus-monitor", "--session", "type='method_call',interface='org.freedesktop.FileManager1'"];

const FILE_LINE = /^\s+string "(file:\/\/.+)"$/;

let isListening = false;

export function hearCtrlClicks($: EngineInterface): void {
  if (!isListening) {
    isListening = true;
    void listen($).catch(() => undefined);
  }
}

async function listen($: EngineInterface): Promise<void> {
  let unfinished = "";
  for await (const { stream, text } of $.process.spawn({ argv: LISTEN })) {
    if (stream !== "stdout") {
      continue;
    }
    const lines = (unfinished + text).split("\n");
    unfinished = lines.pop() ?? "";
    for (const link of lines.flatMap((line) => FILE_LINE.exec(line)?.[1] ?? [])) {
      await showCtrlClicked($, link).catch(() => undefined);
    }
  }
}

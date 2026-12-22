import type { PluginOptions } from "claude-code";

/** What a person can change in the config menu. The manifest's `userConfig` declares each one. */
export type Settings = {
  isTerrariumOn: boolean;
  hasReadableReplies: boolean;
  replyWidth: number;
  hasOneAgentList: boolean;
};

const DEFAULT_WIDTH = 90;
/** The matcher in the replies feature starts at the same width. */
const MIN_WIDTH = 60;

let current = settingsOf({});

/** Claude Code loads the mod again when a setting changes, so one call per load is enough. */
export function keepSettings(options: PluginOptions): void {
  current = settingsOf(options);
}

export function settings(): Settings {
  return current;
}

function settingsOf(options: PluginOptions): Settings {
  const width = Math.round(Number(options.reply_width ?? DEFAULT_WIDTH));
  return {
    isTerrariumOn: options.terrarium !== false,
    hasReadableReplies: options.readable_replies !== false,
    replyWidth: Number.isFinite(width) ? Math.max(MIN_WIDTH, width) : DEFAULT_WIDTH,
    hasOneAgentList: options.one_agent_list !== false,
  };
}

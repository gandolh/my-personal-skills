import type { On } from "claude-code";

import { settings } from "../../settings";
import { linkedReply } from "../preview/linked-files";
import { layoutOf } from "./replies.service";
import { drawReply } from "./reply.view";

/** A heading, code, a path, or a line longer than the least width: every other message stays off this mod. */
const WORTH_A_LOOK = /^#{1,6}\s|[`/~]|\.\w{1,10}\b|.{61}/m;

export function registerReplies(on: On): void {
  on(
    "ui.render",
    { component: "AssistantMessage", surface: "terminal", props: { text: WORTH_A_LOOK } },
    async ($, e, next) => {
      if (e.props.isSummary === true) {
        return next(e);
      }
      const { hasReadableReplies, replyWidth } = settings();
      const { text, links } = await linkedReply($, e.props.text);
      const parts = hasReadableReplies ? layoutOf(text, replyWidth, e.viewport?.columns ?? 0) : [];
      if (parts.length > 0) {
        return drawReply($, e, { parts, links, width: replyWidth });
      }
      if (links.length > 0) {
        return drawReply($, e, { parts: [{ kind: "text", text }], links, width: 0 });
      }
      return next(e);
    },
  );
}

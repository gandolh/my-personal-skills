import type { EngineInterface, RenderElement, RenderInput } from "claude-code";

import { showLinkedFile } from "../preview/preview.service";
import { longestLine } from "./replies.service";
import type { ReplyPart } from "./reply-parts";

export type Reply = {
  parts: readonly ReplyPart[];
  /** The links on the files it names, which open in the pane. */
  links: readonly string[];
  /** The longest line of text; 0 leaves it to the terminal. */
  width: number;
};

type Els = ReturnType<EngineInterface["ui"]["resolve"]>;

const BULLET_WIDTH = 2;

const CODE_PADDING = 2;

/** Smaller headings get no line above them. */
const LINED_LEVEL = 3;

export function drawReply($: EngineInterface, e: RenderInput<"AssistantMessage">, reply: Reply): RenderElement {
  const { Box, Text } = $.ui.resolve(e);
  return (
    <Box flexDirection="row" marginTop={1}>
      <Box width={BULLET_WIDTH} flexShrink={0}>
        <Text>{e.props.isFirstOfReply ? "●" : " "}</Text>
      </Box>
      <Box flexDirection="column" gap={1} flexGrow={1} flexShrink={1}>
        {reply.parts.map((part, index) => drawPart($, e, reply, part, index))}
      </Box>
    </Box>
  );
}

function drawPart(
  $: EngineInterface,
  e: RenderInput<"AssistantMessage">,
  reply: Reply,
  part: ReplyPart,
  index: number,
): RenderElement {
  const els = $.ui.resolve(e);
  switch (part.kind) {
    case "heading":
      return heading(els, reply.width, part.text, index > 0 && part.level <= LINED_LEVEL);
    case "code":
      return codeBlock(els, reply.width, part.text, part.language);
    case "table":
      return prose($, els, reply, part.text, index);
    case "text":
      return narrow(els, reply.width, prose($, els, reply, part.text, index));
  }
}

function heading(els: Els, width: number, text: string, hasLine: boolean): RenderElement {
  const { Box, Text } = els;
  return narrow(
    els,
    width,
    <Box flexDirection="column">
      {hasLine ? (
        <Text color="subtle" wrap="truncate-end">
          {"─".repeat(width)}
        </Text>
      ) : null}
      <Text bold color="claude">
        {text}
      </Text>
    </Box>,
  );
}

function codeBlock(els: Els, width: number, source: string, language: string): RenderElement {
  const { Box, Code, Text } = els;
  return narrow(
    els,
    Math.max(width, longestLine(source) + CODE_PADDING * 2),
    <Box flexDirection="column" backgroundColor="userMessageBackground" paddingX={CODE_PADDING} paddingY={1}>
      {language === "" ? null : <Text dimColor>{language}</Text>}
      <Code source={source} language={language === "" ? undefined : language} />
    </Box>,
  );
}

function prose($: EngineInterface, { Markdown }: Els, { links }: Reply, text: string, index: number): RenderElement {
  if (links.length === 0) {
    return <Markdown text={text} />;
  }
  return (
    <Markdown
      key={`reply:${index}`}
      text={text}
      pressableLinks={links}
      onLinkPress={({ href }) => showLinkedFile($, href)}
    />
  );
}

/** As wide as asked, or as the terminal when that is less. */
function narrow({ Box }: Els, width: number, content: RenderElement): RenderElement {
  if (width === 0) {
    return content;
  }
  return (
    <Box flexDirection="row">
      <Box flexDirection="column" width={width} flexShrink={1}>
        {content}
      </Box>
    </Box>
  );
}

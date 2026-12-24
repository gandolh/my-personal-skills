import type { EngineInterface, RenderElement, RenderInput } from "claude-code";

import { countOf } from "../../common/format";
import { sentNote, sentenceOf } from "./note-words";

export function drawNotesCall($: EngineInterface, e: RenderInput<"ToolUse">, lines: readonly string[]): RenderElement {
  const { Box, Text } = $.ui.resolve(e);
  return (
    <Box flexDirection="column" marginTop="md" paddingLeft="md">
      {lines.map((line) => (
        <Text dimColor>{line}</Text>
      ))}
    </Box>
  );
}

export function drawNothing($: EngineInterface, e: RenderInput<"ToolResult">): RenderElement {
  const { Box } = $.ui.resolve(e);
  return <Box />;
}

/** What the chat says of a call, from its input as Claude sent it; no line when no note in it can be written. */
export function callLines(input: unknown): string[] {
  const { add, done }: Readonly<Record<string, unknown>> = { ...Object(input) };
  if (Array.isArray(add) && add.length > 0) {
    return add
      .map(sentNote)
      .filter((note) => note !== null)
      .map((note) => `Noted: ${sentenceOf(note)}`);
  }
  if (Array.isArray(done) && done.length > 0) {
    return [`Took ${countOf(done.length, "note", "notes")} off`];
  }
  return ["Read the notes"];
}

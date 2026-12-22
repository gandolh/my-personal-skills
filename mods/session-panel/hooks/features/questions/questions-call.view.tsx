import type { EngineInterface, RenderElement, RenderInput } from "claude-code";

export function drawQuestionsCall($: EngineInterface, e: RenderInput<"ToolUse">): RenderElement {
  const { Box, Text } = $.ui.resolve(e);
  return (
    <Box marginTop="md" paddingLeft="md">
      <Text dimColor>{callText(e.props.input)}</Text>
    </Box>
  );
}

export function drawNothing($: EngineInterface, e: RenderInput<"ToolResult">): RenderElement {
  const { Box } = $.ui.resolve(e);
  return <Box />;
}

function callText(input: unknown): string {
  const count = sentCount(input);
  if (count === undefined) {
    return "Read the open questions";
  }
  if (count === 0) {
    return "No open questions";
  }
  return `Open questions: ${count}`;
}

function sentCount(input: unknown): number | undefined {
  if (typeof input !== "object" || input === null || !("questions" in input)) {
    return undefined;
  }
  return Array.isArray(input.questions) ? input.questions.length : undefined;
}

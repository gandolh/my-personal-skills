import type { EngineInterface, RenderElement } from "claude-code";

import type { UseRecord } from "../../../types";
import { countOf, cutEnd } from "../../common/format";
import type { Kit, Tone } from "../../ui/components";
import { BAR_WIDTH, oneRowCut, shareTone } from "../../ui/components";
import { isFailed } from "../capture/use-marks";
import { agentLimit, sharePercent } from "../fill/fill-share";
import type { GroupRow } from "./agent-groups";
import { groupLook, groupOf } from "./agent-groups";
import { ago } from "./agent-texts";
import { agentName } from "./agent-names";
import type { AgentNode } from "./agent-tree";
import { isActive, isFresh, nodeDuration } from "./agent-tree";
import type { AgentsView } from "./agents.context";
import { usesOf } from "./agents.context";
import { openAgent } from "./agents.actions";

export type Card = {
  key: string;
  title: string;
  time: string;
  meta: string;
  /** How full its context is, at the end of the meta line. */
  share?: number | null;
  line: string;
  lineTone: Tone;
  mark: string;
  tone: Tone;
  isBright: boolean;
  /** An ended agent. In the terminal its row leaves out who it is, and its name is not bold. */
  isEnded: boolean;
  depth: number;
  onOpen: () => Promise<void>;
};

const MARK_WIDTH = 2;

const TIME_GAP = 2;

const INDENT = 2;

const MIN_TITLE_WIDTH = 8;

function cardBox(context: AgentsView, card: Card): RenderElement {
  const { Box, Button, Text } = context.kit.els;
  const cut = oneRowCut(context.kit, "truncate-end");
  return (
    <Box flexDirection="column" borderStyle="round" paddingX={1} marginLeft={card.depth * INDENT}>
      <Box flexDirection="row" flexWrap="nowrap" gap="sm" alignItems="center">
        <Box flexShrink={0}>
          <Text color={card.tone}>{card.mark}</Text>
        </Box>
        <Box flexGrow={1} flexShrink={1}>
          <Text bold={card.isBright} dimColor={!card.isBright} wrap={cut}>
            {card.title}
          </Text>
        </Box>
        {cardTime(context.kit, card.time)}
        <Button key={card.key} dimColor onPress={card.onOpen}>
          ›
        </Button>
      </Box>
      {cardMeta(context.kit, card)}
      {cardLine(context.kit, card.line, !card.isBright, card.lineTone)}
    </Box>
  );
}

function cardTime(kit: Kit, time: string): RenderElement | null {
  if (time === "") {
    return null;
  }
  const { Box, Text } = kit.els;
  return (
    <Box flexShrink={0}>
      <Text size="caption" dimColor tabular>
        {time}
      </Text>
    </Box>
  );
}

function cardLine(kit: Kit, text: string, isDim: boolean, tone?: Tone): RenderElement | null {
  if (text === "") {
    return null;
  }
  const { Text } = kit.els;
  return (
    <Text size="caption" dimColor={isDim} color={tone} wrap={oneRowCut(kit, "truncate-end")}>
      {text}
    </Text>
  );
}

function cardMeta(kit: Kit, { meta, share }: Card): RenderElement | null {
  if (share === undefined || share === null) {
    return cardLine(kit, meta, true);
  }
  const { Text } = kit.els;
  return (
    <Text size="caption" wrap={oneRowCut(kit, "truncate-end")}>
      {shareParts(kit, meta, share)}
    </Text>
  );
}

function rowMetaLine(kit: Kit, { meta, share }: Card): RenderElement | null {
  if (share === undefined || share === null) {
    return underLine(kit, meta, true);
  }
  const { Text } = kit.els;
  return <Text wrap="truncate-end">{shareParts(kit, `  ${meta}`, share)}</Text>;
}

/** Two texts beside each other: a dim part inside a dim one gets too faint to read. */
function shareParts(kit: Kit, meta: string, percent: number): RenderElement[] {
  const { Text } = kit.els;
  const tone = shareTone(kit, percent);
  return [
    <Text dimColor>{`${meta} · `}</Text>,
    <Text dimColor={tone === undefined} color={tone}>{`context ${percent}%`}</Text>,
  ];
}

function terminalRow(context: AgentsView, card: Card): RenderElement {
  const { kit } = context;
  const { Box, Button, Text } = kit.els;
  const indent = card.depth * INDENT;
  const width = kit.columns - BAR_WIDTH;
  const taken = indent + MARK_WIDTH + TIME_GAP + card.time.length;
  const room = Math.max(MIN_TITLE_WIDTH, width - taken);
  return (
    <Button key={card.key} plain onPress={card.onOpen}>
      <Box flexDirection="column" paddingLeft={indent} width={width}>
        <Box flexDirection="row" flexWrap="nowrap" justifyContent="space-between">
          <Text>
            <Text color={card.tone}>{`${card.mark} `}</Text>
            <Text bold={card.isBright && !card.isEnded} dimColor={!card.isBright}>
              {cutEnd(card.title, room)}
            </Text>
          </Text>
          <Text dimColor>{card.time}</Text>
        </Box>
        {card.isEnded ? null : rowMetaLine(kit, card)}
        {underLine(kit, card.line, !card.isBright, card.lineTone)}
      </Box>
    </Button>
  );
}

function underLine(kit: Kit, text: string, isDim: boolean, tone?: Tone): RenderElement | null {
  if (text === "") {
    return null;
  }
  const { Text } = kit.els;
  return (
    <Text dimColor={isDim} color={tone} wrap="truncate-end">
      {`  ${text}`}
    </Text>
  );
}

/** The rows of an agent in the terminal: its name, who it is, and what it does or why it ended. */
export function cardRows({ isEnded, meta, line }: Card): number {
  const hasMeta = !isEnded && meta !== "";
  return 1 + Number(hasMeta) + Number(line !== "");
}

export function cardOf(context: AgentsView, card: Card): RenderElement {
  if (context.kit.isTerminal) {
    return terminalRow(context, card);
  }
  return cardBox(context, card);
}

export function rowCard($: EngineInterface, context: AgentsView, { node, depth, startedBy }: GroupRow): Card {
  const look = groupLook(context.kit, groupOf(node.state));
  const { now } = context;
  return {
    key: `agent:${node.id}`,
    title: node.title || agentName(context.names, node.id),
    time: isActive(node.state) ? nodeDuration(node, now) : agoOf(node, now),
    meta: rowMeta(context, node, startedBy),
    share: rowShare(context, node),
    line: rowLine(context, node),
    lineTone: undefined,
    mark: look.mark,
    tone: look.tone,
    isBright: isActive(node.state) || isFresh(node, now),
    isEnded: !isActive(node.state),
    depth,
    onOpen: openAgent($, node),
  };
}

function rowMeta(context: AgentsView, node: AgentNode, startedBy: string): string {
  const ran = nodeDuration(node, context.now);
  return joinParts([
    context.names.byId.get(node.id) ?? node.type,
    node.model,
    node.state === "waiting" ? "waits for its agents" : "",
    node.state === "stopped" ? "stopped" : "",
    isActive(node.state) || ran === "" ? "" : `ran ${ran}`,
    startedBy === "" ? "" : `by ${startedBy}`,
  ]);
}

function rowShare(context: AgentsView, node: AgentNode): number | null {
  const limit = agentLimit(node.window, context.limits);
  if (!isActive(node.state) || node.held === 0 || limit === null) {
    return null;
  }
  return sharePercent(node.held, limit);
}

function rowLine(context: AgentsView, node: AgentNode): string {
  if (isActive(node.state)) {
    return node.activity || runningCall(context, node.id);
  }
  if (node.state === "failed" || node.state === "stopped") {
    return firstLine(node.run?.report ?? "");
  }
  return "";
}

export function runningCall(context: AgentsView, agent: string): string {
  const uses = usesOf(context, agent);
  return uses.findLast((use) => use.outcome === "running")?.label ?? "";
}

function firstLine(text: string): string {
  return (
    text
      .split("\n")
      .find((line) => line.trim() !== "")
      ?.trim() ?? ""
  );
}

function agoOf(node: AgentNode, now: number): string {
  return node.endedAt === 0 ? "" : ago(now - node.endedAt);
}

export function callCounts(uses: readonly UseRecord[]): string {
  const failed = uses.filter(isFailed).length;
  if (failed === 0) {
    return countOf(uses.length, "call", "calls");
  }
  return `${failed} failed of ${countOf(uses.length, "call", "calls")}`;
}

export function joinParts(parts: readonly string[]): string {
  return parts.filter((part) => part !== "").join(" · ");
}

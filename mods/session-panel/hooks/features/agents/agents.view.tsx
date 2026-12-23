import type { EngineInterface, RenderElement } from "claude-code";

import { countOf } from "../../common/format";
import { toggleFold } from "../../pane/pane.actions";
import type { PaneView } from "../../pane/pane.service";
import { isFolded } from "../../pane/pane.service";
import type { Kit } from "../../ui/components";
import { Note, plainOn } from "../../ui/components";
import type { Card } from "./agent-cards";
import { callCounts, cardOf, rowCard, runningCall } from "./agent-cards";
import { agentDetail, mainDetail } from "./agent-detail.view";
import type { AgentGroup, GroupName } from "./agent-groups";
import { agentGroups, groupLook, rowCount } from "./agent-groups";
import type { AgentsView } from "./agents.context";
import { loadAgentsView, usesOf } from "./agents.context";
import { openMain, openQuestions } from "./agents.actions";

const MAX_ROWS = 60;

const SHORT_ROWS = 5;

const LIVE_GROUPS: ReadonlySet<GroupName> = new Set(["needs", "working"]);

export async function drawAgents($: EngineInterface, view: PaneView): Promise<RenderElement[]> {
  const context = await loadAgentsView($, view);
  const viewed = context.all.find((node) => node.id === context.viewedAgent);
  if (viewed === undefined && context.open.id === "main") {
    return mainDetail($, context);
  }
  const shown = viewed ?? context.all.find((node) => node.id === context.open.id);
  return shown === undefined ? agentList($, context) : agentDetail($, context, shown);
}

function agentList($: EngineInterface, context: AgentsView): RenderElement[] {
  const sections = agentGroups(context.roots, context.main.group).map((group) => groupSection($, context, group));
  if (context.all.length === 0) {
    sections.push(Note(context.kit, "No agents yet."));
  }
  return sections;
}

function groupSection($: EngineInterface, context: AgentsView, group: AgentGroup): RenderElement {
  const { kit } = context;
  const { Box, Text } = kit.els;
  const look = groupLook(kit, group.name);
  const foldKey = `agents:all:${group.name}`;
  const isWhole = LIVE_GROUPS.has(group.name) || isFolded(context, foldKey);
  const shown = group.rows.slice(0, isWhole ? MAX_ROWS : SHORT_ROWS);
  const cards = shown.map((row) => rowCard($, context, row));
  if (group.hasMain) {
    cards.unshift(mainCard($, context));
  }
  return (
    <Box flexDirection="column" gap={kit.isTerminal ? undefined : "xs"}>
      <Text>
        <Text bold color={look.tone}>
          {look.title}
        </Text>
        <Text dimColor>{` ${rowCount(group)}`}</Text>
      </Text>
      {cards.map((card) => cardOf(context, card))}
      {isWhole ? olderNote(kit, group.rows.length - shown.length) : null}
      {moreButton($, context, group, foldKey)}
    </Box>
  );
}

function olderNote(kit: Kit, count: number): RenderElement | null {
  if (count === 0) {
    return null;
  }
  const older = countOf(count, "older agent", "older agents");
  return Note(kit, `${older} not shown`);
}

function moreButton($: EngineInterface, context: AgentsView, group: AgentGroup, foldKey: string): RenderElement | null {
  const hidden = group.rows.length - SHORT_ROWS;
  if (LIVE_GROUPS.has(group.name) || hidden <= 0) {
    return null;
  }
  const { Button } = context.kit.els;
  const isOpen = isFolded(context, foldKey);
  return (
    <Button key={foldKey} dimColor plain={plainOn(context.kit)} onPress={toggleFold($, foldKey)}>
      {isOpen ? "  Show less" : `  ${hidden} more`}
    </Button>
  );
}

function mainCard($: EngineInterface, context: AgentsView): Card {
  const { main } = context;
  const look = groupLook(context.kit, main.group);
  const uses = usesOf(context, "main");
  return {
    key: "agent:main",
    title: "Main conversation",
    time: "",
    meta: uses.length === 0 ? "" : callCounts(uses),
    line: main.line || runningCall(context, "main"),
    lineTone: main.group === "needs" ? look.tone : undefined,
    mark: look.mark,
    tone: look.tone,
    isBright: main.group !== "idle",
    depth: 0,
    onOpen: main.tab === "questions" ? openQuestions($) : openMain($),
  };
}

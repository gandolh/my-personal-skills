import type { EngineInterface, RenderElement } from "claude-code";

import { countOf } from "../../common/format";
import { turnPage } from "../../pane/pane.actions";
import type { PaneView } from "../../pane/pane.service";
import type { Kit } from "../../ui/components";
import type { ListGroup } from "../../ui/pages";
import { NEWEST_FIRST, noteGroup, PagedList } from "../../ui/pages";
import type { Card } from "./agent-cards";
import { callCounts, cardOf, cardRows, rowCard, runningCall } from "./agent-cards";
import { agentDetail, mainDetail } from "./agent-detail.view";
import type { AgentGroup } from "./agent-groups";
import { agentGroups, groupLook, rowCount } from "./agent-groups";
import type { AgentsView } from "./agents.context";
import { loadAgentsView, usesOf } from "./agents.context";
import { openMain, openQuestions } from "./agents.actions";

/** Of each group. */
const MAX_ROWS = 60;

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
  const groups = agentGroups(context.roots, context.main.group);
  const hidden = groups.reduce((sum, { rows }) => sum + Math.max(0, rows.length - MAX_ROWS), 0);
  return PagedList(context.kit, {
    groups: [...groups.map((group) => groupOnPage($, context, group)), ...olderNote(context.kit, hidden)],
    room: context.room,
    page: context.page,
    words: NEWEST_FIRST,
    onTurn: turnPage($, context.tab),
  });
}

function groupOnPage($: EngineInterface, context: AgentsView, group: AgentGroup): ListGroup {
  const cards = group.rows.slice(0, MAX_ROWS).map((row) => rowCard($, context, row));
  if (group.hasMain) {
    cards.unshift(mainCard($, context));
  }
  return {
    headingRows: 1,
    blocks: cards.map((card) => ({ element: cardOf(context, card), rows: cardRows(card) })),
    draw: (shown) => groupSection(context.kit, group, shown),
  };
}

function groupSection(kit: Kit, group: AgentGroup, cards: readonly RenderElement[]): RenderElement {
  const { Box, Text } = kit.els;
  const look = groupLook(kit, group.name);
  return (
    <Box flexDirection="column" gap={kit.isTerminal ? undefined : "xs"}>
      <Text>
        <Text bold color={look.tone}>
          {look.title}
        </Text>
        <Text dimColor>{` ${rowCount(group)}`}</Text>
      </Text>
      {cards}
    </Box>
  );
}

function olderNote(kit: Kit, count: number): ListGroup[] {
  return count === 0 ? [] : [noteGroup(kit, `${countOf(count, "older agent", "older agents")} not shown`)];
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
    isEnded: false,
    depth: 0,
    onOpen: main.tab === "questions" ? openQuestions($) : openMain($),
  };
}

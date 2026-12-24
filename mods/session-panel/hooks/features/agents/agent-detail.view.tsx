import type { EngineInterface, RenderElement } from "claude-code";

import type { AgentRun, UseRecord } from "../../../types";
import { clock, countOf, cutToRows, grouped, shortFolder } from "../../common/format";
import { sectionOn } from "../../common/open-section";
import type { Kit } from "../../ui/components";
import { Aside, asideRows, Note, oneRowCut, plainOn, Rows, rowWidth, UseRow, wholeDetail } from "../../ui/components";
import type { Block } from "../../ui/pages";
import { NEWEST_FIRST } from "../../ui/pages";
import type { PageSection } from "../../ui/sections";
import { ONWARD, SectionedPage, textBlocks } from "../../ui/sections";
import { isSearch } from "../capture/tool-uses";
import { failedTone, isFailed, useMark } from "../capture/use-marks";
import type { SizedResult } from "../fill/fill-share";
import { agentLimit, contextParts, kiloText, resultsSince } from "../fill/fill-share";
import type { Fill } from "../fill/fill.service";
import type { Card } from "./agent-cards";
import { callCounts, cardOf, cardRows, joinParts, rowCard } from "./agent-cards";
import { groupLook, groupOf, starterOf } from "./agent-groups";
import { agentName } from "./agent-names";
import { ago, duration, tokensText } from "./agent-texts";
import type { AgentNode } from "./agent-tree";
import { isActive, nodeDuration, stateTone, stateWord } from "./agent-tree";
import type { AgentsView } from "./agents.context";
import { usesOf } from "./agents.context";
import { goBack, openAgent, toggleSection, toggleWholePrompt, toggleWholeReport, turnSection } from "./agents.actions";
import { PROMPT_LIMIT, REPORT_LIMIT } from "./agents.service";

type LongText = {
  /** The key of the button for the rest. */
  key: string;
  hotkey?: string;
  text: string;
  isMono: boolean;
  /** Shown whole, not only its first rows. */
  isWhole: boolean;
  onToggle: () => Promise<void>;
  /** The characters the pane kept of it, when that was not all of it. */
  keptOnly: number | null;
};

const RECENT_CALLS = 8;

const LARGEST_RESULTS = 5;

const TEXT_ROWS = 8;

const TITLE_ROWS = 2;

const FACT_ROWS = 2;

const DOT_WIDTH = 2;

type Head = Pick<Card, "title" | "mark" | "tone"> & { facts: readonly Block[]; buttons: readonly Block[] };

/** The main conversation: what fills its context, and its calls. Its agents are the list that Back leads to. */
export function mainDetail($: EngineInterface, context: AgentsView): RenderElement[] {
  const { kit, all } = context;
  const uses = usesOf(context, "main");
  const counts = joinParts([callCounts(uses), all.length === 0 ? "" : countOf(all.length, "agent", "agents")]);
  const head = { title: "Main conversation", mark: "", tone: undefined, facts: [factBlock(kit, counts)], buttons: [] };
  return page($, context, "main", head, [...fillSections(context), callsSection(context, uses)]);
}

/** What the person came for stands first: the report of an agent that ended, the calls of one at work. */
export function agentDetail($: EngineInterface, context: AgentsView, node: AgentNode): RenderElement[] {
  const look = groupLook(context.kit, groupOf(node.state));
  const uses = usesOf(context, node.id);
  const head = {
    title: node.title || agentName(context.names, node.id),
    mark: `${look.mark} `,
    tone: look.tone,
    facts: facts(context, node, uses),
    buttons: transcriptButton($, context, node),
  };
  const sections: PageSection[] = [];
  if (node.run !== null && node.run.report !== "" && !isActive(node.state)) {
    sections.push(reportSection($, context, node.run));
  }
  sections.push(callsSection(context, uses));
  if (node.children.length > 0) {
    sections.push(childrenSection($, context, node.children));
  }
  if (node.run !== null && node.run.prompt !== "") {
    sections.push(promptSection($, context, node.run));
  }
  return page($, context, node.id, head, sections);
}

function page(
  $: EngineInterface,
  context: AgentsView,
  id: string,
  head: Head,
  sections: readonly PageSection[],
): RenderElement[] {
  return SectionedPage(context.kit, {
    head: headBlocks($, context, head),
    sections,
    room: context.room,
    open: sectionOn(context.open.section, id),
    onToggle: toggleSection($, id),
    onTurn: turnSection($, id),
  });
}

function fillSections({ kit, now, fill, uses }: AgentsView): PageSection[] {
  if (fill === null) {
    return [];
  }
  const results = resultsSince(uses, fill.compactedAt);
  const sections = [partsSection(kit, fill, results)];
  if (results.length > 0) {
    sections.push({
      key: "fill:largest",
      title: "Largest results",
      meta: "",
      blocks: results.slice(0, LARGEST_RESULTS).map((result) => oneRow(resultRow(kit, now, result))),
      words: ONWARD,
    });
  }
  return sections;
}

function partsSection(kit: Kit, fill: Fill, results: readonly SizedResult[]): PageSection {
  const parts = contextParts(fill.tokens, fill.fixed, results);
  return {
    key: "fill:parts",
    title: "Context",
    meta: `${kiloText(fill.tokens)} of ${kiloText(fill.limit)}`,
    blocks: [
      oneRow(partRow(kit, "Before the first message", parts.fixed)),
      oneRow(partRow(kit, "Results", parts.results)),
      oneRow(partRow(kit, "The rest of the talk", parts.talk)),
    ],
    words: ONWARD,
  };
}

function oneRow(element: RenderElement): Block {
  return { element, rows: 1 };
}

function partRow(kit: Kit, label: string, tokens: number): RenderElement {
  const { Box, Text } = kit.els;
  return (
    <Box flexDirection="row" flexWrap="nowrap" gap="sm">
      <Box flexGrow={1} flexShrink={1}>
        <Text wrap={oneRowCut(kit, "truncate-end")}>{label}</Text>
      </Box>
      <Box flexShrink={0}>
        <Text size="caption" dimColor tabular>
          {kiloText(tokens)}
        </Text>
      </Box>
    </Box>
  );
}

/** The mark says how it ended: what kind of call it was stands under Calls. */
function resultRow(kit: Kit, now: number, { use, tokens }: SizedResult): RenderElement {
  const failed = isFailed(use) ? useMark(kit, use) : undefined;
  return UseRow(kit, {
    lead: "",
    mark: failed?.mark ?? "✓",
    markTone: failed?.tone,
    isStrong: false,
    label: use.label,
    truncate: "truncate-end",
    detail: null,
    meta: joinParts([kiloText(tokens), ago(now - use.endedAt)]),
  });
}

/** A dim line of facts, in up to two rows. */
function factBlock(kit: Kit, text: string): Block {
  const rows = cutToRows(text, kit.columns, FACT_ROWS).text;
  return { element: Note(kit, rows), rows: rows.split("\n").length };
}

function facts(context: AgentsView, node: AgentNode, uses: readonly UseRecord[]): Block[] {
  const { kit } = context;
  const { Text } = kit.els;
  const state = stateWord(node.state);
  const starter = starterOf(context.all, node);
  const who = joinParts([state, node.type, node.model, starter === "" ? "" : `by ${starter}`]);
  const rows = cutToRows(who, kit.columns, FACT_ROWS).text;
  const blocks: Block[] = [
    {
      element: (
        <Text wrap="wrap">
          <Text color={stateTone(node.state)}>{state}</Text>
          <Text dimColor>{rows.slice(state.length)}</Text>
        </Text>
      ),
      rows: rows.split("\n").length,
    },
    factBlock(kit, joinParts([nodeDuration(node, context.now), tokensFact(context, node), callCounts(uses)])),
  ];
  if (node.activity !== "") {
    blocks.push(factBlock(kit, node.activity));
  }
  return blocks;
}

/** While it works, what it holds of where it is compacted. */
function tokensFact({ limits }: AgentsView, node: AgentNode): string {
  const limit = agentLimit(node.window, limits);
  if (!isActive(node.state) || node.held === 0 || limit === null) {
    return tokensText(node.tokens);
  }
  return `${kiloText(node.held)} of ${kiloText(limit)} tokens`;
}

/** In the terminal its parts stand right under each other, and elsewhere in groups. */
function headBlocks($: EngineInterface, { kit, viewedAgent }: AgentsView, head: Head): Block[] {
  const { Box, Button, Text } = kit.els;
  const title = cutToRows(head.title, rowWidth(kit) - DOT_WIDTH, TITLE_ROWS).text;
  const back = oneRow(
    <Button key="agents:back" dimColor plain={plainOn(kit)} hotkey="b" onPress={goBack($, viewedAgent)}>
      ‹ Back
    </Button>,
  );
  const name = {
    element: (
      <Text bold wrap="wrap">
        <Text color={head.tone}>{head.mark}</Text>
        {title}
      </Text>
    ),
    rows: title.split("\n").length,
  };
  if (kit.isTerminal) {
    return [back, name, ...head.facts, ...head.buttons];
  }
  const top = (
    <Box flexDirection="column" gap="xs">
      {back.element}
      {name.element}
    </Box>
  );
  const under = Rows(
    kit,
    head.facts.map(({ element }) => element),
  );
  return [oneRow(top), oneRow(under), ...head.buttons];
}

function transcriptButton($: EngineInterface, { kit, viewedAgent }: AgentsView, node: AgentNode): Block[] {
  if (!node.isListed || viewedAgent === node.id) {
    return [];
  }
  const { Button } = kit.els;
  return [
    oneRow(
      <Button key="agent:transcript" dimColor plain={plainOn(kit)} hotkey="t" onPress={openAgent($, node)}>
        Transcript
      </Button>,
    ),
  ];
}

function callsSection(context: AgentsView, uses: readonly UseRecord[]): PageSection {
  const { kit } = context;
  const newest = [...uses].reverse().slice(0, RECENT_CALLS);
  return {
    key: "agent:recent",
    title: "Calls",
    meta: shownText(newest.length, uses.length),
    blocks: newest.length === 0 ? [oneRow(Note(kit, "No calls yet."))] : newest.map((use) => callBlock(kit, use)),
    words: NEWEST_FIRST,
  };
}

/** A call, and under one that failed its error. */
function callBlock(kit: Kit, use: UseRecord): Block {
  const mark = useMark(kit, use);
  const row = UseRow(kit, {
    lead: clock(use.startedAt),
    mark: mark.mark,
    markTone: mark.tone,
    isStrong: mark.isStrong,
    label: use.label,
    labelTone: failedTone(use),
    truncate: "truncate-end",
    detail: wholeDetail(fileFolder(use)),
    meta: useTime(use),
  });
  if (!isFailed(use) || use.summary === "") {
    return oneRow(row);
  }
  const error = { text: use.summary, isDim: false };
  return { element: Rows(kit, [row, Aside(kit, error)]), rows: 1 + asideRows(kit, error) };
}

function fileFolder(use: UseRecord): string {
  if (use.kind !== "file" || isSearch(use)) {
    return "";
  }
  return shortFolder(use.folder);
}

function childrenSection($: EngineInterface, context: AgentsView, nodes: readonly AgentNode[]): PageSection {
  const cards = nodes.map((node) => rowCard($, context, { node, depth: 0, startedBy: "" }));
  return {
    key: "agent:children",
    title: "Agents",
    meta: countOf(nodes.length, "agent", "agents"),
    blocks: cards.map((card) => ({ element: cardOf(context, card), rows: cardRows(card) })),
    words: NEWEST_FIRST,
  };
}

function promptSection($: EngineInterface, { kit, open }: AgentsView, run: AgentRun): PageSection {
  const blocks = longText(kit, {
    key: "agent:prompt",
    text: run.prompt,
    isMono: true,
    isWhole: open.isPromptWhole,
    onToggle: toggleWholePrompt($),
    keptOnly: run.isPromptCut ? PROMPT_LIMIT : null,
  });
  return { key: "prompt:open", title: "Prompt", meta: "", blocks, words: ONWARD, startsFolded: true };
}

function reportSection($: EngineInterface, { kit, open }: AgentsView, run: AgentRun): PageSection {
  const blocks = longText(kit, {
    key: "agent:report",
    hotkey: "r",
    text: run.report,
    isMono: false,
    isWhole: open.isReportWhole,
    onToggle: toggleWholeReport($),
    // Absent on an older record.
    keptOnly: run.isReportCut === true ? REPORT_LIMIT : null,
  });
  return { key: "report:open", title: "Report", meta: "", blocks, words: ONWARD };
}

/**
 * All of a text in the terminal, where it turns by page. Elsewhere its first rows and a button for the rest. A note
 * says when the pane did not keep all of it.
 */
function longText(kit: Kit, shown: LongText): Block[] {
  const { Box, Button, Text } = kit.els;
  const note = shown.keptOnly === null ? [] : [oneRow(Note(kit, `Cut at ${grouped(shown.keptOnly)} characters.`))];
  if (kit.isTerminal) {
    return [...textBlocks(kit, shown.text, shown.isMono), ...note];
  }
  const preview = cutToRows(shown.text, rowWidth(kit), TEXT_ROWS);
  const blocks = [
    oneRow(
      <Box flexDirection="column" paddingLeft="md">
        <Text mono={shown.isMono} wrap="wrap">
          {shown.isWhole && preview.isCut ? shown.text : preview.text}
        </Text>
      </Box>,
    ),
  ];
  if (preview.isCut) {
    blocks.push(
      oneRow(
        <Button key={shown.key} dimColor hotkey={shown.hotkey} onPress={shown.onToggle}>
          {shown.isWhole ? "Show less" : "Show all"}
        </Button>,
      ),
    );
  }
  return [...blocks, ...note];
}

function shownText(shown: number, total: number): string {
  if (shown === total) {
    return String(total);
  }
  return `${shown} of ${total}`;
}

function useTime(use: UseRecord): string {
  if (use.outcome === "running") {
    return "runs";
  }
  return duration(use.endedAt - use.startedAt);
}

import type { EngineInterface, RenderElement } from "claude-code";

import type { AgentRun, UseRecord } from "../../../types";
import { clock, countOf, cutToRows, grouped, shortFolder } from "../../common/format";
import { toggleFold } from "../../pane/pane.actions";
import { isFolded } from "../../pane/pane.service";
import type { Kit } from "../../ui/components";
import { Aside, Note, oneRowCut, plainOn, Rows, rowWidth, Section, UseRow, wholeDetail } from "../../ui/components";
import { isSearch } from "../capture/tool-uses";
import { failedTone, isFailed, useMark } from "../capture/use-marks";
import type { SizedResult } from "../fill/fill-share";
import { agentLimit, contextParts, kiloText, resultsSince } from "../fill/fill-share";
import type { Fill } from "../fill/fill.service";
import type { Card } from "./agent-cards";
import { callCounts, cardOf, joinParts, rowCard } from "./agent-cards";
import { groupLook, groupOf, starterOf } from "./agent-groups";
import { agentName } from "./agent-names";
import { ago, duration, tokensText } from "./agent-texts";
import type { AgentNode } from "./agent-tree";
import { isActive, nodeDuration, stateTone, stateWord } from "./agent-tree";
import type { AgentsView } from "./agents.context";
import { usesOf } from "./agents.context";
import { goBack, openAgent, togglePrompt, toggleWholePrompt, toggleWholeReport } from "./agents.actions";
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

export function mainDetail($: EngineInterface, context: AgentsView): RenderElement[] {
  const { kit, roots, all } = context;
  const uses = usesOf(context, "main");
  const sections: RenderElement[] = [
    detailHead($, context, {
      title: "Main conversation",
      mark: "",
      tone: undefined,
    }),
    Note(kit, joinParts([callCounts(uses), all.length === 0 ? "" : countOf(all.length, "agent", "agents")])),
    ...fillSections($, context),
    recentCalls($, context, uses),
  ];
  if (roots.length > 0) {
    sections.push(childCards($, context, "Agents", roots));
  }
  return sections;
}

/** What the person came for stands first: the report of an agent that ended, the calls of one at work. */
export function agentDetail($: EngineInterface, context: AgentsView, node: AgentNode): RenderElement[] {
  const { kit } = context;
  const look = groupLook(kit, groupOf(node.state));
  const uses = usesOf(context, node.id);
  const head = detailHead($, context, {
    title: node.title || agentName(context.names, node.id),
    mark: `${look.mark} `,
    tone: look.tone,
  });
  const known = Rows(kit, facts(context, node, uses));
  const sections: RenderElement[] = [
    // In the terminal the facts stand right under the title.
    ...(kit.isTerminal ? [Rows(kit, [head, known])] : [head, known]),
    ...transcriptButton($, context, node),
  ];
  if (node.run !== null && node.run.report !== "" && !isActive(node.state)) {
    sections.push(reportSection($, context, node.run));
  }
  sections.push(recentCalls($, context, uses));
  if (node.children.length > 0) {
    sections.push(childCards($, context, "Agents", node.children));
  }
  if (node.run !== null && node.run.prompt !== "") {
    sections.push(promptSection($, context, node.run));
  }
  return sections;
}

function fillSections($: EngineInterface, context: AgentsView): RenderElement[] {
  const { fill } = context;
  if (fill === null) {
    return [];
  }
  const results = resultsSince(context.uses, fill.compactedAt);
  const sections = [partsSection($, context, fill, results)];
  if (results.length > 0) {
    sections.push(largestSection($, context, results));
  }
  return sections;
}

function partsSection(
  $: EngineInterface,
  context: AgentsView,
  fill: Fill,
  results: readonly SizedResult[],
): RenderElement {
  const { kit } = context;
  const parts = contextParts(fill.tokens, fill.fixed, results);
  return Section(kit, {
    foldKey: "fill:parts",
    title: "Context",
    meta: `${kiloText(fill.tokens)} of ${kiloText(fill.limit)}`,
    isFolded: isFolded(context, "fill:parts"),
    onToggle: toggleFold($, "fill:parts"),
    rows: [
      partRow(kit, "Before the first message", parts.fixed),
      partRow(kit, "Results", parts.results),
      partRow(kit, "The rest of the talk", parts.talk),
    ],
  });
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

function largestSection($: EngineInterface, context: AgentsView, results: readonly SizedResult[]): RenderElement {
  return Section(context.kit, {
    foldKey: "fill:largest",
    title: "Largest results",
    meta: "",
    isFolded: isFolded(context, "fill:largest"),
    onToggle: toggleFold($, "fill:largest"),
    rows: results.slice(0, LARGEST_RESULTS).map((result) => resultRow(context, result)),
  });
}

/** The mark says how it ended: what kind of call it was stands under Calls. */
function resultRow({ kit, now }: AgentsView, { use, tokens }: SizedResult): RenderElement {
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

function facts(context: AgentsView, node: AgentNode, uses: readonly UseRecord[]): RenderElement[] {
  const { kit } = context;
  const { Text } = kit.els;
  const state = stateWord(node.state);
  const starter = starterOf(context.all, node);
  const who = joinParts([state, node.type, node.model, starter === "" ? "" : `by ${starter}`]);
  const rows = [
    <Text wrap="wrap">
      <Text color={stateTone(node.state)}>{state}</Text>
      <Text dimColor>{cutToRows(who, kit.columns, FACT_ROWS).text.slice(state.length)}</Text>
    </Text>,
    Note(kit, joinParts([nodeDuration(node, context.now), tokensFact(context, node), callCounts(uses)])),
  ];
  if (node.activity !== "") {
    rows.push(Note(kit, node.activity));
  }
  return rows;
}

/** While it works, what it holds of where it is compacted. */
function tokensFact({ limits }: AgentsView, node: AgentNode): string {
  const limit = agentLimit(node.window, limits);
  if (!isActive(node.state) || node.held === 0 || limit === null) {
    return tokensText(node.tokens);
  }
  return `${kiloText(node.held)} of ${kiloText(limit)} tokens`;
}

function detailHead(
  $: EngineInterface,
  context: AgentsView,
  head: Pick<Card, "title" | "mark" | "tone">,
): RenderElement {
  const { kit } = context;
  const { Box, Button, Text } = kit.els;
  return (
    <Box flexDirection="column" gap="xs">
      <Button key="agents:back" dimColor plain={plainOn(kit)} hotkey="b" onPress={goBack($, context.viewedAgent)}>
        ‹ Back
      </Button>
      <Text bold wrap="wrap">
        <Text color={head.tone}>{head.mark}</Text>
        {cutToRows(head.title, rowWidth(kit) - DOT_WIDTH, TITLE_ROWS).text}
      </Text>
    </Box>
  );
}

function transcriptButton($: EngineInterface, { kit, viewedAgent }: AgentsView, node: AgentNode): RenderElement[] {
  if (!node.isListed || viewedAgent === node.id) {
    return [];
  }
  const { Button } = kit.els;
  return [
    <Button key="agent:transcript" dimColor plain={plainOn(kit)} hotkey="t" onPress={openAgent($, node)}>
      Transcript
    </Button>,
  ];
}

function recentCalls($: EngineInterface, context: AgentsView, uses: readonly UseRecord[]): RenderElement {
  const { kit } = context;
  const newest = [...uses].reverse().slice(0, RECENT_CALLS);
  const rows: RenderElement[] = newest.flatMap((use) => callRows(context, use));
  if (rows.length === 0) {
    rows.push(Note(kit, "No calls yet."));
  }
  return Section(kit, {
    foldKey: "agent:recent",
    title: "Calls",
    meta: shownText(newest.length, uses.length),
    isFolded: isFolded(context, "agent:recent"),
    onToggle: toggleFold($, "agent:recent"),
    rows,
  });
}

function callRows(context: AgentsView, use: UseRecord): RenderElement[] {
  const mark = useMark(context.kit, use);
  const row = UseRow(context.kit, {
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
    return [row];
  }
  return [row, Aside(context.kit, { text: use.summary, isDim: false })];
}

function fileFolder(use: UseRecord): string {
  if (use.kind !== "file" || isSearch(use)) {
    return "";
  }
  return shortFolder(use.folder);
}

function childCards(
  $: EngineInterface,
  context: AgentsView,
  title: string,
  nodes: readonly AgentNode[],
): RenderElement {
  const { kit } = context;
  return Section(kit, {
    foldKey: "agent:children",
    title,
    meta: countOf(nodes.length, "agent", "agents"),
    isFolded: isFolded(context, "agent:children"),
    onToggle: toggleFold($, "agent:children"),
    rows: nodes.map((node) => cardOf(context, rowCard($, context, { node, depth: 0, startedBy: "" }))),
  });
}

function promptSection($: EngineInterface, context: AgentsView, run: AgentRun): RenderElement {
  const { kit, open } = context;
  return Section(kit, {
    foldKey: "prompt:open",
    title: "Prompt",
    meta: "",
    isFolded: !open.isPromptOpen,
    onToggle: togglePrompt($),
    rows: longText(kit, {
      key: "agent:prompt",
      text: run.prompt,
      isMono: true,
      isWhole: open.isPromptWhole,
      onToggle: toggleWholePrompt($),
      keptOnly: run.isPromptCut ? PROMPT_LIMIT : null,
    }),
  });
}

function reportSection($: EngineInterface, context: AgentsView, run: AgentRun): RenderElement {
  const { Box, Text } = context.kit.els;
  return (
    <Box flexDirection="column" gap="xs">
      <Text weight="semibold">Report</Text>
      {longText(context.kit, {
        key: "agent:report",
        hotkey: "r",
        text: run.report,
        isMono: false,
        isWhole: context.open.isReportWhole,
        onToggle: toggleWholeReport($),
        // Absent on an older record.
        keptOnly: run.isReportCut === true ? REPORT_LIMIT : null,
      })}
    </Box>
  );
}

/** The first rows of a text, a button for the rest, and a note when the pane did not keep all of it. */
function longText(kit: Kit, shown: LongText): RenderElement[] {
  const { Box, Button, Text } = kit.els;
  const preview = cutToRows(shown.text, rowWidth(kit), TEXT_ROWS);
  const rows: RenderElement[] = [
    <Box flexDirection="column" paddingLeft="md">
      <Text mono={shown.isMono} wrap="wrap">
        {shown.isWhole && preview.isCut ? shown.text : preview.text}
      </Text>
    </Box>,
  ];
  if (preview.isCut) {
    rows.push(
      <Button key={shown.key} dimColor plain={plainOn(kit)} hotkey={shown.hotkey} onPress={shown.onToggle}>
        {shown.isWhole ? "Show less" : "Show all"}
      </Button>,
    );
  }
  if (shown.keptOnly !== null) {
    rows.push(Note(kit, `Cut at ${grouped(shown.keptOnly)} characters.`));
  }
  return rows;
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

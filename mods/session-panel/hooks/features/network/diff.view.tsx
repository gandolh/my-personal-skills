import type { EngineInterface, RenderElement } from "claude-code";

import type { CallRecord, StoredBody } from "../../../types";
import { clock, joinMeta, size } from "../../common/format";
import { FIRST_SECTION, sectionOn } from "../../common/open-section";
import type { Kit } from "../../ui/components";
import { Note, oneRowCut, plainOn, Rows, UseRow } from "../../ui/components";
import type { Block } from "../../ui/pages";
import { lazyBlock, OLDEST_FIRST } from "../../ui/pages";
import type { PageSection } from "../../ui/sections";
import { ONWARD, SectionedPage } from "../../ui/sections";
import type { BodyDiff } from "./body-diff";
import { callMark, callName, failedCallTone } from "./call-rows";
import type { Pair } from "./diff-pairs";
import { cachedDiff, pairOf, probeOf, writesBetween } from "./diff-pairs";
import { agentTag } from "../agents/agent-names";
import type { NetworkView } from "./network.context";
import { pressBack, toggleRaw, toggleSection, turnSection } from "./network.actions";

/** One endpoint in place of the list: what changed between its last two answers, or the only one it has. */
export function callPage($: EngineInterface, context: NetworkView): RenderElement[] {
  const { kit, shown, room } = context;
  const answers = context.bodies[shown.endpoint] ?? [];
  const newest = answers[answers.length - 1];
  const probe = context.calls.find((call) => call.id === newest?.callId) ?? probeOf(context.calls, shown.endpoint);
  return SectionedPage(kit, {
    head: pageHead($, context, probe, answers),
    sections: pageSections(context, probe, newest),
    room,
    open: sectionOn(shown.section ?? FIRST_SECTION, shown.endpoint),
    onToggle: toggleSection($, shown.endpoint),
    onTurn: turnSection($, shown.endpoint),
  });
}

function pageSections(
  context: NetworkView,
  probe: CallRecord | undefined,
  newest: StoredBody | undefined,
): PageSection[] {
  const { kit, shown } = context;
  const pair = pairOf(context.bodies, shown.endpoint);
  if (newest === undefined) {
    return [answerSection("", [oneRow(Note(kit, "No answer kept."))])];
  }
  if (pair === null) {
    return [answerSection("Answer", answerRows(kit, newest))];
  }
  const first = shown.isRaw
    ? answerSection("Last answer", answerRows(kit, pair.after))
    : answerSection("Changes", changedFields(kit, cachedDiff(pair), pair));
  return [first, ...writesSection(context, probe, pair)];
}

/** What the page is for. It needs its heading only where the writes are one press away. */
function answerSection(title: string, blocks: readonly Block[]): PageSection {
  return { key: "call:answer", title, meta: "", blocks, words: ONWARD, isBare: true };
}

function oneRow(element: RenderElement): Block {
  return { element, rows: 1 };
}

function pageHead(
  $: EngineInterface,
  { kit, shown }: NetworkView,
  probe: CallRecord | undefined,
  answers: readonly StoredBody[],
): Block[] {
  const { Button, Text } = kit.els;
  const name = probe === undefined ? { name: shown.endpoint, place: "" } : callName(probe);
  const rows = [
    <Button key="call:back" dimColor plain={plainOn(kit)} hotkey="b" onPress={pressBack($)}>
      ‹ Back
    </Button>,
    <Text bold wrap={oneRowCut(kit, "truncate-end")}>
      {name.name}
    </Text>,
    ...factsRow(kit, joinMeta(probe?.group ?? "", name.place)),
    ...factsRow(kit, joinMeta(answers.map(answeredAt).join(" → "), answers.map(answerSize).join(" → "))),
    ...(answers.length < 2 ? [] : [rawButton($, kit, shown.isRaw)]),
  ];
  return kit.isTerminal ? rows.map(oneRow) : [oneRow(Rows(kit, rows))];
}

function factsRow(kit: Kit, facts: string): RenderElement[] {
  if (facts === "") {
    return [];
  }
  const { Text } = kit.els;
  return [
    <Text size="caption" dimColor wrap={oneRowCut(kit, "truncate-end")}>
      {facts}
    </Text>,
  ];
}

function answeredAt(answer: StoredBody): string {
  return clock(answer.at);
}

function answerSize(answer: StoredBody): string {
  return size(answer.bytes);
}

/** Only for two answers: a single one is shown whole, so there is nothing to change to. */
function rawButton($: EngineInterface, kit: Kit, isRaw: boolean): RenderElement {
  const { Button } = kit.els;
  return (
    <Button key="call:raw" plain={plainOn(kit)} dimColor={!kit.isTerminal} hotkey="r" onPress={toggleRaw($)}>
      {isRaw ? "Fields" : "Raw"}
    </Button>
  );
}

function answerRows(kit: Kit, answer: StoredBody): Block[] {
  const { Text } = kit.els;
  const blocks = laidOut(answer.text)
    .split(/\r?\n/)
    .map((line) =>
      lazyBlock(1, () => (
        <Text mono wrap={oneRowCut(kit, "truncate-end")}>
          {line === "" ? " " : line.replaceAll("\t", "  ")}
        </Text>
      )),
    );
  return [...blocks, ...cutNote(kit, [answer]).map(oneRow)];
}

/** A block for each field that changed: its path, and what it was and is under it. */
function changedFields(kit: Kit, diff: BodyDiff, pair: Pair): Block[] {
  const { Text } = kit.els;
  const blocks = diff.lines.map((line) =>
    lazyBlock(1 + Number(line.before !== undefined) + Number(line.after !== undefined), () =>
      Rows(kit, [
        <Text mono wrap="truncate-middle">
          {line.path}
          {line.change === "changed" ? null : <Text dimColor>{` ${line.change}`}</Text>}
        </Text>,
        ...(line.before === undefined ? [] : [valueRow(kit, "-", line.before)]),
        ...(line.after === undefined ? [] : [valueRow(kit, "+", line.after)]),
      ]),
    ),
  );
  const notes = [
    ...(diff.lines.length === 0 ? [Note(kit, "No change.")] : []),
    ...(diff.isPartial ? [Note(kit, "Only the first 2,000 differing lines.")] : []),
    ...cutNote(kit, [pair.before, pair.after]),
  ];
  return [...blocks, ...notes.map(oneRow)];
}

function valueRow(kit: Kit, sign: "-" | "+", value: string): RenderElement {
  const { Text } = kit.els;
  return (
    <Text mono wrap={oneRowCut(kit, "truncate-end")}>
      <Text color={sign === "-" ? "error" : "success"}>{sign}</Text>
      {`  ${value}`}
    </Text>
  );
}

function cutNote(kit: Kit, answers: readonly StoredBody[]): RenderElement[] {
  return answers.some((answer) => answer.isCut) ? [Note(kit, "Cut at 64 KB.")] : [];
}

function writesSection(context: NetworkView, probe: CallRecord | undefined, pair: Pair): PageSection[] {
  const { kit } = context;
  const between = probe === undefined ? [] : writesBetween(context.calls, probe, pair);
  if (between.length === 0) {
    return [];
  }
  const rows = between.map((call) =>
    UseRow(kit, {
      lead: clock(call.startedAt),
      mark: callMark(kit, call).mark,
      markTone: callMark(kit, call).tone,
      isStrong: true,
      label: callName(call).name,
      labelTone: failedCallTone(call),
      truncate: "truncate-end",
      detail: null,
      meta: agentTag(context.names, call.agent),
    }),
  );
  return [
    { key: "call:writes", title: "Writes between the two", meta: "", blocks: rows.map(oneRow), words: OLDEST_FIRST },
  ];
}

/** JSON one field a line; any other text as it came. */
function laidOut(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

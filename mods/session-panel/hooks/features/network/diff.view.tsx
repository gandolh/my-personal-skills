import type { EngineInterface, RenderElement } from "claude-code";

import type { CallRecord, StoredBody } from "../../../types";
import { clock, countOf, joinMeta, size } from "../../common/format";
import type { Kit } from "../../ui/components";
import { Note, oneRowCut, plainOn, Rows, UseRow } from "../../ui/components";
import type { BodyDiff } from "./body-diff";
import { callMark, callName, failedCallTone } from "./call-rows";
import type { Pair } from "./diff-pairs";
import { cachedDiff, pairOf, probeOf, writesBetween } from "./diff-pairs";
import { agentTag } from "../agents/agent-names";
import type { NetworkView } from "./network.context";
import { pressBack, toggleRaw } from "./network.actions";

const DIFF_LINES = 200;

const RAW_LINES = 80;

/** One endpoint in place of the list: what changed between its last two answers, or the only one it has. */
export function callPage($: EngineInterface, context: NetworkView): RenderElement[] {
  const { kit, shown } = context;
  const answers = context.bodies[shown.endpoint] ?? [];
  const newest = answers[answers.length - 1];
  const probe = context.calls.find((call) => call.id === newest?.callId) ?? probeOf(context.calls, shown.endpoint);
  const pair = pairOf(context.bodies, shown.endpoint);
  const head = pageHead($, context, probe, answers);
  if (newest === undefined) {
    return [head, Note(kit, "No answer kept.")];
  }
  if (pair === null) {
    return [head, answerText(kit, newest)];
  }
  const changes = shown.isRaw ? answerText(kit, pair.after) : changedFields(kit, cachedDiff(pair), pair);
  return [head, changes, ...writesSection(context, probe, pair)];
}

function pageHead(
  $: EngineInterface,
  { kit, shown }: NetworkView,
  probe: CallRecord | undefined,
  answers: readonly StoredBody[],
): RenderElement {
  const { Box, Button, Text } = kit.els;
  const name = probe === undefined ? { name: shown.endpoint, place: "" } : callName(probe);
  return (
    <Box flexDirection="column">
      <Button key="call:back" dimColor plain={plainOn(kit)} hotkey="b" onPress={pressBack($)}>
        ‹ Back
      </Button>
      <Text bold wrap={oneRowCut(kit, "truncate-end")}>
        {name.name}
      </Text>
      {factsRow(kit, joinMeta(probe?.group ?? "", name.place))}
      {factsRow(kit, joinMeta(answers.map(answeredAt).join(" → "), answers.map(answerSize).join(" → ")))}
      {answers.length < 2 ? null : rawButton($, kit, shown.isRaw)}
    </Box>
  );
}

function factsRow(kit: Kit, facts: string): RenderElement | null {
  if (facts === "") {
    return null;
  }
  const { Text } = kit.els;
  return (
    <Text size="caption" dimColor wrap={oneRowCut(kit, "truncate-end")}>
      {facts}
    </Text>
  );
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

function answerText(kit: Kit, answer: StoredBody): RenderElement {
  const { Text } = kit.els;
  const lines = laidOut(answer.text).split("\n").slice(0, RAW_LINES);
  return Rows(kit, [
    ...lines.map((line) => (
      <Text mono wrap={oneRowCut(kit, "truncate-end")}>
        {line}
      </Text>
    )),
    ...cutNote(kit, [answer]),
  ]);
}

function changedFields(kit: Kit, diff: BodyDiff, pair: Pair): RenderElement {
  const { Text } = kit.els;
  const rows: RenderElement[] = [];
  for (const line of diff.lines.slice(0, DIFF_LINES)) {
    rows.push(
      <Text mono wrap="truncate-middle">
        {line.path}
        {line.change === "changed" ? null : <Text dimColor>{` ${line.change}`}</Text>}
      </Text>,
    );
    if (line.before !== undefined) {
      rows.push(valueRow(kit, "-", line.before));
    }
    if (line.after !== undefined) {
      rows.push(valueRow(kit, "+", line.after));
    }
  }
  if (diff.lines.length === 0) {
    rows.push(Note(kit, "No change."));
  }
  if (diff.lines.length > DIFF_LINES) {
    rows.push(Note(kit, `${countOf(diff.lines.length - DIFF_LINES, "more change", "more changes")} not shown`));
  }
  if (diff.isPartial) {
    rows.push(Note(kit, "Only the first 2,000 differing lines."));
  }
  return Rows(kit, [...rows, ...cutNote(kit, [pair.before, pair.after])]);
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

function writesSection(context: NetworkView, probe: CallRecord | undefined, pair: Pair): RenderElement[] {
  const { kit } = context;
  const between = probe === undefined ? [] : writesBetween(context.calls, probe, pair);
  if (between.length === 0) {
    return [];
  }
  const { Text } = kit.els;
  return [
    Rows(kit, [
      <Text weight="semibold">Writes between the two</Text>,
      ...between.map((call) =>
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
      ),
    ]),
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

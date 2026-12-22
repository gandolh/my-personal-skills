import type { EngineInterface, RenderElement } from "claude-code";

import type { CallRecord } from "../../../types";
import { clock, countOf, joinMeta, size } from "../../common/format";
import type { Kit } from "../../ui/components";
import { Note, oneRowCut, plainOn, UseRow, wholeDetail } from "../../ui/components";
import type { BodyDiff } from "./body-diff";
import { callMark, callName, failedCallTone } from "./call-rows";
import type { Pair } from "./diff-pairs";
import { cachedDiff, chosenEndpoint, diffable, pairOf, probeOf, writesBetween } from "./diff-pairs";
import { agentTag } from "../agents/agent-names";
import type { NetworkView } from "./network.context";
import { selectPair, stepPair, toggleRaw } from "./network.actions";

const DIFF_LINES = 200;

const RAW_LINES = 80;

const MAX_PAIR_OPTIONS = 64;

export function diffSections($: EngineInterface, context: NetworkView): RenderElement[] {
  const pairs = diffable(context.bodies, context.calls);
  const asked = context.shown.endpoint;
  const endpoint = chosenEndpoint(pairs, asked);
  const pair = pairOf(context.bodies, endpoint);
  if (endpoint === null || pair === null) {
    return noPair($, context, pairs, asked);
  }
  const probe = context.calls.find((call) => call.id === pair.after.callId) ?? probeOf(context.calls, endpoint);
  const diff = cachedDiff(pair);
  return [
    diffTitle(context.kit, probe, endpoint, pair, diff),
    diffControls($, context, pairs, endpoint),
    diffLines(context, diff, pair),
    ...writesBetweenRows(context, probe, pair),
  ];
}

function noPair($: EngineInterface, context: NetworkView, pairs: readonly string[], asked: string): RenderElement[] {
  const { kit } = context;
  if (pairs.length === 0) {
    return [Note(kit, "Nothing to diff yet. It takes two answers from one endpoint.")];
  }
  return [Note(kit, noPairText(context, asked)), diffControls($, context, pairs, asked)];
}

function noPairText(context: NetworkView, asked: string): string {
  const label = pairLabel(context, asked);
  const kept = (context.bodies[asked] ?? []).length;
  if (kept === 0) {
    return `${label}: no kept answer. Pick a pair:`;
  }
  if (kept >= 2) {
    return `${label}: its calls are gone from the list. Pick a pair:`;
  }
  return `${label}: one answer so far. Pick a pair:`;
}

function diffTitle(
  kit: Kit,
  probe: CallRecord | undefined,
  endpoint: string,
  pair: Pair,
  diff: BodyDiff,
): RenderElement {
  const { Box, Text } = kit.els;
  return (
    <Box flexDirection="column">
      <Text weight="semibold" wrap={oneRowCut(kit, "truncate-end")}>
        {probeName(probe, endpoint)}
      </Text>
      <Text size="caption" dimColor wrap={oneRowCut(kit, "truncate-end")}>
        {joinMeta(joinMeta(probeGroup(probe), probePlace(probe)), `${clock(pair.before.at)} → ${clock(pair.after.at)}`)}
      </Text>
      <Text size="caption" dimColor wrap={oneRowCut(kit, "truncate-end")}>
        {`${diffCounts(diff)}${partialNote(diff)} · ${size(pair.before.bytes)} → ${size(pair.after.bytes)}${cutNote(pair)}`}
      </Text>
    </Box>
  );
}

function diffControls(
  $: EngineInterface,
  context: NetworkView,
  pairs: readonly string[],
  endpoint: string,
): RenderElement {
  const { kit } = context;
  const { Box, Button, Select } = kit.els;
  const raw = (
    <Button key="diff:raw" plain={plainOn(kit)} dimColor hotkey="r" onPress={toggleRaw($)}>
      {rawLabel(context.shown.isRaw)}
    </Button>
  );
  if (!kit.isTerminal) {
    return (
      <Box flexDirection="row" flexWrap="wrap" columnGap="md">
        <Select
          key="pair"
          label="pair"
          value={endpoint}
          options={pairOptions(context, pairs, endpoint)}
          onSelect={selectPair($)}
        />
        {raw}
      </Box>
    );
  }
  return (
    <Box flexDirection="row" flexWrap="wrap" columnGap="md">
      <Button key="diff:newer" plain hotkey="p" onPress={stepPair($, pairs, endpoint, -1)}>
        newer pair
      </Button>
      <Button key="diff:older" plain hotkey="n" onPress={stepPair($, pairs, endpoint, 1)}>
        older pair
      </Button>
      {raw}
    </Box>
  );
}

function diffLines(context: NetworkView, diff: BodyDiff, pair: Pair): RenderElement {
  const { kit } = context;
  const { Box, Text } = kit.els;
  const lines: RenderElement[] = [];
  if (context.shown.isRaw) {
    for (const line of rawText(pair.after.text).split("\n").slice(0, RAW_LINES)) {
      lines.push(
        <Text mono wrap={oneRowCut(kit, "truncate-end")}>
          {line}
        </Text>,
      );
    }
    return <Box flexDirection="column">{lines}</Box>;
  }
  for (const line of diff.lines.slice(0, DIFF_LINES)) {
    lines.push(
      <Text mono dimColor wrap="truncate-middle">
        {`${line.path}${changeSuffix(line.change)}`}
      </Text>,
    );
    if (line.before !== undefined) {
      lines.push(
        <Text mono color="diffRemoved" wrap={oneRowCut(kit, "truncate-end")}>
          {`-  ${line.before}`}
        </Text>,
      );
    }
    if (line.after !== undefined) {
      lines.push(
        <Text mono color="diffAdded" wrap={oneRowCut(kit, "truncate-end")}>
          {`+  ${line.after}`}
        </Text>,
      );
    }
  }
  if (diff.lines.length > DIFF_LINES) {
    lines.push(
      <Text mono dimColor>
        {`${countOf(diff.lines.length - DIFF_LINES, "more change", "more changes")} not shown`}
      </Text>,
    );
  }
  return <Box flexDirection="column">{lines}</Box>;
}

function writesBetweenRows(context: NetworkView, probe: CallRecord | undefined, pair: Pair): RenderElement[] {
  if (probe === undefined) {
    return [];
  }
  const { kit } = context;
  const between = writesBetween(context.calls, probe, pair);
  if (between.length === 0) {
    return [Note(kit, "No writes to this between the two calls.")];
  }
  return [
    Note(kit, "Writes to this between the two calls:"),
    ...between.map((call) =>
      UseRow(kit, {
        lead: clock(call.startedAt),
        mark: callMark(kit, call).mark,
        markTone: callMark(kit, call).tone,
        isStrong: true,
        label: callName(call).name,
        labelTone: failedCallTone(call),
        truncate: "truncate-end",
        detail: wholeDetail(callName(call).place),
        meta: agentTag(context.names, call.agent),
      }),
    ),
  ];
}

function pairLabel(context: NetworkView, endpoint: string): string {
  const probe = probeOf(context.calls, endpoint);
  if (probe === undefined) {
    return endpoint;
  }
  return callName(probe).short;
}

function pairOptions(
  context: NetworkView,
  pairs: readonly string[],
  current: string,
): { value: string; label: string }[] {
  const options = listedPairs(pairs, current).map((name) => ({
    value: name,
    label: joinMeta(pairLabel(context, name), pairTimes(context, name)),
  }));
  if (pairs.includes(current)) {
    return options;
  }
  return [{ value: current, label: "pick a pair" }, ...options];
}

function listedPairs(pairs: readonly string[], current: string): string[] {
  if (!pairs.includes(current)) {
    return pairs.slice(0, MAX_PAIR_OPTIONS - 1);
  }
  const newest = pairs.slice(0, MAX_PAIR_OPTIONS);
  if (newest.includes(current)) {
    return newest;
  }
  return [...newest.slice(0, MAX_PAIR_OPTIONS - 1), current];
}

function pairTimes(context: NetworkView, endpoint: string): string {
  const pair = pairOf(context.bodies, endpoint);
  if (pair === null) {
    return "";
  }
  return `${clock(pair.before.at)} → ${clock(pair.after.at)}`;
}

function probeName(probe: CallRecord | undefined, endpoint: string): string {
  if (probe === undefined) {
    return endpoint;
  }
  return callName(probe).name;
}

function probePlace(probe: CallRecord | undefined): string {
  if (probe === undefined) {
    return "";
  }
  return callName(probe).place;
}

function probeGroup(probe: CallRecord | undefined): string {
  if (probe === undefined) {
    return "";
  }
  return probe.group;
}

function diffCounts(diff: BodyDiff): string {
  const parts: string[] = [];
  if (diff.changed > 0) {
    parts.push(`${diff.changed} changed`);
  }
  if (diff.added > 0) {
    parts.push(`${diff.added} added`);
  }
  if (diff.removed > 0) {
    parts.push(`${diff.removed} removed`);
  }
  if (parts.length === 0) {
    return "no change";
  }
  return parts.join(" · ");
}

function partialNote(diff: BodyDiff): string {
  if (diff.isPartial) {
    return " · first 2,000 differing lines only";
  }
  return "";
}

function cutNote(pair: Pair): string {
  if (pair.before.isCut || pair.after.isCut) {
    return " · cut at 64 KB";
  }
  return "";
}

function changeSuffix(change: string): string {
  if (change === "changed") {
    return "";
  }
  return ` ${change}`;
}

function rawLabel(isRaw: boolean): string {
  if (isRaw) {
    return "show fields";
  }
  return "show raw";
}

function rawText(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

import type { EngineInterface, RenderElement } from "claude-code";

import type { CallRecord } from "../../../types";
import { countOf, joinMeta } from "../../common/format";
import { toggleFold } from "../../pane/pane.actions";
import { isFolded } from "../../pane/pane.service";
import type { Kit, Tone } from "../../ui/components";
import { Aside, Note, oneRowCut, Section, writeTone } from "../../ui/components";
import type { CallGroup } from "./call-rows";
import { callRow, callTime } from "./call-rows";
import { diffable, isCountedWrite, relatedEndpoint } from "./diff-pairs";
import type { NetworkView } from "./network.context";
import { openDiff } from "./network.actions";

export function writesSections(
  $: EngineInterface,
  context: NetworkView,
  groups: readonly CallGroup[],
): RenderElement[] {
  const { kit } = context;
  const writes = context.calls.filter(isCountedWrite);
  const pairs = diffable(context.bodies, context.calls);
  const unsure = writes.filter((call) => call.kind === "?").length;
  const sections = [
    writesSummary(kit, {
      writes: writes.length - unsure,
      unsure,
      denied: context.calls.filter(isDeniedCall).length,
      reads: context.calls.filter(isShownRead).length,
    }),
  ];
  for (const group of groups) {
    const own = group.calls.filter(isWriteAttempt);
    if (own.length > 0) {
      sections.push(writeSection($, context, group.name, own, pairs));
    }
  }
  const readsOnly = groups.filter((group) => group.calls.every((call) => call.kind === "R")).map((group) => group.name);
  if (readsOnly.length > 0) {
    sections.push(Note(kit, `${readsOnly.join(", ")}: reads only`));
  }
  return sections;
}

type WriteCounts = {
  writes: number;
  unsure: number;
  denied: number;
  reads: number;
};

function writesSummary(kit: Kit, counts: WriteCounts): RenderElement {
  const { Text } = kit.els;
  const hasWrites = counts.writes > 0;
  return (
    <Text wrap={oneRowCut(kit, "truncate-end")}>
      <Text color={toneWhen(hasWrites, writeTone(kit))} bold={hasWrites}>
        {countOf(counts.writes, "write", "writes")}
      </Text>
      <Text>{partWhen(counts.unsure, `${counts.unsure} unsure`)}</Text>
      <Text color="error">{partWhen(counts.denied, `${counts.denied} denied`)}</Text>
      <Text dimColor>{partWhen(counts.reads, `${countOf(counts.reads, "read", "reads")} hidden`)}</Text>
    </Text>
  );
}

function partWhen(count: number, text: string): string {
  if (count === 0) {
    return "";
  }
  return ` · ${text}`;
}

function toneWhen(isOn: boolean, tone: Tone): Tone {
  if (isOn) {
    return tone;
  }
  return undefined;
}

function isWriteAttempt(call: CallRecord): boolean {
  return call.kind !== "R";
}

function isDeniedCall(call: CallRecord): boolean {
  return call.isDenied === true;
}

function isShownRead(call: CallRecord): boolean {
  return call.kind === "R" && call.isDenied !== true;
}

function writeSection(
  $: EngineInterface,
  context: NetworkView,
  name: string,
  own: readonly CallRecord[],
  pairs: readonly string[],
): RenderElement {
  const key = `group:${name}`;
  return Section(context.kit, {
    foldKey: key,
    title: name,
    meta: writeMeta(own),
    isFolded: isFolded(context, key),
    onToggle: toggleFold($, key),
    rows: [...own].reverse().flatMap((call) => [
      callRow(context, {
        pressKey: `write:${call.id}`,
        call,
        label: call.target,
        meta: callTime(context, call),
        onPress: openDiff($, relatedEndpoint(call, pairs, context.bodies, context.calls)),
      }),
      Aside(context.kit, { text: writeReason(call), isDim: !call.isError }),
    ]),
  });
}

function writeReason(call: CallRecord): string {
  if (call.isError && call.summary !== "") {
    return call.summary;
  }
  if (call.kind === "?") {
    return "the tool cannot say if it writes";
  }
  if (call.summary !== "") {
    return call.summary;
  }
  if (call.isDone) {
    return "done";
  }
  return "running…";
}

function writeMeta(own: readonly CallRecord[]): string {
  const counted = own.filter(isCountedWrite);
  const unsure = counted.filter((call) => call.kind === "?").length;
  const denied = own.length - counted.length;
  const count = writeCount(counted.length - unsure, unsure);
  if (denied === 0) {
    return count;
  }
  return joinMeta(count, `${denied} denied`);
}

function writeCount(writes: number, unsure: number): string {
  if (unsure > 0) {
    return `${writes}+${unsure}?`;
  }
  return String(writes);
}

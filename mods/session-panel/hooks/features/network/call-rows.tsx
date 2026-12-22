import type { RenderElement } from "claude-code";

import type { CallKind, CallRecord } from "../../../types";
import { fitTarget, joinMeta } from "../../common/format";
import { ageText, groupNewestFirst } from "../../common/grouping";
import type { Kit, Tone } from "../../ui/components";
import { UseRow, wholeDetail, writeTone } from "../../ui/components";
import { ID_PART } from "./diff-pairs";
import { agentTag } from "../agents/agent-names";
import type { NetworkView } from "./network.context";

type CallName = {
  name: string;
  place: string;
  short: string;
};

export function callName(call: CallRecord): CallName {
  const match = /^(\S+) (\/\S*)$/.exec(call.target);
  const parts = (match?.[2] ?? "").split("/").filter((part) => part !== "");
  const last = parts[parts.length - 1];
  if (match === null || last === undefined || isShortPath(parts, last)) {
    return { name: call.target, place: "", short: call.target };
  }
  const method = match[1] ?? "";
  const tail = nameTail(parts);
  return {
    name: `${method} ${tail.join("/")}`,
    place: `/${parts.slice(0, parts.length - tail.length).join("/")}`,
    short: `${method} …/${tail.join("/")}`,
  };
}

export type CallGroup = {
  name: string;
  calls: CallRecord[];
  last: CallRecord;
};

type CallRowProps = {
  pressKey: string;
  call: CallRecord;
  label: string;
  meta: string;
  onPress: () => Promise<void>;
};

const ROW_MARGIN = 6;

const MIN_LABEL = 10;

function isShortPath(parts: readonly string[], last: string): boolean {
  return parts.length < 2 || (parts.length === 2 && ID_PART.test(last));
}

function nameTail(parts: readonly string[]): string[] {
  const last = parts[parts.length - 1] ?? "";
  if (parts.length > 2 && ID_PART.test(last)) {
    return parts.slice(-2);
  }
  return parts.slice(-1);
}

export function callRow(context: NetworkView, row: CallRowProps): RenderElement {
  const { kit } = context;
  const mark = callMark(kit, row.call);
  const meta = joinMeta(agentTag(context.names, row.call.agent), row.meta);
  if (!kit.isTerminal) {
    return UseRow(kit, {
      lead: "",
      mark: mark.mark,
      markTone: mark.tone,
      isStrong: row.call.kind !== "R",
      label: callName(row.call).name,
      labelTone: failedCallTone(row.call),
      truncate: "truncate-end",
      detail: wholeDetail(callName(row.call).place),
      meta,
    });
  }
  const { Text, Button } = kit.els;
  const shownMeta = terminalRowMeta(kit, meta, row.meta);
  return (
    <Button key={row.pressKey} plain onPress={row.onPress}>
      <Text color={mark.tone} bold={row.call.kind !== "R"}>
        {`${mark.mark} `}
      </Text>
      <Text color={failedCallTone(row.call)}>{fitTarget(row.label, labelRoom(kit, shownMeta))}</Text>
      <Text dimColor>{`  ${shownMeta}`}</Text>
    </Button>
  );
}

function terminalRowMeta(kit: Kit, meta: string, short: string): string {
  if (kit.columns - meta.length - ROW_MARGIN >= MIN_LABEL) {
    return meta;
  }
  return short;
}

function labelRoom(kit: Kit, meta: string): number {
  return Math.max(MIN_LABEL, kit.columns - meta.length - ROW_MARGIN);
}

export function failedCallTone(call: CallRecord): Tone {
  if (call.isError || call.isDenied === true) {
    return "error";
  }
  return undefined;
}

export function groupCalls(calls: readonly CallRecord[], keyOf: (call: CallRecord) => string): CallGroup[] {
  return groupNewestFirst(calls, keyOf).map((group) => ({
    name: group.key,
    calls: group.items,
    last: group.last,
  }));
}

export function callMark(kit: Kit, call: CallRecord): { mark: string; tone: Tone } {
  if (call.isDenied === true) {
    return { mark: "⊘", tone: "error" };
  }
  if (call.isError) {
    return { mark: "✗", tone: "error" };
  }
  return { mark: call.kind, tone: kindTone(kit, call.kind) };
}

function kindTone(kit: Kit, kind: CallKind): Tone {
  if (kind === "W") {
    return writeTone(kit);
  }
  if (kind === "R") {
    return "subtle";
  }
  return "text";
}

export function callTime(context: NetworkView, call: CallRecord): string {
  return ageText(context.now, call, !call.isDone);
}

export function viaOf(calls: readonly CallRecord[]): string {
  return [...new Set(calls.map((call) => call.via))].join(", ");
}

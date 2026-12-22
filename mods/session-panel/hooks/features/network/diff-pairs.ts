import type { CallRecord, StoredBody } from "../../../types";
import { newestBodyAt } from "../capture/stored-bodies";
import { useIdOf } from "../capture/tool-uses";
import type { BodyDiff } from "./body-diff";
import { diffBodies } from "./body-diff";

export type Pair = {
  before: StoredBody;
  after: StoredBody;
};

type Bodies = Readonly<Record<string, readonly StoredBody[]>>;

export const ID_PART = /^(?:\d+|[0-9a-f-]{8,}|[A-Z][A-Z0-9]*-\d+)$/;

const CACHED_DIFFS = 8;

const MIN_STEM = 5;

const STEM_TRIM = 2;

const UNDO_PREFIX = "un";

const diffCache = new Map<string, BodyDiff>();

export function diffable(bodies: Bodies, shownCalls: readonly CallRecord[]): string[] {
  const shownIds = new Set(shownCalls.map((call) => call.id));
  return Object.entries(bodies)
    .filter(([, list]) => list.length >= 2 && isShown(list, shownIds))
    .sort((a, b) => newestBodyAt(b[1]) - newestBodyAt(a[1]))
    .map(([endpoint]) => endpoint);
}

export function chosenEndpoint(pairs: readonly string[], asked: string): string | null {
  if (asked === "") {
    return pairs[0] ?? null;
  }
  if (pairs.includes(asked)) {
    return asked;
  }
  return null;
}

export function pairOf(bodies: Bodies, endpoint: string | null): Pair | null {
  if (endpoint === null) {
    return null;
  }
  const list = bodies[endpoint];
  const before = list?.[0];
  const after = list?.[1];
  if (before === undefined || after === undefined) {
    return null;
  }
  return { before, after };
}

export function isCountedWrite(call: CallRecord): boolean {
  return call.kind !== "R" && call.isDenied !== true;
}

export function writesBetween(calls: readonly CallRecord[], probe: CallRecord, pair: Pair): CallRecord[] {
  return calls.filter(
    (call) => isCountedWrite(call) && call.group === probe.group && isBetween(call, pair) && isSameSubject(probe, call),
  );
}

export function relatedEndpoint(
  write: CallRecord,
  pairs: readonly string[],
  bodies: Bodies,
  calls: readonly CallRecord[],
): string {
  const related = pairs.find((endpoint) => isAroundWrite(write, pairOf(bodies, endpoint), probeOf(calls, endpoint)));
  return related ?? write.endpoint;
}

export function probeOf(calls: readonly CallRecord[], endpoint: string): CallRecord | undefined {
  return calls.find((call) => call.endpoint === endpoint);
}

export function cachedDiff(pair: Pair): BodyDiff {
  const key = [pair.before, pair.after].map((body) => `${body.callId}@${body.at}#${body.text.length}`).join("|");
  const known = diffCache.get(key);
  if (known !== undefined) {
    return known;
  }
  const diff = diffBodies(pair.before.text, pair.after.text);
  diffCache.set(key, diff);
  for (const old of diffCache.keys()) {
    if (diffCache.size <= CACHED_DIFFS) {
      break;
    }
    diffCache.delete(old);
  }
  return diff;
}

function isAroundWrite(write: CallRecord, pair: Pair | null, probe: CallRecord | undefined): boolean {
  if (pair === null || probe === undefined) {
    return false;
  }
  return probe.group === write.group && isSameSubject(probe, write) && isBetween(write, pair);
}

function isBetween(call: CallRecord, pair: Pair): boolean {
  return ranAfter(call, pair.before) && ranBefore(call, pair.after);
}

function ranAfter(call: CallRecord, answer: StoredBody): boolean {
  if (useIdOf(call.id) === useIdOf(answer.callId)) {
    return false;
  }
  return call.startedAt >= answer.at;
}

function ranBefore(call: CallRecord, answer: StoredBody): boolean {
  if (useIdOf(call.id) === useIdOf(answer.callId)) {
    return true;
  }
  return call.startedAt < answer.at;
}

function isSameSubject(probe: CallRecord, call: CallRecord): boolean {
  if (probe.subject !== "" && call.subject !== "") {
    return call.subject === probe.subject;
  }
  return isRelatedPath(pathOf(probe), pathOf(call));
}

function pathOf(call: CallRecord): string | null {
  const match = /^\S+ (\/\S*)$/.exec(call.target);
  if (match === null) {
    return null;
  }
  return (match[1] ?? "").replace(/\/+$/, "");
}

function isRelatedPath(left: string | null, right: string | null): boolean {
  if (left === null || right === null) {
    return true;
  }
  return (
    left === right || left.startsWith(`${right}/`) || right.startsWith(`${left}/`) || isActionOnSameThing(left, right)
  );
}

function isActionOnSameThing(left: string, right: string): boolean {
  const leftSlash = left.lastIndexOf("/");
  const rightSlash = right.lastIndexOf("/");
  const parent = left.slice(0, leftSlash);
  if (leftSlash <= 0 || parent !== right.slice(0, rightSlash)) {
    return false;
  }
  if (!ID_PART.test(parent.slice(parent.lastIndexOf("/") + 1))) {
    return false;
  }
  return sharesStem(withoutUndo(left.slice(leftSlash + 1)), withoutUndo(right.slice(rightSlash + 1)));
}

function sharesStem(left: string, right: string): boolean {
  const [shorter, longer] = [left, right].sort(byLength);
  if (shorter === undefined || longer === undefined) {
    return false;
  }
  for (let trim = 0; trim <= STEM_TRIM; trim += 1) {
    const stem = shorter.slice(0, shorter.length - trim);
    if (stem.length >= MIN_STEM && longer.startsWith(stem)) {
      return true;
    }
  }
  return false;
}

function withoutUndo(segment: string): string {
  if (segment.startsWith(UNDO_PREFIX)) {
    return segment.slice(UNDO_PREFIX.length);
  }
  return segment;
}

function byLength(a: string, b: string): number {
  return a.length - b.length;
}

function isShown(list: readonly StoredBody[], shownIds: ReadonlySet<string>): boolean {
  return list.every((body) => shownIds.has(body.callId));
}

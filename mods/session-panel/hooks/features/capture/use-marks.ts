import type { UseOp, UseRecord } from "../../../types";
import { ageText, groupNewestFirst } from "../../common/grouping";
import type { Kit, Tone } from "../../ui/components";
import { writeTone } from "../../ui/components";
import { isSearch } from "./tool-uses";

export type UseGroup = {
  key: string;
  uses: UseRecord[];
  last: UseRecord;
};

type Mark = {
  mark: string;
  tone: Tone;
  isStrong: boolean;
};

const OP_MARK: Record<UseOp, string> = {
  read: "R",
  write: "W",
  exec: "$",
  call: "→",
};

export function failedTone(use: UseRecord): Tone {
  if (isFailed(use)) {
    return "error";
  }
  return undefined;
}

export function isFailed(use: UseRecord): boolean {
  return use.outcome === "error" || use.outcome === "denied";
}

export function useMark(kit: Kit, use: UseRecord): Mark {
  if (use.outcome === "running") {
    return { mark: "…", tone: "suggestion", isStrong: false };
  }
  if (use.outcome === "error") {
    return { mark: "✗", tone: "error", isStrong: true };
  }
  if (use.outcome === "denied") {
    return { mark: "⊘", tone: "error", isStrong: true };
  }
  return {
    mark: OP_MARK[use.op],
    tone: opTone(kit, use.op),
    isStrong: use.op === "write",
  };
}

export function groupMark(kit: Kit, uses: readonly UseRecord[]): Mark {
  const running = uses.find((use) => use.outcome === "running");
  if (running !== undefined) {
    return useMark(kit, running);
  }
  const newest = uses[uses.length - 1];
  if (newest !== undefined && isFailed(newest)) {
    return useMark(kit, newest);
  }
  if (uses.some((use) => use.op === "write" && use.outcome === "ok")) {
    return { mark: "W", tone: writeTone(kit), isStrong: true };
  }
  return { mark: "R", tone: "subtle", isStrong: false };
}

function opTone(kit: Kit, op: UseOp): Tone {
  if (op === "write") {
    return writeTone(kit);
  }
  if (op === "read") {
    return "subtle";
  }
  return undefined;
}

export function groupUses(uses: readonly UseRecord[], keyOf: (use: UseRecord) => string): UseGroup[] {
  return groupNewestFirst(uses, keyOf).map((group) => ({
    key: group.key,
    uses: group.items,
    last: group.last,
  }));
}

export function timeText(now: number, use: UseRecord): string {
  return ageText(now, use, use.outcome === "running");
}

export function fileCount(uses: readonly UseRecord[]): number {
  return new Set(uses.filter((use) => !isSearch(use)).map((use) => use.target)).size;
}

export function fileRank(uses: readonly UseRecord[]): number {
  const newest = uses[uses.length - 1];
  if (newest !== undefined && isFailed(newest)) {
    return 0;
  }
  if (uses.some((use) => use.op === "write" && use.outcome === "ok")) {
    return 1;
  }
  return 2;
}

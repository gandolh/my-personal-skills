import { parseJson } from "../../common/json";

type DiffLine = {
  path: string;
  change: "changed" | "added" | "removed";
  before?: string;
  after?: string;
};

export type BodyDiff = {
  mode: "json" | "text";
  lines: DiffLine[];
  isPartial: boolean;
  changed: number;
  added: number;
  removed: number;
};

const flatten = (value: unknown, path: string, out: Map<string, string>) => {
  if (value !== null && typeof value === "object") {
    const entries = Array.isArray(value)
      ? value.map((v, i) => [`[${i}]`, v] as const)
      : Object.entries(value).map(([k, v]) => [path ? `.${k}` : k, v] as const);
    if (entries.length === 0) out.set(path || "(root)", Array.isArray(value) ? "[]" : "{}");
    for (const [key, child] of entries) flatten(child, `${path}${key}`, out);
    return;
  }
  out.set(path || "(root)", JSON.stringify(value));
};

/** The common table for a line diff; inputs are capped, so it stays small. */
const MAX_TEXT_LINES = 2000;

const lineDiff = (before: string, after: string): { lines: DiffLine[]; isPartial: boolean } => {
  const left = before.split("\n");
  const right = after.split("\n");
  let head = 0;
  while (head < left.length && head < right.length && left[head] === right[head]) {
    head++;
  }
  let tail = 0;
  while (
    tail < left.length - head &&
    tail < right.length - head &&
    left[left.length - 1 - tail] === right[right.length - 1 - tail]
  ) {
    tail++;
  }
  const a = left.slice(head, left.length - tail);
  const b = right.slice(head, right.length - tail);
  const isPartial = a.length > MAX_TEXT_LINES || b.length > MAX_TEXT_LINES;
  return {
    lines: middleDiff(a.slice(0, MAX_TEXT_LINES), b.slice(0, MAX_TEXT_LINES), head),
    isPartial,
  };
};

const middleDiff = (a: string[], b: string[], offset: number): DiffLine[] => {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const lcs = new Uint16Array(rows * cols);
  const at = (i: number, j: number) => lcs[i * cols + j] ?? 0;
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i * cols + j] = a[i] === b[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
    }
  }
  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      i++;
      j++;
    } else if (j < b.length && (i === a.length || at(i, j + 1) >= at(i + 1, j))) {
      lines.push({
        path: `line ${offset + j + 1}`,
        change: "added",
        after: b[j],
      });
      j++;
    } else {
      lines.push({
        path: `line ${offset + i + 1}`,
        change: "removed",
        before: a[i],
      });
      i++;
    }
  }
  return lines;
};

function laidOut(text: string, parsed: unknown): string {
  if (parsed === null || typeof parsed !== "object") {
    return text;
  }
  return JSON.stringify(parsed, null, 1);
}

/** JSON bodies diff field by field; anything else diffs line by line. */
export const diffBodies = (before: string, after: string): BodyDiff => {
  const left = parseJson(before);
  const right = parseJson(after);
  let lines: DiffLine[];
  let isPartial = false;
  let mode: BodyDiff["mode"] = "text";
  if (left !== undefined && right !== undefined && typeof left === "object" && typeof right === "object") {
    mode = "json";
    const a = new Map<string, string>();
    const b = new Map<string, string>();
    flatten(left, "", a);
    flatten(right, "", b);
    lines = [];
    for (const [path, value] of a) {
      if (!b.has(path)) lines.push({ path, change: "removed", before: value });
      else if (b.get(path) !== value)
        lines.push({
          path,
          change: "changed",
          before: value,
          after: b.get(path),
        });
    }
    for (const [path, value] of b) if (!a.has(path)) lines.push({ path, change: "added", after: value });
  } else {
    const text = lineDiff(laidOut(before, left), laidOut(after, right));
    lines = text.lines;
    isPartial = text.isPartial;
  }
  const count = (change: DiffLine["change"]) => lines.filter((line) => line.change === change).length;
  return {
    mode,
    lines,
    isPartial,
    changed: count("changed"),
    added: count("added"),
    removed: count("removed"),
  };
};

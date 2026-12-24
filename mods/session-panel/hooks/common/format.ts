const KILOBYTE = 1024;

const MINUTE_SECONDS = 60;

const HOUR_SECONDS = 3600;

const NOW_SECONDS = 5;

const FOLDER_TAIL = 2;

const LINE_LIMIT = 300;

const DAY_HOURS = 24;

const DIGIT_GROUP = /\B(?=(?:\d{3})+(?!\d))/g;

const HIGH_SURROGATE_FIRST = 0xd800;

const HIGH_SURROGATE_LAST = 0xdbff;

/** Characters that take two columns of a terminal and count as one in a string. */
const WIDE = /[\u1100-\u115F\u2600-\u27BF\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFF60]/g;

/** Stands for the second column of a wide character while rows are counted. No text has it. */
const SECOND_COLUMN = "\0";

export function age(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < NOW_SECONDS) {
    return "now";
  }
  if (seconds < MINUTE_SECONDS) {
    return `${seconds}s`;
  }
  if (seconds < HOUR_SECONDS) {
    return `${Math.floor(seconds / MINUTE_SECONDS)}m`;
  }
  return `${Math.floor(seconds / HOUR_SECONDS)}h`;
}

export function timeLeft(ms: number): string {
  const minutes = Math.max(0, Math.floor(ms / 1000 / MINUTE_SECONDS));
  const hours = Math.floor(minutes / MINUTE_SECONDS);
  const days = Math.floor(hours / DAY_HOURS);
  if (days > 0) {
    return `${days}d ${hours % DAY_HOURS}h`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes % MINUTE_SECONDS}m`;
  }
  return `${minutes}m`;
}

export function clock(ms: number): string {
  const at = new Date(ms);
  return [at.getHours(), at.getMinutes(), at.getSeconds()].map(twoDigits).join(":");
}

export function size(bytes: number): string {
  if (bytes < KILOBYTE) {
    return `${bytes} B`;
  }
  return `${(bytes / KILOBYTE).toFixed(1)} KB`;
}

export function fitTarget(text: string, width: number): string {
  if (text.length <= width) {
    return fit(text, width);
  }
  const head = methodHead(text, width);
  const room = width - head.length - 1;
  if (room <= 3) {
    return fit(text, width);
  }
  return `${head}…${text.slice(text.length - room)}`;
}

export function cutEnd(text: string, room: number): string {
  if (text.length <= room) {
    return text;
  }
  return `${cutWhole(text, Math.max(0, room - 1))}…`;
}

export function cutWhole(text: string, limit: number): string {
  if (text.length <= limit) {
    return text;
  }
  return text.slice(0, wholeCharacters(text, limit));
}

export type RowsCut = {
  text: string;
  isCut: boolean;
};

export function cutToRows(text: string, width: number, limit: number): RowsCut {
  const room = Math.max(2, width);
  const spaced = text.replace(WIDE, `$&${SECOND_COLUMN}`);
  const all = withoutBlankRuns(spaced.split("\n")).flatMap((line) => lineRows(line, room));
  const isCut = all.length > limit;
  const rows = isCut ? [...all.slice(0, limit - 1), withEllipsis(all[limit - 1] ?? "", room)] : all;
  return { text: rows.join("\n").replaceAll(SECOND_COLUMN, ""), isCut };
}

export function grouped(count: number): string {
  return String(count).replace(DIGIT_GROUP, ",");
}

export function countOf(count: number, one: string, many: string): string {
  if (count === 1) {
    return `1 ${one}`;
  }
  return `${count} ${many}`;
}

/** The text on one line, cut to what a record keeps. */
export function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, LINE_LIMIT);
}

export function joinMeta(left: string, right: string): string {
  if (left === "") {
    return right;
  }
  if (right === "") {
    return left;
  }
  return `${left} · ${right}`;
}

export function shortFolder(folder: string): string {
  if (folder === ".") {
    return "";
  }
  const parts = folder.split("/").filter((part) => part !== "");
  if (parts.length <= FOLDER_TAIL) {
    return folder;
  }
  return `…/${parts.slice(-FOLDER_TAIL).join("/")}`;
}

export function baseName(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

export function repeatText(count: number): string {
  if (count > 1) {
    return `×${count}`;
  }
  return "";
}

export function lastAt(record: { startedAt: number; endedAt: number } | undefined): number {
  if (record === undefined) {
    return 0;
  }
  if (record.endedAt > 0) {
    return record.endedAt;
  }
  return record.startedAt;
}

function fit(text: string, width: number): string {
  if (width <= 0) {
    return "";
  }
  if (text.length <= width) {
    return text.padEnd(width);
  }
  return `${text.slice(0, Math.max(0, width - 1))}…`;
}

function withoutBlankRuns(lines: readonly string[]): string[] {
  const kept: string[] = [];
  for (const line of lines) {
    const isBlank = line.trim() === "";
    if (isBlank && (kept.length === 0 || kept[kept.length - 1] === "")) {
      continue;
    }
    if (isBlank) {
      kept.push("");
    } else {
      kept.push(line.trimEnd());
    }
  }
  if (kept[kept.length - 1] === "") {
    kept.pop();
  }
  return kept;
}

function lineRows(line: string, width: number): string[] {
  if (line === "") {
    return [""];
  }
  const rows: string[] = [];
  let rest = line;
  while (rest.length > width) {
    if (rest.slice(0, width).trim() === "") {
      rest = rest.trimStart();
      continue;
    }
    const end = breakAt(rest, width);
    rows.push(rest.slice(0, end).trimEnd());
    rest = rest.slice(end).trimStart();
  }
  rows.push(rest);
  return rows;
}

function breakAt(text: string, width: number): number {
  const space = text.lastIndexOf(" ", width);
  if (space > 0 && text.slice(0, space).trim() !== "") {
    return space;
  }
  return wholeCharacters(text, width);
}

function withEllipsis(row: string, width: number): string {
  if (row.length < width) {
    return `${row}…`;
  }
  const space = row.lastIndexOf(" ", width - 1);
  if (space > 0 && row.slice(0, space).trim() !== "") {
    return `${row.slice(0, space)}…`;
  }
  return `${row.slice(0, wholeCharacters(row, width - 1))}…`;
}

function wholeCharacters(text: string, end: number): number {
  const last = text.charCodeAt(end - 1);
  const isHigh = last >= HIGH_SURROGATE_FIRST && last <= HIGH_SURROGATE_LAST;
  if (isHigh || text[end] === SECOND_COLUMN) {
    return end - 1;
  }
  return end;
}

function methodHead(text: string, width: number): string {
  const space = text.indexOf(" ");
  if (space > 0 && space < width / 3) {
    return text.slice(0, space + 1);
  }
  return "";
}

function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

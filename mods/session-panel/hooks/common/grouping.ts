import { age, lastAt } from "./format";

type Timed = {
  startedAt: number;
  endedAt: number;
};

type Group<T> = {
  key: string;
  items: T[];
  last: T;
};

export function groupNewestFirst<T extends Timed>(items: readonly T[], keyOf: (item: T) => string): Group<T>[] {
  const groups = new Map<string, Group<T>>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group === undefined) {
      groups.set(key, { key, items: [item], last: item });
      continue;
    }
    group.items.push(item);
    group.last = item;
  }
  return [...groups.values()].sort((a, b) => lastAt(b.last) - lastAt(a.last));
}

export function ageText(now: number, item: Timed, isRunning: boolean): string {
  if (isRunning) {
    return "runs";
  }
  return age(now - lastAt(item));
}

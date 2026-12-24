import type { On, SessionRateLimit, UsageUnit } from "claude-code";
import type { Engine } from "claude-code/testing";
import { expect, mock, test } from "claude-code/testing";

import { SURFACES, paneOf, showTab } from "../../../tests/support";
import type { QuotaWindow } from "../../../types";

const NOW = Date.parse("2026-12-22T10:00:00Z");

const PANE = paneOf(90, 60);

type Drawn = {
  type?: string;
  props?: Record<string, unknown>;
  children?: unknown[];
};

function useLimits(on: On, rateLimits: SessionRateLimit[]) {
  on("session.usage", () => ({
    value: { startedAt: 0, context: { window: 200_000 }, rateLimits },
  }));
}

function limit(kind: string, percentUsed: number, hours: number) {
  return {
    kind,
    percentUsed,
    resetsAt: new Date(NOW + hours * 3_600_000).toISOString(),
  };
}

/** A reading in the store, taken some seconds before now; with no seconds, one from before readings had a time. */
function keptReading(kind: string, percentUsed: number, hours: number, secondsAgo?: number): QuotaWindow {
  const reading = { kind, percentUsed, resetsAt: NOW + hours * 3_600_000 };
  return secondsAgo === undefined ? reading : { ...reading, readAt: NOW - secondsAgo * 1000 };
}

/** One session of several: what they all keep in the store, and what this one's last answer said. */
function useSession(on: On, { kept, own }: { kept: QuotaWindow[]; own: SessionRateLimit[] }) {
  mock.clock(on, { now: NOW });
  mock.store(on, { quota: kept });
  useLimits(on, own);
  on("session.measure", (_$, e) => ({ changed: e.changed }));
}

/** The engine reports the limits of this session's last answer, and which figures moved. */
function measure($: Engine, rateLimits: SessionRateLimit[], changed: UsageUnit[]): Promise<unknown> {
  return $.session.measure({ context: { window: 200_000 }, rateLimits, changed });
}

/** The share on the row of one limit. */
async function shownShare($: Engine, label: "5h" | "Week"): Promise<string | undefined> {
  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  const drawn = textOf(await ui.drawn());
  await ui.unmount();
  return new RegExp(`${label}(\\d+%)`).exec(drawn)?.[1];
}

function nodesOf(tree: unknown): Drawn[] {
  if (Array.isArray(tree)) {
    return tree.flatMap(nodesOf);
  }
  if (typeof tree !== "object" || tree === null) {
    return [];
  }
  const node = tree as Drawn;
  return [node, ...nodesOf(node.children ?? [])];
}

function textOf(tree: unknown): string {
  if (typeof tree === "string") {
    return tree;
  }
  if (Array.isArray(tree)) {
    return tree.map(textOf).join("");
  }
  if (typeof tree !== "object" || tree === null) {
    return "";
  }
  return textOf((tree as Drawn).children ?? []);
}

function textNode(tree: unknown, text: string): Drawn | undefined {
  return nodesOf(tree).find((node) => node.type === "Text" && textOf(node).trim() === text);
}

test("quota: a row per limit with its share and the time to its reset, on every surface and tab", async ($, on) => {
  mock.clock(on, { now: NOW });
  useLimits(on, [limit("seven_day", 91, 82), limit("five_hour", 18.4, 2.5)]);
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    for (const view of ["agents", "network"]) {
      await showTab(ui, view);
      const tree = await ui.drawn();
      const drawn = textOf(tree);
      expect(drawn).toMatch(/5h18%2h 30mWeek91%3d 10h$/);
      expect(textNode(tree, "91%")?.props?.color).toBe("error");
    }
    await showTab(ui, "agents");
    await ui.unmount();
  }
});

test("quota: the terminal keeps it under the view", async ($, on) => {
  mock.clock(on, { now: NOW });
  useLimits(on, [limit("five_hour", 18, 2)]);
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  const pane = nodesOf(await ui.drawn()).find((node) => node.props?.overflow === "hidden");
  const [, view, under] = pane?.children ?? [];
  expect(textOf([view])).toContain("Main conversation");
  expect(textOf([view])).not.toContain("5h");
  expect(textOf([under])).toContain("5h");
  await ui.unmount();
});

test("quota: with no reading yet it says so", async ($, on) => {
  mock.clock(on, { now: NOW });
  useLimits(on, []);
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  expect(await ui.find({ type: "Text", text: /^No quota reading yet/ })).toBeDefined();
  await ui.unmount();
});

test("quota: a fresh reading replaces the kept one of its kind, whatever the two times say", async ($, on) => {
  const own = [limit("five_hour", 12, 4), limit("seven_day", 20, 80)];
  const later = keptReading("five_hour", 40, 2, -5);
  const earlier = keptReading("seven_day", 60, 90, 5);
  useSession(on, { kept: [later, earlier], own });
  await measure($, own, ["rateLimits"]);
  expect(await shownShare($, "5h")).toBe("12%");
  expect(await shownShare($, "Week")).toBe("20%");
});

test("quota: a reading taken after the clock stepped back still shows", async ($, on) => {
  const resetsAt = 53 * 3_600_000;
  const own = [{ kind: "seven_day", percentUsed: 3, resetsAt: new Date(resetsAt).toISOString() }];
  mock.clock(on, { now: 4000 });
  mock.store(on, { quota: [{ kind: "seven_day", percentUsed: 93, resetsAt, readAt: 5000 }] });
  useLimits(on, own);
  on("session.measure", (_$, e) => ({ changed: e.changed }));
  await measure($, own, ["rateLimits"]);
  expect(await shownShare($, "Week")).toBe("3%");
});

test("quota: a measure keeps the reading of a limit it does not name", async ($, on) => {
  const own = [limit("five_hour", 12, 4)];
  useSession(on, { kept: [keptReading("seven_day", 60, 90, 5)], own });
  await measure($, own, ["rateLimits"]);
  expect(await shownShare($, "5h")).toBe("12%");
  expect(await shownShare($, "Week")).toBe("60%");
});

test("quota: a reset inside the week shows with the next answer", async ($, on) => {
  const own = [limit("seven_day", 3, 53)];
  useSession(on, { kept: [keptReading("seven_day", 93, 53, 1)], own });
  await measure($, own, ["context", "rateLimits"]);
  expect(await shownShare($, "Week")).toBe("3%");
});

test("quota: a kept reading without a time loses against any measured one", async ($, on) => {
  const own = [limit("seven_day", 3, 53)];
  useSession(on, { kept: [keptReading("seven_day", 93, 90)], own });
  await measure($, own, ["rateLimits"]);
  expect(await shownShare($, "Week")).toBe("3%");
});

test("quota: a measure of the context alone keeps nothing", async ($, on) => {
  const own = [limit("seven_day", 93, 53)];
  useSession(on, { kept: [keptReading("seven_day", 3, 53, 60)], own });
  await measure($, own, ["context"]);
  expect(await shownShare($, "Week")).toBe("3%");
});

test("quota: a quiet session shows the stored share, not its own older one", async ($, on) => {
  useSession(on, { kept: [keptReading("seven_day", 3, 53, 60)], own: [limit("seven_day", 93, 53)] });
  expect(await shownShare($, "Week")).toBe("3%");
});

test("quota: a limit the store lacks is drawn from the session's own reading", async ($, on) => {
  const own = [limit("five_hour", 18, 2), limit("seven_day", 93, 53)];
  useSession(on, { kept: [keptReading("seven_day", 3, 53, 60)], own });
  expect(await shownShare($, "5h")).toBe("18%");
  expect(await shownShare($, "Week")).toBe("3%");
});

test("quota: a stored window that has ended gives way to the session's own later one", async ($, on) => {
  useSession(on, { kept: [keptReading("five_hour", 80, -1, 7200)], own: [limit("five_hour", 6, 4)] });
  expect(await shownShare($, "5h")).toBe("6%");
});

test("quota: a stored window that has ended reads 0% while no later one is known", async ($, on) => {
  useSession(on, { kept: [keptReading("five_hour", 80, -1, 7200)], own: [] });
  expect(await shownShare($, "5h")).toBe("0%");
});

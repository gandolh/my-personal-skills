import type { On, SessionRateLimit } from "claude-code";
import { expect, mock, test } from "claude-code/testing";
import { newestWindows } from "./quota.service";

import { SURFACES, paneOf } from "../../../tests/support";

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
    for (const view of ["agents", "mcp"]) {
      await ui.press({ key: `tab:${view}` });
      const tree = await ui.drawn();
      const drawn = textOf(tree);
      expect(drawn).toMatch(/5h18%2h 30mWeek91%3d 10h$/);
      expect(textNode(tree, "91%")?.props?.color).toBe("error");
    }
    await ui.press({ key: "tab:agents" });
    await ui.unmount();
  }
});

test("quota: the terminal keeps it below the part that scrolls", async ($, on) => {
  mock.clock(on, { now: NOW });
  useLimits(on, [limit("five_hour", 18, 2)]);
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  const scrolled = nodesOf(await ui.drawn()).filter((node) => node.props?.overflowY === "scroll");
  expect(scrolled).toHaveLength(1);
  expect(textOf(scrolled)).not.toContain("5h");
  await ui.unmount();
});

test("quota: with no reading yet it says so", async ($, on) => {
  mock.clock(on, { now: NOW });
  useLimits(on, []);
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  expect(await ui.find({ type: "Text", text: /^No quota reading yet/ })).toBeDefined();
  await ui.unmount();
});

test("quota: the newest reading wins, whichever session had it", () => {
  const kept = [{ kind: "five_hour", percentUsed: 40, resetsAt: NOW }];
  const older = [{ kind: "five_hour", percentUsed: 12, resetsAt: NOW + 900 }];
  const later = [{ kind: "five_hour", percentUsed: 3, resetsAt: NOW + 9_000_000 }];
  expect(newestWindows(kept, older)[0]?.percentUsed).toBe(40);
  expect(newestWindows(kept, later)[0]?.percentUsed).toBe(3);
  expect(newestWindows(later, kept)[0]?.percentUsed).toBe(3);
});

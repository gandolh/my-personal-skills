import type { On } from "claude-code";
import type { Engine } from "claude-code/testing";
import { expect, test } from "claude-code/testing";

import { listedAgent } from "../../../tests/support";

function rowOf(props: { isHidden: boolean }, surface = "terminal") {
  return {
    plugin: "session-panel",
    component: "AgentRow",
    requestId: "a1",
    surface,
    props: { ...listedAgent({ id: "a1" }), rowIds: ["a1"], ...props },
  } as Parameters<Engine["ui"]["mount"]>[0];
}

/** What Claude Code is told about each row, with the pane on screen or not. */
function rowsHidden(on: On, isShown: boolean): boolean[] {
  const told: boolean[] = [];
  on("ui.panes", () => ({
    value: [{ id: "session-panel", title: "Session", isShown, isFocused: false, isPlaced: true }],
  }));
  on("ui.render", { component: "AgentRow" }, ($, e) => {
    told.push(e.props.isHidden);
    const { Text } = $.ui.resolve(e);
    return <Text>row</Text>;
  });
  return told;
}

test("agent rows: Claude Code's own list goes while the pane is on screen", async ($, on) => {
  const told = rowsHidden(on, true);
  await (await $.ui.mount(rowOf({ isHidden: false }))).unmount();
  expect(told.at(-1)).toBe(true);
});

test("agent rows: the list is back when the pane isn't on screen", async ($, on) => {
  const told = rowsHidden(on, false);
  await (await $.ui.mount(rowOf({ isHidden: false }))).unmount();
  expect(told.at(-1)).toBe(false);
});

test("agent rows: a row that is hidden already stays hidden", async ($, on) => {
  const told = rowsHidden(on, false);
  await (await $.ui.mount(rowOf({ isHidden: true }))).unmount();
  expect(told.at(-1)).toBe(true);
});

test("agent rows: other surfaces keep their list", async ($, on) => {
  const told = rowsHidden(on, true);
  await (await $.ui.mount(rowOf({ isHidden: false }, "vscode"))).unmount();
  expect(told.at(-1)).toBe(false);
});

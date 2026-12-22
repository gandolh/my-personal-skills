import type { On, ToolCallResult } from "claude-code";
import { expect, mock, test } from "claude-code/testing";

import { SURFACES, answerTools, paneOf, showTab } from "../../../tests/support";

const PANE = paneOf(90, 60);

function answerInOrder(on: On, results: ToolCallResult[]) {
  on("tool.call", () => results.shift() ?? { result: "ok", text: "ok" });
}

test("files: grouped by folder, newest first, a written file marked W", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  on("session.root", () => ({ value: "/repo" }));
  answerTools(on);
  await $.tool.call({ tool: "Read", file_path: "/repo/docs/b.md" });
  await clock.advance(1000);
  await $.tool.call({ tool: "Read", file_path: "/repo/src/a.ts" });
  await $.tool.call({
    tool: "Edit",
    file_path: "/repo/src/a.ts",
    old_string: "a",
    new_string: "b",
  });

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    await showTab(ui, "files");
    expect(await ui.find({ type: "Box", text: /^Wa\.ts×2/ })).toBeDefined();
    expect(await ui.find({ type: "Box", text: /^Rb\.md/ })).toBeDefined();
    const drawn = JSON.stringify(await ui.drawn());
    expect(drawn.indexOf('src"')).toBeLessThan(drawn.indexOf('docs"'));
    if (surface === "terminal") {
      await ui.press({ key: "folder:src" });
      expect(await ui.find({ type: "Box", text: /^Wa\.ts/ })).toBeUndefined();
      await ui.press({ key: "folder:src" });
    }
    await ui.unmount();
  }
});

test("files: a failed edit shows the tool's error without its wrapper tags", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  on("session.root", () => ({ value: "/repo" }));
  answerTools(on, {
    Edit: {
      text: "<tool_use_error>File has been modified since read</tool_use_error>",
      isError: true,
    },
  });
  await $.tool.call({
    tool: "Edit",
    file_path: "/repo/src/a.ts",
    old_string: "a",
    new_string: "b",
  });

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    await showTab(ui, "files");
    expect(
      await ui.find({
        type: "Text",
        text: /^File has been modified since read$/,
      }),
    ).toBeDefined();
    expect(JSON.stringify(await ui.drawn())).not.toContain("tool_use_error");
    await ui.unmount();
  }
});

test("files: a file whose last edit worked is marked W, not ✗", async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 });
  on("session.root", () => ({ value: "/repo" }));
  answerInOrder(on, [
    { result: "x", text: "File has been modified since read", isError: true },
    { result: "ok", text: "ok" },
  ]);
  for (const text of ["a", "b"]) {
    await $.tool.call({
      tool: "Edit",
      file_path: "/repo/src/a.ts",
      old_string: text,
      new_string: "c",
    });
    await clock.advance(1000);
  }

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    await showTab(ui, "files");
    expect(await ui.find({ type: "Box", text: /^Wa\.ts×2/ })).toBeDefined();
    await ui.unmount();
  }
});

test("the ages grow while no call comes", async ($, on) => {
  on("command.register", (_$, e) => ({ value: { command: e.name } }));
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  const clock = mock.clock(on, { now: 1_000_000 });
  on("session.root", () => ({ value: "/repo" }));
  answerTools(on);
  await $.session.start({ cwd: "/", surface: "vscode", isInteractive: true });
  await $.tool.call({ tool: "Read", file_path: "/repo/src/a.ts" });

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await showTab(ui, "files");
  await clock.advance(31_000);
  expect(await ui.find({ type: "Text", text: /^30s$/ })).toBeDefined();
  await ui.unmount();
});

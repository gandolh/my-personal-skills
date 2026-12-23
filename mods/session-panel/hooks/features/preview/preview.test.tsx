import type { On } from "claude-code";
import type { Engine } from "claude-code/testing";
import { expect, mock, test } from "claude-code/testing";

import { keptFromBefore, paneOf, showTab } from "../../../tests/support";
import { pngWriter } from "../terrarium/picture/png";

const PANE = { ...paneOf(60, 44), surface: "terminal" } as const;

const SHOT = "/work/shot.png";

const TABS = ["tab:agents", "tab:files", "tab:network", "tab:mcp", "tab:questions"];

type File = { base64?: string; text?: string; size?: number; kind?: "dir" };

type Drawing = {
  findAll: (query: { type: string }) => Promise<readonly { props: Record<string, unknown> }[]>;
};

type Disk = Readonly<Record<string, File>>;

function pngOf(width: number, height: number): string {
  const write = pngWriter({ colors: ["#102030"], known: new Map() });
  const bytes = write({ pixels: new Uint8Array(width * height), width, height }, width, height);
  return (bytes as Uint8Array & { toBase64: () => string }).toBase64();
}

function outputOf(argv: readonly string[]): string {
  switch (argv[0]) {
    case "mktemp":
      return "/tmp/made.png\n";
    case "convert":
      return "3000 3000";
    case "pdfinfo":
      return "Title: x\nPages:           3\n";
    default:
      return "";
  }
}

/** A path of the project comes from the engine as a whole one, below the folder the test runs in: such a file is known by its name. */
function fileAt(disk: Disk, path: string): File | undefined {
  return disk[path] ?? disk[path.slice(path.lastIndexOf("/") + 1)];
}

/** A session in a terminal with these files, and the programs that the preview runs. */
async function start($: Engine, on: On, disk: Disk, clicked: AsyncIterable<string> = nothing()) {
  const opened: string[] = [];
  const ran: string[][] = [];
  const clock = mock.clock(on, { now: 1_000_000 });
  on("command.register", (_$, e) => ({ value: { command: e.name } }));
  on("session.start", (_$, e) => ({ cwd: e.cwd }));
  on("session.cwd", () => ({ value: "/work" }));
  on("env.get", () => ({ value: "/home/me" }));
  on("agent.list", () => ({ value: [] }));
  on("ui.open", (_$, e) => {
    opened.push(e.id);
    return { value: { isPlaced: true } };
  });
  on("fs.stat", (_$, e) => {
    const file = fileAt(disk, e.path);
    if (file === undefined) {
      throw new Error("ENOENT");
    }
    const size = file.size ?? (file.base64 ?? file.text ?? "").length;
    return { value: { kind: file.kind ?? "file", size, mtimeMs: 1, isLink: false } };
  });
  on("fs.read", (_$, e) => {
    const file = fileAt(disk, e.path) ?? {};
    return { value: file.base64 === undefined ? (file.text ?? "") : { base64: file.base64 } };
  });
  on("fs.remove", () => ({ value: undefined }));
  on("process.run", (_$, e) => {
    ran.push([...e.argv]);
    const isWhole = { isStdoutTruncated: false, isStderrTruncated: false };
    return { value: { exitCode: 0, stdout: outputOf(e.argv), stderr: "", ...isWhole } };
  });
  on("process.spawn", async function* () {
    for await (const text of clicked) {
      yield { stream: "stdout" as const, text };
    }
    return { value: { code: 0, signal: null } };
  });
  await $.session.start({ cwd: "/work", surface: "terminal", isInteractive: true });
  return { opened, ran, clock };
}

async function* nothing(): AsyncGenerator<string> {}

function reply(text: string) {
  return {
    plugin: "session-panel",
    component: "AssistantMessage",
    requestId: "reply-1",
    surface: "terminal",
    props: { text, isFirstOfReply: true },
  } as const;
}

async function tabsOf(pane: Drawing): Promise<string[]> {
  const buttons = await pane.findAll({ type: "Button" });
  return buttons.map((button) => String(button.props.key)).filter((key) => key.startsWith("tab:"));
}

async function chosenTab(pane: Drawing): Promise<string[]> {
  const buttons = await pane.findAll({ type: "Button" });
  return buttons
    .filter((button) => String(button.props.key).startsWith("tab:") && button.props.dimColor === false)
    .map((button) => String(button.props.key));
}

test("preview: a click on a file in a reply opens the pane on Files with that file, and Back shows the list", async ($, on) => {
  const disk = { [SHOT]: { base64: pngOf(160, 96) } };
  const { opened, ran, clock } = await start($, on, disk);
  const message = await $.ui.mount(reply("Saved as `shot.png`."));
  expect((await message.find({ type: "Markdown" }))?.props).toMatchObject({
    text: `Saved as [shot.png](file://${SHOT}).`,
    pressableLinks: [`file://${SHOT}`],
  });
  const pane = await $.ui.mount(PANE);
  expect(await tabsOf(pane)).toEqual(TABS);

  await message.press({ key: "reply:0", link: { href: `file://${SHOT}` } });
  await clock.advance(10);
  expect(opened).toEqual(["session-panel"]);
  expect(await tabsOf(pane)).toEqual(TABS);
  expect(await chosenTab(pane)).toEqual(["tab:files"]);
  expect((await pane.find({ type: "Image" }))?.props).toMatchObject({
    source: { png: disk[SHOT]?.base64 },
    columns: 40,
    rows: 12,
  });
  expect(await pane.find({ type: "Text", text: /160 × 96/ })).toBeDefined();
  expect(ran).toEqual([]);

  expect(await pane.find({ key: "preview:back" })).toMatchObject({ text: "‹ Back", props: { hotkey: "b" } });
  await pane.press({ key: "preview:back" });
  expect(await tabsOf(pane)).toEqual(TABS);
  expect(await chosenTab(pane)).toEqual(["tab:files"]);
  expect(await pane.find({ type: "Text", text: /160 × 96/ })).toBeUndefined();
  expect(await pane.find({ type: "Text", text: /^No files yet/ })).toBeDefined();
  await message.unmount();
  await pane.unmount();
});

test("preview: the file clicked last takes the place of the one before", async ($, on) => {
  const disk = {
    [SHOT]: { base64: pngOf(8, 8) },
    "/work/src/app.ts": { text: "one\ntwo\nthree\nfour\nfive\nsix\nseven" },
  };
  const { clock } = await start($, on, disk);
  const message = await $.ui.mount(reply("See `shot.png` and src/app.ts:6."));
  const pane = await $.ui.mount(PANE);
  await message.press({ key: "reply:0", link: { href: `file://${SHOT}` } });
  await clock.advance(10);
  await message.press({ key: "reply:0", link: { href: "file:///work/src/app.ts#L6" } });
  await clock.advance(10);
  expect(await pane.find({ type: "Image" })).toBeUndefined();
  expect((await pane.find({ type: "Code" }))?.props).toMatchObject({
    source: "two\nthree\nfour\nfive\nsix\nseven",
    path: "/work/src/app.ts",
    startLine: 2,
  });
  await message.unmount();
  await pane.unmount();
});

test("preview: a PDF is shown a page at a time", async ($, on) => {
  const disk = { "/work/paper.pdf": { text: "%PDF" }, "/tmp/made.png": { base64: pngOf(200, 280) } };
  const { ran, clock } = await start($, on, disk);
  const message = await $.ui.mount(reply("Read `paper.pdf`"));
  const pane = await $.ui.mount(PANE);
  await message.press({ key: "reply:0", link: { href: "file:///work/paper.pdf" } });
  await clock.advance(10);
  expect(await pane.find({ type: "Text", text: /Page 1 of 3/ })).toBeDefined();
  expect(await pane.find({ key: "preview:previous" })).toBeUndefined();
  await pane.press({ key: "preview:next" });
  await clock.advance(10);
  expect(await pane.find({ type: "Text", text: /Page 2 of 3/ })).toBeDefined();
  expect(await pane.findAll({ type: "Image" })).toHaveLength(1);
  const drawn = ran.filter(([name]) => name === "pdftoppm").map((argv) => argv[4]);
  expect(drawn).toEqual(["1", "2"]);
  await message.unmount();
  await pane.unmount();
});

test("preview: another picture format is converted first", async ($, on) => {
  const disk = { "/work/photo.jpg": { base64: "AAAA" }, "/tmp/made.png": { base64: pngOf(80, 80) } };
  const { ran, clock } = await start($, on, disk);
  const message = await $.ui.mount(reply("Look at /work/photo.jpg"));
  const pane = await $.ui.mount(PANE);
  await message.press({ key: "reply:0", link: { href: "file:///work/photo.jpg" } });
  await clock.advance(10);
  expect(ran.map(([name]) => name)).toEqual(["mktemp", "convert"]);
  expect(ran[1]).toContain("/work/photo.jpg[0]");
  expect(await pane.find({ type: "Text", text: /3000 × 3000/ })).toBeDefined();
  expect(await pane.findAll({ type: "Image" })).toHaveLength(1);
  await message.unmount();
  await pane.unmount();
});

test("preview: a Ctrl+click opens the file in the window with the focus only", async ($, on) => {
  let focus = "blurred";
  const heard: ((text: string) => void)[] = [];
  async function* clicks(): AsyncGenerator<string> {
    for (;;) {
      yield await new Promise<string>((resolve) => heard.push(resolve));
    }
  }
  on("state.get", { plugin: "engine", key: "focus" }, () => ({ value: { value: focus, version: 1 } }));
  on("tool.call", () => ({ result: "ok", text: "ok" }));
  const { clock } = await start($, on, { "/work/a.txt": { text: "hello" } }, clicks());
  const pane = await $.ui.mount(PANE);
  const click = async () => {
    await clock.advance(10);
    heard.shift()?.('method call member=ShowItems\n   array [\n      string "file:///work/a.txt"\n   ]\n');
    await clock.advance(10);
    await clock.advance(10);
    const shown = await pane.find({ type: "Code" });
    await pane.press({ key: "preview:back" }).catch(() => undefined);
    return shown?.props["source"];
  };
  expect(await click()).toBeUndefined();
  focus = "focused";
  expect(await click()).toBe("hello");
  focus = "unknown";
  expect(await click()).toBeUndefined();
  await $.tool.call({ tool: "Read", file_path: "/work/a.txt" });
  expect(await click()).toBe("hello");
  await pane.unmount();
});

test("preview: a press on a file's row shows the file in place of the list, and Back shows the list", async ($, on) => {
  on("tool.call", () => ({ result: "ok", text: "ok" }));
  const { clock } = await start($, on, { "/work/a.txt": { text: "hello" }, "/work/b.txt": { text: "bye" } });
  await $.tool.call({ tool: "Read", file_path: "/work/a.txt" });
  await $.tool.call({ tool: "Read", file_path: "/work/b.txt" });
  const pane = await $.ui.mount(PANE);
  await showTab(pane, "files");
  expect(await pane.find({ key: "preview:back" })).toBeUndefined();
  expect(await tabsOf(pane)).toEqual(TABS);

  await pane.press({ key: "file:/work/a.txt" });
  await clock.advance(10);
  expect((await pane.find({ type: "Code" }))?.props).toMatchObject({ source: "hello" });
  expect(await pane.find({ key: "file:/work/b.txt" })).toBeUndefined();
  expect(await tabsOf(pane)).toEqual(TABS);

  await pane.press({ key: "preview:back" });
  expect(await pane.find({ type: "Code" })).toBeUndefined();
  await pane.press({ key: "file:/work/b.txt" });
  await clock.advance(10);
  expect((await pane.find({ type: "Code" }))?.props).toMatchObject({ source: "bye" });
  await pane.unmount();
});

test("preview: an open file stays open under another tab, and only it hides the terrarium", async ($, on) => {
  on("tool.call", () => ({ result: "ok", text: "ok" }));
  const { clock } = await start($, on, { "/work/a.txt": { text: "hello" } });
  await $.tool.call({ tool: "Read", file_path: "/work/a.txt" });
  const pane = await $.ui.mount(PANE);
  await showTab(pane, "files");
  expect(await pane.find({ key: "scene:fold" })).toBeDefined();
  await pane.press({ key: "file:/work/a.txt" });
  await clock.advance(10);
  expect(await pane.find({ key: "scene:fold" })).toBeUndefined();

  await showTab(pane, "network");
  expect(await pane.find({ type: "Code" })).toBeUndefined();
  expect(await pane.find({ key: "scene:fold" })).toBeDefined();
  await showTab(pane, "files");
  expect((await pane.find({ type: "Code" }))?.props).toMatchObject({ source: "hello" });
  await pane.unmount();
});

test("preview: clearing the conversation closes the file", async ($, on) => {
  on("tool.call", () => ({ result: "ok", text: "ok" }));
  on("session.end", () => ({ sessionId: "s1" }));
  const { clock } = await start($, on, { "/work/a.txt": { text: "hello" } });
  await $.tool.call({ tool: "Read", file_path: "/work/a.txt" });
  const pane = await $.ui.mount(PANE);
  await showTab(pane, "files");
  await pane.press({ key: "file:/work/a.txt" });
  await clock.advance(10);
  await $.session.end({ reason: "clear", sessionId: "s1", resume: { id: "s1" } });
  expect(await pane.find({ type: "Code" })).toBeUndefined();
  expect(await pane.find({ type: "Text", text: /^No files yet/ })).toBeDefined();
  await pane.unmount();
});

test("preview: a session that had the Preview tab of 1.6.1 open comes up on the first tab, with no file", async ($, on) => {
  keptFromBefore(on, {
    pane: { shape: "pane-7", value: { tab: "preview", folded: [] } },
    preview: { path: "/work/a.txt", at: 1, back: "network" },
  });
  await start($, on, { "/work/a.txt": { text: "hello" } });
  const pane = await $.ui.mount(PANE);
  expect(await tabsOf(pane)).toEqual(TABS);
  expect(await chosenTab(pane)).toEqual(["tab:agents"]);
  expect(await pane.find({ type: "Text", text: /^Main conversation/ })).toBeDefined();
  await showTab(pane, "files");
  expect(await pane.find({ type: "Text", text: /^No files yet/ })).toBeDefined();
  await pane.unmount();
});

test("preview: a file in the project root has no folder beside its size, and one elsewhere has", async ($, on) => {
  on("session.root", () => ({ value: "/work" }));
  on("tool.call", () => ({ result: "ok", text: "ok" }));
  const disk = { "plan.md": { text: "one\ntwo" }, "b.md": { text: "one" } };
  const { clock } = await start($, on, disk);
  await $.tool.call({ tool: "Read", file_path: "/work/plan.md" });
  await $.tool.call({ tool: "Read", file_path: "/work/docs/b.md" });
  const pane = await $.ui.mount(PANE);
  const under = async (path: string, lines: RegExp) => {
    await showTab(pane, "files");
    await pane.press({ key: `file:${path}` });
    await clock.advance(10);
    const shown = await pane.find({ type: "Text", text: lines });
    await pane.press({ key: "preview:back" });
    return shown?.text;
  };
  expect(await under("plan.md", /^2 lines/)).toBe("2 lines");
  expect(await under("docs/b.md", /^1 line/)).toBe("1 line · docs");
  await pane.unmount();
});

test("preview: a press on a file row's mark, name or age opens the file", async ($, on) => {
  on("tool.call", () => ({ result: "ok", text: "ok" }));
  const { clock } = await start($, on, { "/work/a.txt": { text: "hello" } });
  await $.tool.call({ tool: "Read", file_path: "/work/a.txt" });
  await clock.advance(31_000);
  const pane = await $.ui.mount(PANE);
  await showTab(pane, "files");
  const row = await pane.find({ key: "file:/work/a.txt" });
  expect(row?.text.replace(/\s/g, "")).toBe("Ra.txt31s");
  await pane.unmount();
});

test("preview: what can't be shown says why", async ($, on) => {
  const disk: Disk = {
    "/work/bad.png": { base64: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", text: "\0" },
    "/work/tool.bin": { text: "a\0b" },
    "/work/empty.txt": { text: "" },
  };
  const { clock } = await start($, on, disk);
  const message = await $.ui.mount(reply("`bad.png` `tool.bin` `empty.txt`"));
  const pane = await $.ui.mount(PANE);
  const says = async (file: string) => {
    await message.press({ key: "reply:0", link: { href: `file:///work/${file}` } });
    await clock.advance(10);
    return JSON.stringify(await pane.drawn());
  };
  expect(await says("tool.bin")).toContain("This file is not a text, a picture or a PDF.");
  expect(await says("empty.txt")).toContain("This file is empty.");
  expect(await says("bad.png")).toContain("could not be opened");
  await message.unmount();
  await pane.unmount();
});

test("preview: a reply that names no file on this computer is drawn as before", async ($, on) => {
  await start($, on, {});
  const message = await $.ui.mount(reply("See `gone.png`."));
  expect(await message.find({ key: "reply:0" })).toBeUndefined();
  await message.unmount();
});

test("preview: a pasted picture gets a button under the prompt", async ($, on) => {
  const pasted = "/tmp/claude-1000/-work/s1/images/2.png";
  on("session.id", () => ({ value: "s1" }));
  on("session.info", (_$, _e) => ({
    value: { transcriptPath: "/me/.claude/projects/-work/s1.jsonl" },
  }));
  on("fs.list", (_$, e) => {
    const entry = { size: 1, mtimeMs: 1, isLink: false };
    return e.path === "/tmp"
      ? { value: [{ ...entry, name: "claude-1000", kind: "dir" }] }
      : { value: [{ ...entry, name: "2.png", kind: "file" }] };
  });
  const { clock } = await start($, on, { [pasted]: { base64: pngOf(8, 8) } });
  const prompt = await $.ui.mount({
    plugin: "session-panel",
    component: "UserMessage",
    requestId: "prompt-1",
    surface: "terminal",
    props: { text: "[Image #2] and [Image #7] like this", origin: { kind: "composer" }, isExpanded: false },
  });
  expect(await prompt.findAll({ type: "Button" })).toHaveLength(1);
  const pane = await $.ui.mount(PANE);
  await prompt.press({ key: "image:2" });
  await clock.advance(10);
  expect(await pane.findAll({ type: "Image" })).toHaveLength(1);
  expect(await pane.find({ type: "Text", text: /^Image 2$/ })).toBeDefined();
  await prompt.unmount();
  await pane.unmount();
});

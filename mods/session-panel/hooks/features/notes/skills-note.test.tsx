import type { On } from "claude-code";
import { expect, mock, test } from "claude-code/testing";
import type { Engine } from "claude-code/testing";

import { drawnText, keptFromBefore, paneOf, showTab, tabRow } from "../../../tests/support";

const TOOL = "mcp__session-panel__notes";

const PANE = { ...paneOf(60, 40), surface: "vscode" } as const;

const CSV = { kind: "assumed", note: "the export stays CSV only" };

const OLDER = "Remember to update the skills plugin: 0.100.2 here, 0.107.2 in the library";

const NEWER = "Remember to update the skills plugin: 0.100.2 here, 0.108.0 in the library";

/** What a session of an earlier day kept: the mod's own note of 0.107.2, between two that Claude wrote. */
const KEPT = [
  { number: 1, ...CSV },
  {
    number: 2,
    kind: "remember",
    note: "update the skills plugin: 0.100.2 here, 0.107.2 in the library",
    versions: "0.100.2 0.107.2",
  },
  { number: 3, kind: "remember", note: "update the skills plugin: 0.100.2 here, 0.107.2 in the library" },
];

/** The two files: the version in each, or `null` where the file is not there. */
type Versions = { library: string | null; installed: string | null };

/** A computer with invented versions of both files. The test kit has no disk of its own, so nothing else can be read. */
function computer(on: On, versions: Versions, env: Readonly<Record<string, string>> = { CLAUDE_CONFIG_DIR: "/conf" }) {
  const reads: string[] = [];
  const now = { ...versions, record: undefined as string | undefined };
  on("env.get", (_$, e) => ({ value: env[e.name] }));
  on("fs.stat", (_$, e) => {
    if (now.library === null || !e.path.endsWith("/.claude-plugin/plugin.json")) {
      throw new Error("ENOENT");
    }
    return { value: { kind: "file", size: 50, mtimeMs: 1, isLink: false } };
  });
  on("fs.read", (_$, e) => {
    reads.push(e.path);
    const isLibrary = e.path.endsWith("/.claude-plugin/plugin.json");
    const version = isLibrary ? now.library : now.installed;
    if (version === null || !(isLibrary || e.path.endsWith("/plugins/installed_plugins.json"))) {
      throw new Error("ENOENT");
    }
    const manifest = { name: "personal-skills", version };
    const record = { version: 2, plugins: { "personal-skills@some-marketplace": [{ scope: "user", version }] } };
    return { value: isLibrary ? JSON.stringify(manifest) : (now.record ?? JSON.stringify(record)) };
  });
  on("session.start", (_$, e) => ({ cwd: e.cwd }));
  on("command.register", (_$, e) => ({ value: { command: e.name } }));
  on("tool.register", (_$, e) => ({ value: { tool: `mcp__session-panel__${e.name}` } }));
  mock.clock(on, { now: 1_000_000 });
  mock.store(on, {});
  return { reads, now };
}

/** A start of the session, or of its code after `/reload-plugins`. */
async function start($: Engine) {
  await $.session.start({ cwd: "/", surface: "vscode", isInteractive: true });
}

/** The tool's answer: every note on the list, the newest first. */
async function listed($: Engine, sent: { add?: unknown; done?: unknown } = {}): Promise<string[]> {
  const answer = (await $.tool.call({ tool: TOOL, ...sent } as never)) as { text?: string };
  return (answer.text ?? "").split("\n");
}

async function badge($: Engine): Promise<string | undefined> {
  const ui = await $.ui.mount(PANE);
  const { labels } = await tabRow(ui);
  await ui.unmount();
  return labels.at(-1);
}

test("skills note: an older installed version leaves one note with both versions, and the tab counts it", async ($, on) => {
  computer(on, { library: "0.107.2", installed: "0.100.2" });
  expect(await badge($)).toBe("✎");
  await start($);
  expect(await badge($)).toBe("✎ 1");
  const ui = await $.ui.mount(PANE);
  await showTab(ui, "notes");
  expect(drawnText(await ui.drawn()).replace(/\s+/g, " ")).toContain(OLDER);
  await ui.unmount();
  // Claude's next note has the next number, and another start adds nothing.
  await listed($, { add: [CSV] });
  await start($);
  expect(await listed($)).toEqual(["Notes: 2", "2. Assumed the export stays CSV only", `1. ${OLDER}`]);
});

test("skills note: the record is in the config folder, or in .claude at home", async ($, on) => {
  const { reads } = computer(on, { library: "0.107.2", installed: "0.100.2" }, { HOME: "/casa" });
  await start($);
  expect(reads.at(-1)).toBe("/casa/.claude/plugins/installed_plugins.json");
  expect(await listed($)).toEqual(["Notes: 1", `1. ${OLDER}`]);
});

test("skills note: once the person took it off, it stays off until the library moves on", async ($, on) => {
  const { now } = computer(on, { library: "0.107.2", installed: "0.100.2" });
  await start($);
  const ui = await $.ui.mount(PANE);
  await showTab(ui, "notes");
  await ui.press({ key: "note-off:1" });
  await ui.unmount();
  await start($);
  expect(await listed($)).toEqual(["Notes: 0"]);
  now.library = "0.108.0";
  await start($);
  expect(await listed($)).toEqual(["Notes: 1", `2. ${NEWER}`]);
});

test("skills note: it stays off as well once Claude took it off, whatever is taken off after it", async ($, on) => {
  const { now } = computer(on, { library: "0.107.2", installed: "0.100.2" });
  await start($);
  expect(await listed($, { add: [CSV], done: [1] })).toEqual(["Added 2. On the list: 2."]);
  now.library = "0.108.0";
  await start($);
  await listed($, { done: [3] });
  await start($);
  expect(await listed($)).toEqual(["Notes: 1", "2. Assumed the export stays CSV only"]);
  now.library = "0.107.2";
  await start($);
  expect(await listed($)).toEqual(["Notes: 1", "2. Assumed the export stays CSV only"]);
});

test("skills note: Claude's notes that are taken off keep nothing back", async ($, on) => {
  computer(on, { library: "0.107.2", installed: "0.100.2" });
  await listed($, { add: [CSV, CSV] });
  await listed($, { done: [1, 2] });
  await start($);
  expect(await listed($)).toEqual(["Notes: 1", `3. ${OLDER}`]);
});

test("skills note: a newer library puts one new note in the place of the old one", async ($, on) => {
  computer(on, { library: "0.108.0", installed: "0.100.2" });
  keptFromBefore(on, { notes: { shape: "notes-1", value: { items: KEPT, lastNumber: 3 } } });
  await start($);
  expect(await listed($)).toEqual(["Notes: 3", `4. ${NEWER}`, `3. ${OLDER}`, "1. Assumed the export stays CSV only"]);
});

test("skills note: with level versions the mod's own note goes, and Claude's stay, one with the same words too", async ($, on) => {
  computer(on, { library: "0.107.2", installed: "0.107.2" });
  keptFromBefore(on, { notes: { shape: "notes-1", value: { items: KEPT, lastNumber: 3 } } });
  await start($);
  expect(await listed($)).toEqual(["Notes: 2", `3. ${OLDER}`, "1. Assumed the export stays CSV only"]);
});

test("skills note: a mod with no library beside it leaves none, and reads neither file", async ($, on) => {
  const { reads } = computer(on, { library: null, installed: "0.100.2" });
  await start($);
  expect(await listed($)).toEqual(["Notes: 0"]);
  expect(reads).toEqual([]);
});

test("skills note: with a record that is missing, broken or without the skills there is none", async ($, on) => {
  const { now } = computer(on, { library: "0.107.2", installed: null });
  await start($);
  now.installed = "0.100.2";
  for (const record of ["{ half a rec", '{"version":2,"plugins":{}}']) {
    now.record = record;
    await start($);
  }
  expect(await listed($)).toEqual(["Notes: 0"]);
  // The same computer with a whole record does get one.
  now.record = undefined;
  await start($);
  expect(await listed($)).toEqual(["Notes: 1", `1. ${OLDER}`]);
});

test("skills note: a full list stays as it is", async ($, on) => {
  computer(on, { library: "0.107.2", installed: "0.100.2" });
  for (const count of [3, 3, 3]) {
    await listed($, { add: Array.from({ length: count }, () => CSV) });
  }
  await start($);
  const notes = await listed($);
  expect(notes[0]).toBe("Notes: 9");
  expect(notes.join("\n")).not.toContain("skills plugin");
});

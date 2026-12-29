import type { EngineInterface } from "claude-code";

import type { NoteList } from "../../../types";
import { mask } from "../../common/masking";
import type { SentNote } from "./note-words";
import { changeNotes, readNotes, readTakenOff } from "./notes.repository";
import { COUNT_LIMIT, changed } from "./notes.service";
import type { VersionsBehind } from "./skills-behind";
import { libraryVersion, versionsBehind } from "./skills-behind";

/**
 * Leaves a note when the skills that Claude Code runs are older than the library this mod is part of, and takes the
 * mod's own note off when they are not. Reads two small files, once a start.
 */
export async function noteOldSkills($: EngineInterface): Promise<void> {
  const behind = await skillsBehind($).catch(() => null);
  const note = behind === null ? null : await wantedNote($, behind);
  const { items } = await readNotes($);
  if (note !== null || items.some(isOwn)) {
    await changeNotes($, (list) => withOwnNote(list, note));
  }
}

/** Nothing where the mod doesn't run from the library, and where a file can't be read. */
async function skillsBehind($: EngineInterface): Promise<VersionsBehind | null> {
  const manifest = `${$.plugin.root}/../../.claude-plugin/plugin.json`;
  const isThere = (await $.fs.stat(manifest).catch(() => null)) !== null;
  const library = isThere ? libraryVersion(await $.fs.read(manifest)) : undefined;
  if (library === undefined) {
    return null;
  }
  const home = (await $.env.get("HOME")) ?? "";
  const folder = (await $.env.get("CLAUDE_CONFIG_DIR")) ?? `${home}/.claude`;
  return versionsBehind(library, await $.fs.read(`${folder}/plugins/installed_plugins.json`));
}

/** Nothing once somebody took the note of these two versions off, in any session. */
async function wantedNote($: EngineInterface, { installed, library }: VersionsBehind): Promise<SentNote | null> {
  const versions = `${installed} ${library}`;
  if ((await readTakenOff($)).includes(versions)) {
    return null;
  }
  const note = mask(`update the skills plugin: ${installed} here, ${library} in the library`);
  return { kind: "remember", note, versions };
}

/** The list with this note as the mod's only one. A list that is full of Claude's notes stays as it is. */
function withOwnNote(list: NoteList, note: SentNote | null): NoteList {
  if (note !== null && list.items.some(({ versions }) => versions === note.versions)) {
    return list;
  }
  const done = list.items.filter(isOwn).map(({ number }) => number);
  const hasRoom = list.items.length - done.length < COUNT_LIMIT;
  return changed(list, { add: note !== null && hasRoom ? [note] : [], done });
}

function isOwn({ versions }: SentNote): boolean {
  return versions !== undefined;
}

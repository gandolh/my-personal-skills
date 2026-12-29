import type { EngineInterface } from "claude-code";
import { atom, read, update } from "claude-code";

import type { KeptNote, NoteList } from "../../../types";
import { isNoteKind } from "./note-words";

/** Every session of the computer shares it. */
const TAKEN_OFF_KEY = "skill-versions-taken-off";

const TAKEN_OFF_LIMIT = 20;

const NONE: NoteList = { items: [], lastNumber: 0 };

const notes = atom({ plugin: "session-panel", key: "notes" } as const, NONE, { shape: "notes-1" });

export async function readNotes($: EngineInterface): Promise<NoteList> {
  return checked(await read($, notes));
}

export async function changeNotes($: EngineInterface, change: (list: NoteList) => NoteList): Promise<NoteList> {
  return update($, notes, (list) => change(checked(list)), {
    lasts: "transcript",
  });
}

/** The versions whose note somebody took off, so that no session writes it again. */
export async function readTakenOff($: EngineInterface): Promise<readonly unknown[]> {
  const kept = await $.store.get(TAKEN_OFF_KEY);
  return Array.isArray(kept) ? kept : [];
}

export async function keepTakenOff($: EngineInterface, versions: string): Promise<void> {
  const others = (await readTakenOff($)).filter((kept) => kept !== versions);
  await $.store.set(TAKEN_OFF_KEY, [...others, versions].slice(-TAKEN_OFF_LIMIT));
}

function checked(list: NoteList): NoteList {
  if (!Array.isArray(list.items) || !Number.isInteger(list.lastNumber)) {
    return NONE;
  }
  return { ...list, items: list.items.filter(isNote) };
}

function isNote(item: KeptNote): boolean {
  return Number.isInteger(item.number) && isNoteKind(item.kind) && typeof item.note === "string";
}

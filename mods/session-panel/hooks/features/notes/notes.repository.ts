import type { EngineInterface } from "claude-code";
import { atom, read, update } from "claude-code";

import type { KeptNote, NoteList } from "../../../types";
import { isNoteKind } from "./note-words";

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

function checked(list: NoteList): NoteList {
  if (!Array.isArray(list.items) || !Number.isInteger(list.lastNumber)) {
    return NONE;
  }
  return { ...list, items: list.items.filter(isNote) };
}

function isNote(item: KeptNote): boolean {
  return Number.isInteger(item.number) && isNoteKind(item.kind) && typeof item.note === "string";
}

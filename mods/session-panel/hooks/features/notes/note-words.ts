import type { KeptNote, NoteKind } from "../../../types";
import { mask } from "../../common/masking";

/** A note as Claude sent it, before it has a number. */
export type SentNote = Omit<KeptNote, "number">;

/** What the pane writes before a note, so that the two read as one sentence. */
const KIND_WORDS: Readonly<Record<NoteKind, string>> = {
  assumed: "Assumed",
  think: "Think about",
  refine: "Refine",
  remember: "Remember",
};

export const NOTE_KINDS = Object.keys(KIND_WORDS);

export function isNoteKind(value: unknown): value is NoteKind {
  return typeof value === "string" && NOTE_KINDS.includes(value);
}

export function wordsOf({ kind }: SentNote): string {
  return KIND_WORDS[kind];
}

export function sentenceOf(note: SentNote): string {
  return `${wordsOf(note)} ${note.note}`;
}

/** One item of `add`, on one line and masked. Nothing when it has no kind the pane can write, or no text. */
export function sentNote(item: unknown): SentNote | null {
  const { kind, note }: Readonly<Record<string, unknown>> = { ...Object(item) };
  const text = typeof note === "string" ? mask(note.replace(/\s+/g, " ").trim()) : "";
  return isNoteKind(kind) && text !== "" ? { kind, note: text } : null;
}

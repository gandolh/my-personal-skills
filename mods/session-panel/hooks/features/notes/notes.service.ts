import type { EngineInterface, ToolCallResult } from "claude-code";

import type { KeptNote, NoteList } from "../../../types";
import type { SentNote } from "./note-words";
import { NOTE_KINDS, sentNote, sentenceOf } from "./note-words";
import { changeNotes, keepTakenOff, readNotes } from "./notes.repository";

/** What a call asks for. The numbers come off first, so they make room for the new notes. */
type Change = { add: readonly SentNote[]; done: readonly unknown[] };

const NOTE_LIMIT = 80;

const ADD_LIMIT = 3;

export const COUNT_LIMIT = 9;

const DESCRIPTION = `Call this when something comes up that the user should know or come back to, and that is lost once your reply has scrolled away. It adds a short note to the Notes tab of a pane beside the chat.

Four kinds. \`assumed\`: you chose something in the user's place, and another choice would change the result. \`think\`: something to think through that blocks nothing now. \`refine\`: an idea that is still rough. \`remember\`: something the user means to do, or should do, later.

Not a note: a status, what you did, a finding with nothing to act on, anything you can settle yourself, or a decision you wait for (that is an open question). Most replies add none.

The pane writes "Assumed", "Think about", "Refine" or "Remember to", then \`note\`: "Assumed the export stays CSV only", "Think about what happens to a deleted user's drafts", "Remember to check the price list". So \`note\` starts in lower case, without those words. About 12 words, for someone who has forgotten the details. No file paths, ids or jargon.

Put the numbers of notes that are dealt with or no longer matter in \`done\`. The user takes notes off too: the answer names the numbers still on the list. Call it with nothing to read the notes.`;

export async function offerNotes($: EngineInterface): Promise<void> {
  await $.tool.register({
    name: "notes",
    title: "Notes",
    description: DESCRIPTION,
    isDeferred: false,
    inputSchema: {
      type: "object",
      properties: {
        add: {
          type: "array",
          maxItems: ADD_LIMIT,
          items: {
            type: "object",
            properties: {
              kind: { type: "string", enum: NOTE_KINDS },
              note: { type: "string", maxLength: NOTE_LIMIT },
            },
            required: ["kind", "note"],
          },
        },
        done: { type: "array", items: { type: "integer" } },
      },
    },
  });
}

export async function countNotes($: EngineInterface): Promise<number> {
  return (await readNotes($)).items.length;
}

export async function answerNotesCall(
  $: EngineInterface,
  { add = [], done = [] }: Readonly<Record<string, unknown>>,
): Promise<ToolCallResult> {
  const change = parseChange(add, done);
  if (typeof change === "string") {
    return { deny: change };
  }
  if (change.add.length + change.done.length === 0) {
    const { items } = await readNotes($);
    return answer([`Notes: ${items.length}`, ...linesOf(items)].join("\n"));
  }
  let refusal = "";
  let takenOff: readonly KeptNote[] = [];
  const list = await changeNotes($, (before) => {
    refusal = noRoomText(before, change);
    takenOff = before.items.filter(({ number }) => change.done.includes(number));
    return refusal === "" ? changed(before, change) : before;
  });
  if (refusal !== "") {
    return { deny: refusal };
  }
  await rememberTakenOff($, takenOff);
  return answer(changeText(list, change.add.length));
}

/** The person takes a note off. Claude sees it in the numbers of the tool's next answer. */
export async function takeOff($: EngineInterface, item: KeptNote): Promise<void> {
  await changeNotes($, (list) => changed(list, { add: [], done: [item.number] }));
  await rememberTakenOff($, [item]);
}

export async function startReply($: EngineInterface, { number }: KeptNote): Promise<void> {
  const { text } = await $.prompt.read();
  const gap = text === "" || /\s$/.test(text) ? "" : " ";
  await $.prompt.fill({ text: `${gap}Note ${number}: `, mode: "append" });
}

export function newestFirst(items: readonly KeptNote[]): KeptNote[] {
  return [...items].reverse();
}

/** The mod's own note doesn't come back once it was taken off, in this session or another one. */
async function rememberTakenOff($: EngineInterface, items: readonly KeptNote[]): Promise<void> {
  const versions = items.find((item) => item.versions !== undefined)?.versions;
  if (versions !== undefined) {
    await keepTakenOff($, versions).catch(() => undefined);
  }
}

export function changed({ items, lastNumber }: NoteList, { add, done }: Change): NoteList {
  const added = add.map((note, index) => ({ ...note, number: lastNumber + index + 1 }));
  return {
    items: [...items.filter(({ number }) => !done.includes(number)), ...added],
    lastNumber: lastNumber + added.length,
  };
}

function parseChange(add: unknown, done: unknown): Change | string {
  if (!Array.isArray(add)) {
    return "add takes a list of notes.";
  }
  if (!Array.isArray(done)) {
    return "done takes a list of numbers.";
  }
  if (add.length > ADD_LIMIT) {
    return "add takes three notes at most.";
  }
  const notes = add.map(sentNote).filter((note) => note !== null);
  if (notes.length < add.length) {
    return `Each note needs a kind (${NOTE_KINDS.join(", ")}) and a note.`;
  }
  const long = notes.find(({ note }) => note.length > NOTE_LIMIT);
  if (long !== undefined) {
    return `Shorten this note to ${NOTE_LIMIT} characters: "${long.note}"`;
  }
  return { add: notes, done };
}

/** Says how many notes have to come off, with the list to choose them from; empty when the new ones fit. */
function noRoomText(before: NoteList, change: Change): string {
  if (change.add.length === 0 || changed(before, change).items.length <= COUNT_LIMIT) {
    return "";
  }
  const { items } = before;
  const lead = items.length === COUNT_LIMIT ? "Nine notes are on the list." : "Nine notes fit on the list.";
  const extra = items.length + change.add.length - COUNT_LIMIT;
  return [`${lead} Take ${extra === 1 ? "one" : extra} off with done first:`, ...linesOf(items)].join("\n");
}

function linesOf(items: readonly KeptNote[]): string[] {
  return newestFirst(items).map((item) => `${item.number}. ${sentenceOf(item)}`);
}

/** Which numbers the new notes got, and which ones are on the list now. */
function changeText({ items }: NoteList, addedCount: number): string {
  if (items.length === 0) {
    return "No notes.";
  }
  const numbers = items.map(({ number }) => number);
  const added = addedCount === 0 ? "" : `Added ${numbers.slice(-addedCount).join(" ")}. `;
  return `${added}On the list: ${numbers.join(" ")}.`;
}

function answer(text: string): ToolCallResult {
  return { result: text, text };
}

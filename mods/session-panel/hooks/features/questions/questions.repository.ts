import type { EngineInterface } from "claude-code";
import { atom, read, update } from "claude-code";

import type { OpenQuestion, QuestionList } from "../../../types";

const NONE: QuestionList = { items: [], lastNumber: 0 };

const questions = atom({ plugin: "session-panel", key: "questions" } as const, NONE, { shape: "questions-1" });

export async function readQuestions($: EngineInterface): Promise<QuestionList> {
  return checked(await read($, questions));
}

export async function changeQuestions(
  $: EngineInterface,
  change: (list: QuestionList) => QuestionList,
): Promise<QuestionList> {
  return update($, questions, (list) => change(checked(list)), {
    lasts: "transcript",
  });
}

function checked(list: QuestionList): QuestionList {
  if (!Array.isArray(list.items) || !Number.isInteger(list.lastNumber)) {
    return NONE;
  }
  return { ...list, items: list.items.filter(isQuestion) };
}

function isQuestion(item: OpenQuestion): boolean {
  return Number.isInteger(item.number) && typeof item.question === "string" && typeof item.suggestion === "string";
}

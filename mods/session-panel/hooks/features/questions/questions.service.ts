import type { EngineInterface, ToolCallResult } from "claude-code";

import type { OpenQuestion, QuestionList } from "../../../types";
import { mask } from "../../common/masking";
import { changeQuestions, readQuestions } from "./questions.repository";

type SentQuestion = {
  number: number | undefined;
  question: string;
  suggestion: string;
};

const QUESTION_LIMIT = 140;

const SUGGESTION_LIMIT = 100;

const COUNT_LIMIT = 12;

const DESCRIPTION = `Call this before every reply that asks the user something or leaves a choice to them, however small. It fills the Questions tab of a pane beside the chat, where the user looks up what you are waiting for, often long after your reply has scrolled away. A question that is only in the reply gets lost.

Call it again as soon as an item is answered, settled or no longer matters, with an empty list when none is left.

An item is a decision that only the user can make and that you wait for. A status, a finding, an optional extra or a question you can settle yourself is not one.

Write each item for someone who has forgotten the details: one plain question of about 15 words that names the thing and can be answered with yes, no or a choice. No file paths, ids or jargon. \`suggestion\` says what you would pick, in a few words.

Send the whole list each time, because it replaces the old one. Give an item that stays its \`number\` again: the user asks about an item by its number. Leave out \`questions\` to read the list. Still ask in your reply too.`;

export async function offerQuestions($: EngineInterface): Promise<void> {
  await $.tool.register({
    name: "open_questions",
    title: "Open questions",
    description: DESCRIPTION,
    isDeferred: false,
    inputSchema: {
      type: "object",
      properties: {
        questions: {
          type: "array",
          maxItems: COUNT_LIMIT,
          description: "Every decision still open, the most pressing first",
          items: {
            type: "object",
            properties: {
              question: { type: "string", maxLength: QUESTION_LIMIT },
              suggestion: { type: "string", maxLength: SUGGESTION_LIMIT },
              number: {
                type: "integer",
                description: "Its number, when it is already on the list",
              },
            },
            required: ["question"],
          },
        },
      },
    },
  });
}

export async function countQuestions($: EngineInterface): Promise<number> {
  return (await readQuestions($)).items.length;
}

export async function answerQuestionsCall($: EngineInterface, sent: unknown): Promise<ToolCallResult> {
  if (sent === undefined) {
    return listed(await readQuestions($));
  }
  const parsed = parseSent(sent);
  if (typeof parsed === "string") {
    return { deny: parsed };
  }
  return listed(await changeQuestions($, (list) => numbered(list, parsed)));
}

export async function startReply($: EngineInterface, item: OpenQuestion): Promise<void> {
  const draft = await $.prompt.read();
  await $.prompt.fill({
    text: `${gapAfter(draft.text)}Question ${item.number}: `,
    mode: "append",
  });
}

export function numbered(list: QuestionList, sent: readonly SentQuestion[]): QuestionList {
  const used = new Set<number>();
  let lastNumber = list.lastNumber;
  const items = sent.map((item) => {
    const known = knownNumber(list, item, used);
    if (known === undefined) {
      lastNumber += 1;
    }
    const number = known ?? lastNumber;
    used.add(number);
    return { number, question: item.question, suggestion: item.suggestion };
  });
  return { items, lastNumber };
}

function knownNumber(list: QuestionList, sent: SentQuestion, used: ReadonlySet<number>): number | undefined {
  const free = list.items.filter((item) => !used.has(item.number));
  const known =
    free.find((item) => item.number === sent.number) ?? free.find((item) => item.question === sent.question);
  return known?.number;
}

function parseSent(sent: unknown): readonly SentQuestion[] | string {
  if (!Array.isArray(sent)) {
    return "`questions` must be a list.";
  }
  if (sent.length > COUNT_LIMIT) {
    return `Send at most ${COUNT_LIMIT} questions: keep the ones that block you.`;
  }
  const parsed: SentQuestion[] = [];
  for (const item of sent) {
    const one = parseItem(item);
    if (typeof one === "string") {
      return one;
    }
    parsed.push(one);
  }
  return parsed;
}

function parseItem(item: unknown): SentQuestion | string {
  const fields: Readonly<Record<string, unknown>> = { ...Object(item) };
  const question = oneLine(fields.question);
  const suggestion = oneLine(fields.suggestion);
  if (question === "") {
    return "Each item needs a `question`.";
  }
  if (question.length > QUESTION_LIMIT) {
    return `Shorten this question to ${QUESTION_LIMIT} characters: "${question}"`;
  }
  if (suggestion.length > SUGGESTION_LIMIT) {
    return `Shorten this suggestion to ${SUGGESTION_LIMIT} characters: "${suggestion}"`;
  }
  return { number: wholeNumber(fields.number), question, suggestion };
}

function oneLine(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }
  return mask(value.replace(/\s+/g, " ").trim());
}

function wholeNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isInteger(value)) {
    return value;
  }
  return undefined;
}

function listed(list: QuestionList): ToolCallResult {
  const text = [
    `Open questions: ${list.items.length}`,
    ...list.items.map((item) => `${item.number}. ${item.question}`),
  ].join("\n");
  return { result: text, text };
}

function gapAfter(draft: string): string {
  if (draft === "" || /\s$/.test(draft)) {
    return "";
  }
  return " ";
}

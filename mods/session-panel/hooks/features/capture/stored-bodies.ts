import type { StoredBody } from "../../../types";
import { mask } from "../../common/masking";

export const BODY_LIMIT_BYTES = 64 * 1024;

const BODIES_PER_ENDPOINT = 2;

const encoder = new TextEncoder();

const byteLength = (text: string) => encoder.encode(text).length;

/** Cuts a text to at most `limit` UTF-8 bytes, on a character boundary. */
export const cutToBytes = (text: string, limit = BODY_LIMIT_BYTES): { text: string; isCut: boolean } => {
  if (byteLength(text) <= limit) return { text, isCut: false };
  let low = 0;
  let high = text.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (byteLength(text.slice(0, mid)) <= limit) low = mid;
    else high = mid - 1;
  }
  // Do not end on half of a surrogate pair.
  const end = /[\uD800-\uDBFF]/.test(text[low - 1] ?? "") ? low - 1 : low;
  return { text: text.slice(0, end), isCut: true };
};

/** Masks, then cuts: a cut first could split a token and leave half of it unmasked. */
export const toStoredBody = (callId: string, at: number, raw: string): StoredBody => {
  const masked = mask(raw);
  const { text, isCut } = cutToBytes(fitJson(masked));
  return { callId, at, text, bytes: byteLength(masked), isCut };
};

/** Lays JSON over the limit out one field per line, so the cut body still diffs field by field. */
const fitJson = (text: string): string => {
  if (byteLength(text) <= BODY_LIMIT_BYTES || !/^\s*[[{]/.test(text)) {
    return text;
  }
  try {
    return JSON.stringify(JSON.parse(text), null, 1);
  } catch {
    return text;
  }
};

/** Adds a body to an endpoint's list and keeps only the newest two. */
export const pushBody = (list: readonly StoredBody[] | undefined, body: StoredBody): StoredBody[] =>
  [...(list ?? []), body].sort((a, b) => a.at - b.at).slice(-BODIES_PER_ENDPOINT);

/** When the newest of an endpoint's stored bodies came back. */
export const newestBodyAt = (list: readonly StoredBody[]): number => list[list.length - 1]?.at ?? 0;

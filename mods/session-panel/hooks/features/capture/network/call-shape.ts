import type { CallKind } from "../../../../types";
import { cutWhole } from "../../../common/format";
import { mask } from "../../../common/masking";

/** What the pane needs to know about one call, before it runs. */
export type CallShape = {
  group: string;
  via: string;
  method: string;
  target: string;
  endpoint: string;
  kind: CallKind;
  /** The id argument of an MCP call, so the diff view can match writes to it. */
  subject: string;
};

const FNV_OFFSET = 0x811c9dc5;

const FNV_PRIME = 0x01000193;

/** Parses a URL that may lack its scheme (`localhost:3000/api`). */
export const parseUrl = (raw: string): URL | undefined => {
  if (!raw) return undefined;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `http://${raw}`;
  try {
    const url = new URL(withScheme);
    return url.host ? url : undefined;
  } catch {
    return undefined;
  }
};

const kindOfMethod = (method: string): CallKind => {
  const upper = method.toUpperCase();
  if (upper === "GET" || upper === "HEAD" || upper === "OPTIONS") return "R";
  return /^[A-Z]+$/.test(upper) ? "W" : "?";
};

export const kindOfVerb = (verb: string, verbs: { read: readonly string[]; write: readonly string[] }): CallKind => {
  const starts = (list: readonly string[]) => list.some((p) => verb === p || verb.startsWith(`${p}-`));
  if (starts(verbs.read)) return "R";
  if (starts(verbs.write)) return "W";
  return "?";
};

const shownPath = (url: URL): string => {
  const masked = parseUrl(mask(url.href));
  if (masked === undefined) {
    return url.pathname;
  }
  return masked.pathname;
};

export const urlShape = (via: string, method: string, url: URL): CallShape => {
  const path = `${url.pathname}${url.search}`;
  return {
    group: url.host,
    via,
    method,
    target: `${method} ${shownPath(url)}`,
    endpoint: `${method} ${url.host}${path}`,
    kind: kindOfMethod(method),
    subject: "",
  };
};

export function fingerprint(text: string): string {
  let hash = FNV_OFFSET;
  for (let at = 0; at < text.length; at += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(at), FNV_PRIME) >>> 0;
  }
  return `${hash.toString(16)}-${text.length}`;
}

export function cutKey(key: string, limit: number): string {
  if (key.length <= limit) {
    return key;
  }
  return `${cutWhole(key, limit)}#${fingerprint(key)}`;
}

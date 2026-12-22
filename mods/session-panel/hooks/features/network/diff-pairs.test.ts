import { expect, test } from "claude-code/testing";

import type { CallRecord, StoredBody } from "../../../types";
import { diffable, relatedEndpoint, writesBetween } from "./diff-pairs";

function call(id: string, target: string, startedAt: number): CallRecord {
  const [method = "", path = ""] = target.split(" ");
  return {
    id,
    agent: "",
    tool: "Bash",
    group: "h.example",
    via: "curl",
    method,
    target,
    endpoint: `${method} h.example${path}`,
    subject: "",
    kind: kindOf(method),
    isDone: true,
    isError: false,
    isDenied: false,
    summary: "",
    startedAt,
    endedAt: startedAt,
  };
}

function kindOf(method: string): CallRecord["kind"] {
  if (method === "GET") {
    return "R";
  }
  return "W";
}

function answer(callId: string, at: number): StoredBody {
  return { callId, at, text: "{}", bytes: 2, isCut: false };
}

function written(calls: readonly CallRecord[], before: string, after: string) {
  const probe = calls.find((item) => item.id === after);
  const pair = {
    before: answer(before, startOf(calls, before)),
    after: answer(after, startOf(calls, after)),
  };
  if (probe === undefined) {
    return [];
  }
  return writesBetween(calls, probe, pair).map((item) => item.id);
}

function startOf(calls: readonly CallRecord[], id: string): number {
  return calls.find((item) => item.id === id)?.startedAt ?? 0;
}

test("a write sent in the same command before the read counts between the answers, one before the first read does not", () => {
  const calls = [
    call("t1:0", "PUT /api/issues/7", 1000),
    call("t1:1", "GET /api/issues/7", 1000),
    call("t2:0", "PUT /api/issues/7", 2000),
    call("t2:1", "GET /api/issues/7", 2000),
  ];
  expect(written(calls, "t1:1", "t2:1")).toEqual(["t2:0"]);
});

test("a write to an action on the same thing counts, a write to another list does not", () => {
  const base = "/api/v4/projects/1/merge_requests/5";
  const pairs: readonly (readonly [string, string, boolean])[] = [
    [`POST ${base}/approve`, `GET ${base}/approvals`, true],
    [`POST ${base}/unapprove`, `GET ${base}/approvals`, true],
    [`POST ${base}/approve`, `GET ${base}/approval_state`, true],
    [`POST ${base}/notes`, `GET ${base}/discussions`, false],
    ["POST /api/v4/projects/1/merge_trains", "GET /api/v4/projects/1/merge_requests", false],
    ["POST /api/x/close", "GET /api/y", false],
  ];
  for (const [write, read, isListed] of pairs) {
    const calls = [call("t1:0", read, 1000), call("t2:0", write, 2000), call("t3:0", read, 3000)];
    const listed = written(calls, "t1:0", "t3:0").length > 0;
    expect([write, read, listed]).toEqual([write, read, isListed]);
  }
});

test("pressing a write sent in the same command as the read opens that read's pair", () => {
  const calls = [
    call("t1:0", "GET /api/issues/7", 1000),
    call("t2:0", "PUT /api/issues/7", 2000),
    call("t2:1", "GET /api/issues/7", 2000),
  ];
  const endpoint = "GET h.example/api/issues/7";
  const bodies = { [endpoint]: [answer("t1:0", 1000), answer("t2:1", 2000)] };
  const write = calls[1];
  expect(write).toBeDefined();
  if (write !== undefined) {
    expect(relatedEndpoint(write, [endpoint], bodies, calls)).toBe(endpoint);
  }
});

test("a pair whose calls the cap let go is not offered", () => {
  const endpoint = "GET h.example/api/issues/7";
  const bodies = { [endpoint]: [answer("t1:0", 1000), answer("t2:0", 2000)] };
  const kept = [call("t2:0", "GET /api/issues/7", 2000)];
  expect(diffable(bodies, kept)).toEqual([]);
  expect(diffable(bodies, [call("t1:0", "GET /api/issues/7", 1000), ...kept])).toEqual([endpoint]);
});

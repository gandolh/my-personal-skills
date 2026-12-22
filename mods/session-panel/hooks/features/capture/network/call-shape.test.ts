import { expect, test } from "claude-code/testing";

import { cutKey } from "./call-shape";

test("cutKey: a short key stays, and two long keys that share their start stay apart", () => {
  const head = "GET a.example/x?q=".padEnd(400, "a");
  expect(cutKey("GET a.example/x", 300)).toBe("GET a.example/x");
  expect(cutKey(`${head}1`, 300)).not.toBe(cutKey(`${head}2`, 300));
  expect(cutKey(`${head}1`, 300)).toBe(cutKey(`${head}1`, 300));
  expect(cutKey(`${head}1`, 300).length).toBeLessThan(330);
});

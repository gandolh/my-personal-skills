import { expect, test } from "claude-code/testing";

import { libraryVersion, versionsBehind } from "./skills-behind";

const OLDER = { installed: "0.100.2", library: "0.107.2" };

/** Claude Code's record of installed plugins, with the skills at each of these versions. */
function record(...versions: unknown[]): string {
  return JSON.stringify({
    version: 2,
    plugins: {
      "bakery@some-marketplace": [{ version: "0.1.0" }],
      "personal-skills@some-marketplace": versions.map((version) => ({ scope: "user", version })),
    },
  });
}

test("skills behind: older by one part gives both versions, level and newer give nothing", () => {
  expect(versionsBehind("0.107.2", record("0.100.2"))).toEqual(OLDER);
  expect(versionsBehind("0.107.2", record("0.107.1"))).toEqual({ ...OLDER, installed: "0.107.1" });
  expect(versionsBehind("1.0.0", record("0.107.2"))).toEqual({ installed: "0.107.2", library: "1.0.0" });
  expect(versionsBehind("0.107.2", record("0.107.2"))).toBe(null);
  expect(versionsBehind("0.107.2", record("0.107.3"))).toBe(null);
  expect(versionsBehind("0.107.2", record("1.0.0"))).toBe(null);
});

test("skills behind: a part is a number, so 0.100.2 is newer than 0.99.0", () => {
  expect(versionsBehind("0.100.2", record("0.99.0"))).toEqual({ installed: "0.99.0", library: "0.100.2" });
  expect(versionsBehind("0.99.0", record("0.100.2"))).toBe(null);
  expect(versionsBehind("0.9.9", record("0.9.10"))).toBe(null);
});

test("skills behind: a part that is missing counts as 0", () => {
  expect(versionsBehind("0.107.0", record("0.107"))).toBe(null);
  expect(versionsBehind("0.107", record("0.107.0"))).toBe(null);
  expect(versionsBehind("0.107.1", record("0.107"))).toEqual({ installed: "0.107", library: "0.107.1" });
});

test("skills behind: of several installed versions the oldest counts", () => {
  expect(versionsBehind("0.107.2", record("0.107.2", "0.99.0", "0.100.2"))).toEqual({ ...OLDER, installed: "0.99.0" });
});

test("skills behind: with no version to compare there is nothing", () => {
  const others = JSON.stringify({ plugins: { "personal-skills-extra@some-marketplace": [{ version: "0.1.0" }] } });
  const unreadable = ["", "{ half a rec", "null", "[]", "{}", '{"plugins":7}', others];
  const odd = [record(), record("unknown"), record(undefined), record("0.100.2", "unknown"), record(7)];
  const lists = ["7", "[null]", '["0.1.0"]'].map((list) => `{"plugins":{"personal-skills@m":${list}}}`);
  for (const text of [...unreadable, ...odd, ...lists]) {
    expect(versionsBehind("0.107.2", text)).toBe(null);
  }
});

test("skills behind: the library's version comes from its own plugin.json, and from no other plugin's", () => {
  expect(libraryVersion('{"name":"personal-skills","version":"0.107.2"}')).toBe("0.107.2");
  for (const text of [
    '{"name":"bakery","version":"0.107.2"}',
    '{"name":"personal-skills"}',
    '{"name":"personal-skills","version":"next"}',
    '{"name":"personal-skills","version":7}',
    "null",
    "",
  ]) {
    expect(libraryVersion(text)).toBeUndefined();
  }
});

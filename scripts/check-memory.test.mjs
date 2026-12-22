import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { claimsIn } from "./check-memory.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "check-memory.mjs");
const scratch = mkdtempSync(join(tmpdir(), "check-memory-test-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

function folder(files) {
  const root = mkdtempSync(join(scratch, "f-"));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
  return root;
}

const workspace = folder({
  "atrium/corpus/briefs/done/51-shell.md": "",
  "atrium/corpus/briefs/superseded/52-old-shell.md": "",
  "atrium/corpus/briefs/todo/53-phone.md": "",
  "atrium/corpus/briefs/blocked/54-sms.md": "",
  "games/game-engine/corpus/briefs/done/07-loop.md": "",
  "games/deep/er/corpus/briefs/done/09-too-deep.md": "",
  "notes/readme.md": "",
});

function check(notes, ...args) {
  const r = spawnSync(process.execPath, [script, folder(notes), workspace, ...args], { encoding: "utf8" });
  return { code: r.status, lines: r.stdout.trim().split("\n"), err: r.stderr };
}

describe("check-memory", () => {
  it("is quiet about a true claim", () => {
    const r = check({
      "MEMORY.md": "- [Atrium](atrium.md): 53 and 54 are open\n",
      "atrium.md": "Atrium 53-54 are not built.\n",
    });
    assert.deepEqual([r.code, r.lines], [0, ["2 claims checked in 2 notes, 0 wrong; 0 could not be placed"]]);
  });

  it("reports the done half of a range, with its line", () => {
    const r = check({
      "MEMORY.md": "- [Atrium](atrium.md)\n",
      "atrium.md": "---\nname: atrium\n---\n\nThe shell is Base UI. The rest,\natrium 51-54, is\nnot built yet.\n",
    });
    assert.equal(r.code, 1);
    assert.deepEqual(r.lines, [
      "atrium.md:6  atrium called unbuilt: 51 is in done/, 52 is in superseded/",
      "4 claims checked in 2 notes, 2 wrong; 0 could not be placed",
    ]);
  });

  it("finds a repo two levels down, by a space for its hyphen or by an alias", () => {
    const notes = {
      "MEMORY.md": "- [Games](games.md)\n",
      "games.md": "- Game engine 7 is unbuilt.\n- Loopy brief 7 is unbuilt.\n",
    };
    assert.match(check(notes).lines.at(-1), /^1 claims checked in 2 notes, 1 wrong; 1 could not be placed$/);
    const r = check(notes, "--alias", "loopy=game-engine");
    assert.deepEqual(r.lines.slice(0, 2), [
      "games.md:1  game-engine called unbuilt: 7 is in done/",
      "games.md:2  loopy called unbuilt: 7 is in done/",
    ]);
  });

  it("counts a number it can't place and does not report it", () => {
    const r = check({
      "MEMORY.md": "- [A](a.md)\n",
      "a.md": "Brief 12 is not built. Atrium 99 is not started. Sluice 4 is unbuilt.\n",
    });
    assert.deepEqual([r.code, r.lines], [0, ["0 claims checked in 2 notes, 0 wrong; 3 could not be placed"]]);
  });

  it("reports a dead link, a note that isn't listed and a listed file that is gone", () => {
    const r = check({
      "MEMORY.md": "# Memory\n\n- [A](a.md)\n- [Gone](gone.md)\n",
      "a.md": "See [[b]], [[the-b-note]] and [[nothing]]. In code: `[[x]]`.\n\n```\n[[ -f y ]] && [[z]]\n```\n",
      "b.md": "---\nname: the-b-note\n---\n",
    });
    assert.equal(r.code, 1);
    assert.deepEqual(r.lines.slice(0, 3), [
      "a.md:1  no note behind [[nothing]]",
      "MEMORY.md:4  lists gone.md, which is gone",
      "b.md:1  not listed in MEMORY.md",
    ]);
  });

  it("ends with 2 when a folder is missing or an argument is wrong", () => {
    for (const args of [
      [scratch],
      [scratch, join(scratch, "nowhere")],
      [scratch, workspace, "--alias", "x"],
      [scratch, workspace, "--fix"],
    ])
      assert.equal(spawnSync(process.execPath, [script, ...args]).status, 2, args.join(" "));
  });

  it("tells which numbers a sentence calls unbuilt", () => {
    const cases = {
      "atrium 51 is done, 52 is not built.": [["atrium", 52]],
      "Unbuilt: atrium 51-52, wicket 14.": [
        ["atrium", 51, 52],
        ["wicket", 14],
      ],
      "Not started: wicket 14; done: wicket 13.": [["wicket", 14]],
      "atrium 50 shipped; atrium 51, 53 not yet built": [["atrium", 51, 53]],
      "`atrium` briefs 07–09 haven't been started": [["atrium", 7, 8, 9]],
      "atrium 51 (not built), wicket 20 (done)": [["atrium", 51]],
      "atrium 51 and 52 are done": [],
      "atrium 2026-12-22: the header is not built": [],
      "atrium 1.4 is not built": [],
      "atrium has 12 pages and is not built on React": [],
    };
    for (const [sentence, claims] of Object.entries(cases))
      assert.deepEqual(
        claimsIn(sentence, ["atrium", "wicket"]).map((c) => [c.repo, ...c.numbers]),
        claims,
        sentence,
      );
  });
});

// The ablation harness's pure logic (brief 78): the prune rule, the scorecard, the probe score and the schedule.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { scoreProbes } from "./grade.mjs";
import { decide, scorecard } from "./report.mjs";
import { schedule } from "./run.mjs";

describe("decide, the pre-registered prune rule", () => {
  it("keeps a larger text set only when it beats the smaller by the margin", () => {
    const { decisions } = decide({ C: 14, B: 16, A: 17.5 });
    assert.deepEqual(
      decisions.map((d) => d.keep),
      [true, false],
    );
  });
  it("reports a larger set two points below a smaller one as harmful", () => {
    assert.deepEqual(decide({ C: 16, B: 15, A: 13 }).harmful, ["A scores 3 below C", "A scores 2 below B"]);
  });
  it("brings the pruned text back only when A0 beats A by the margin", () => {
    assert.equal(decide({ C: 1, B: 1, A: 10, A0: 11.5 }).decisions.at(-1).keep, true);
    assert.equal(decide({ C: 1, B: 1, A: 10, A0: 12 }).decisions.at(-1).keep, false);
  });
});

describe("scorecard", () => {
  it("takes the median per task and arm, then the mean over tasks", () => {
    const rows = [
      ...[10, 12, 20].map((total) => ({ task: "t1", arm: "B", total })),
      ...[14, 14, 2].map((total) => ({ task: "t2", arm: "B", total })),
      { task: "t1", arm: "C", total: 5 },
      { task: "t2", arm: "C", total: null },
    ];
    const { medians, S } = scorecard(rows);
    assert.equal(medians.t1.B, 12);
    assert.equal(medians.t2.B, 14);
    assert.equal(S.B, 13);
    assert.equal(S.C, undefined, "an arm missing a task's score gets no S");
  });
});

describe("scoreProbes", () => {
  const r = (want, pass) => ({ want, pass });
  it("is 8 when every case passes and 0 when no positive case does", () => {
    assert.equal(scoreProbes([r(true, true), r(false, true)]), 8);
    assert.equal(scoreProbes([r(true, false), r(false, true)]), 0);
  });
  it("halves the score of a checker that flags every negative case too", () => {
    assert.equal(scoreProbes([r(true, true), r(false, false)]), 4);
  });
});

describe("schedule", () => {
  it("runs every job's rep 1 before any rep 2, in a seeded order", () => {
    const jobs = [{ task: "t1", arm: "A" }, { task: "t1", arm: "B" }, { task: "t2", arm: "A" }];
    const plan = schedule(jobs, 2, 78);
    assert.deepEqual(plan.map((j) => j.rep), [1, 1, 1, 2, 2, 2]);
    assert.deepEqual(plan, schedule(jobs, 2, 78));
  });
});

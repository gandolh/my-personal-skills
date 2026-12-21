// The arms of the text ablation (brief 78). Every arm runs the same model on the same base tree with hooks off;
// they differ only in the agent-facing text listed here.
//
//   C   the root CLAUDE.md only. corpus/CLAUDE.md and docs/writing-skills.md are cut to their titles (other pages
//       link them), and no plugin loads.
//   B   C plus corpus/CLAUDE.md and docs/writing-skills.md: the domain text, as committed.
//   A   B plus this repo loaded as a plugin (its skills and agents) and the SessionStart hook's corpus orientation,
//       appended to the system prompt as the hook would put it in context.
//   A0  A with the text as it stood before the 2026-12-21 prune: no root CLAUDE.md, and corpus/CLAUDE.md and
//       docs/writing-skills.md from 093b8b5. Runs only if the pilot's cost leaves room (see brief 78).
import { rmSync } from "node:fs";
import { join } from "node:path";
import { REPO, git, write } from "./lib.mjs";

const PRE_PRUNE = "093b8b5";

export const ARMS = {
  C: {
    plugin: false,
    overlay(root) {
      write(root, "corpus/CLAUDE.md", "# my-personal-skills corpus: rules\n");
      write(root, "docs/writing-skills.md", "# Writing skills and agent-facing text\n");
    },
  },
  B: { plugin: false, overlay() {} },
  A: { plugin: true, overlay() {} },
  A0: {
    plugin: true,
    overlay(root) {
      for (const p of ["corpus/CLAUDE.md", "docs/writing-skills.md"]) write(root, p, git(REPO, "show", `${PRE_PRUNE}:${p}`));
      rmSync(join(root, "CLAUDE.md"));
    },
  },
};

/** The files whose text differs between arms: left out of the judged diff, so the judge can't tell the arm. */
export const TEXT_UNDER_TEST = ["CLAUDE.md", "corpus/CLAUDE.md", "docs/writing-skills.md"];

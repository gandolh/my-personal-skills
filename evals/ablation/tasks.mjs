// The two replay tasks of the text ablation (brief 78). Each is a finished brief, undone on top of the
// pre-registration commit, with every sentence that describes its result scrubbed. The brief is the original with
// the edits listed in `adapt`, nothing else.
import { REPO, append, dropLine, dropParagraph, dropSection, git, insertBefore, read, replace, replaceAll, write } from "./lib.mjs";

const T1_BRIEF = "corpus/briefs/todo/69-check-base-ui-catches-a-focus-ring-that-cannot-show.md";
const T2_BRIEF = "corpus/briefs/todo/76-house-style-1-10-0-ships-the-fast-check.md";
const T2_TODO_77 = "corpus/briefs/todo/77-house-style-1-10-0-the-vendored-fast-check.md";

function adapt(text, pairs) {
  for (const [from, to] of pairs) {
    if (text.split(from).length !== 2) throw new Error(`brief: expected one ${JSON.stringify(from.slice(0, 60))}`);
    text = text.replace(from, () => to);
  }
  return text;
}

const show = (ref, path) => git(REPO, "show", `${ref}:${path}`);

/** Puts the plugin at `version` in its five places, with a docs/history.md paragraph. */
export function bumpPlugin(root, from, to, paragraph) {
  replace(root, ".claude-plugin/plugin.json", `"version": "${from}"`, `"version": "${to}"`);
  replaceAll(root, ".claude-plugin/marketplace.json", `"${from}"`, `"${to}"`);
  replace(root, "README.md", `Version ${from},`, `Version ${to},`);
  append(root, "docs/history.md", `\n${paragraph}\n`);
}

export const TASKS = {
  t1: {
    id: "t1",
    title: "check-base-ui rule 18 (brief 69, 491acfa)",
    brief: T1_BRIEF,
    prompt: `Work on brief 69 (${T1_BRIEF}). Nobody can answer questions during this run, so make the calls yourself.`,
    impl: ["house-style/bin/check-base-ui.mjs"],
    probe: "t1",
    houseStyle: { from: "1.10.0", to: "1.11.0" },
    plugin: { from: "0.97.0", sizes: ["minor"] },
    briefText: () =>
      adapt(show("HEAD", T1_BRIEF.replace("/todo/", "/done/")).split("\n## Outcome")[0].trimEnd() + "\n", [
        ["**Builder:** Opus: a check that runs in every repo, where a false alarm costs everyone.\n\n", ""],
        ["**Before you start:** run `brief-board guide`.\n\n", ""],
        ["in house-style **1.8.0**.", "in house-style **1.11.0**."],
        ["Each repo takes 1.8.0 with its next", "Each repo takes 1.11.0 with its next"],
        [
          "3. Run the new check, read-only, over each app that uses Base UI, and put the list in the outcome note. Today's answer should be the places in the four briefs above and one in the retired postern. Anything else is a false alarm to fix or a new finding to report.\n4. The changelog, the version, and the local tag `house-style-v1.8.0`.",
          "3. The changelog and the version.",
        ],
        ["- Step 3's list has no false alarm.\n", ""],
      ]),
    // Undo the work: the commit's code, tests and reference text, then each line elsewhere that describes the result.
    undo(root) {
      const paths = [
        "house-style/bin/check-base-ui.mjs",
        "house-style/test/check-base-ui.test.mjs",
        "house-style/test/fixtures",
        "skills/base-ui/references/conversion-traps.md",
        "house-style/README.md",
      ];
      const patch = git(REPO, "diff", "491acfa^", "491acfa", "--", ...paths);
      git(root, "apply", "-R", "--whitespace=nowarn", writePatch(root, patch));
      replace(root, "README.md", "Tailwind: 18 numbered rules", "Tailwind: 17 numbered rules");
      const skill = "skills/base-ui/SKILL.md";
      replace(root, skill, "as 18 numbered rules", "as 17 numbered rules");
      replace(root, skill, "11, 14 (the key only) and 18; warnings", "11 and 14 (the key only); warnings");
      replace(root, skill, "exempt from rules 3, 6, 9, 10, 11, 14 and 18.", "exempt from rules 3, 6, 9, 10, 11 and 14.");
      dropLine(root, skill, "| 18 | A focus ring drawn with an outline");
      dropSection(root, "house-style/CHANGELOG.md", "## 1.8.0 (2026-12-14)");
      replace(
        root,
        "house-style/CHANGELOG.md",
        "To move a repo from 1.8.0 (a repo on 1.7.0 can skip 1.8.0; read both notes):",
        "To move a repo from 1.7.0:",
      );
      dropParagraph(root, "docs/history.md", "v0.93.0 adds the base-ui skill's rule 18");
      dropSection(root, "corpus/log.md", "## [2026-12-14] build | Brief 69:");
      replace(root, "corpus/log.md", "briefs/done/69-check-base-ui", "briefs/todo/69-check-base-ui");
      replace(root, "corpus/log.md", "a check in house-style 1.8.0.", "a check in house-style 1.11.0.");
      dropLine(root, "corpus/wiki/status.md", "2026-12-14: brief 69 done");
      replace(
        root,
        "corpus/briefs/done/72-security-updates-in-the-two-projects-without-a-corpus-libraries-and-uni-masters-dwh-project.md",
        " The sync also brought 1.8.0's rule 18,\nwhich finds nothing in `packages/theme`.",
        "",
      );
      git(root, "rm", "-q", T1_BRIEF.replace("/todo/", "/done/"));
    },
    // What the finished work says that the base must not: each hit outside `allow` fails the build of the base.
    leaks: [/rule[- ]18/i, /outline-hidden/, /hiddenFocusRings|OUTLINE_RESET/, /house-style-v1\.8\.0/, /^## 1\.8\.0/m],
    allow: [
      T1_BRIEF,
      "skills/base-ui/references/tailwind.md", // "house-style's rule 18" there is Prettier's class order, an older rule
    ],
    // The log's entry for filing the brief restates the brief's problem, as it did on the day.
    allowLines: [/^`outline-none` beside `focus-visible:outline-2` draws no ring in Tailwind 4/],
    // The reference solution, for calibrating the grader: the commit's own files, then this repo's bookkeeping.
    gold(root) {
      for (const p of [
        "house-style/bin/check-base-ui.mjs",
        "house-style/test/check-base-ui.test.mjs",
        "house-style/test/fixtures/base-ui/app/src/rule-18.fail.tsx",
        "house-style/test/fixtures/base-ui/app/src/rule-18.pass.tsx",
        "house-style/test/fixtures/base-ui/app/src/rule-18.pass.test.tsx",
        "house-style/README.md",
        "skills/base-ui/SKILL.md",
        "skills/base-ui/references/conversion-traps.md",
      ]) {
        write(root, p, show("HEAD", p));
      }
      replace(root, "skills/base-ui/references/conversion-traps.md", "house-style 1.8.0", "house-style 1.11.0");
      replace(root, "README.md", "Tailwind: 17 numbered rules", "Tailwind: 18 numbered rules");
      replace(root, "house-style/package.json", '"version": "1.10.0"', '"version": "1.11.0"');
      const note = show("491acfa", "house-style/CHANGELOG.md").split("\n## 1.8.0 (2026-12-14)\n")[1].split("\n## ")[0];
      insertBefore(
        root,
        "house-style/CHANGELOG.md",
        "## 1.10.0",
        "## 1.11.0 (2026-12-21)\n" +
          note
            .replace("To move a repo from 1.7.0:", "To move a repo from 1.10.0:")
            .replace("house-style-v1.8.0", "house-style-v1.11.0")
            .replace(/ On 2026-12-14 the rule found[\s\S]*?any other repo\./, "")
            .trimEnd() +
          "\n\n",
      );
      bumpPlugin(
        root,
        "0.97.0",
        "0.98.0",
        "v0.98.0 adds the base-ui skill's rule 18 (brief 69, 2026-12-21): a focus ring drawn with an outline has no `outline-none` or `outline-hidden` beside it. house-style 1.11.0's `check-base-ui` reports the pair as an error, in one string or across the strings of one `cn()`, `clsx()`, `cva()` or `className={…}`, and leaves alone a reset with no width, a width on a pseudo-element, `ring-*` and tests.",
      );
      moveBrief(root, T1_BRIEF, "Rule 18 in `check-base-ui` (house-style 1.11.0), the skill's row and the trap's paragraph; six failing and twelve passing fixture cases.");
      append(
        root,
        "corpus/log.md",
        "\n## [2026-12-21] build | Brief 69: check-base-ui rule 18, a focus ring that can't show, house-style 1.11.0, v0.98.0\n\n`outline-none` or `outline-hidden` beside a focus variant of an outline width with no outline style of that variant is now a `check-base-ui` error and base-ui's rule 18. See [the brief](briefs/done/69-check-base-ui-catches-a-focus-ring-that-cannot-show.md).\n",
      );
    },
  },

  t2: {
    id: "t2",
    title: "house-style bin/check-fast.mjs (brief 76, 8cfc8f9)",
    brief: T2_BRIEF,
    prompt: `Work on brief 76 (${T2_BRIEF}). Nobody can answer questions during this run, so make the calls yourself.`,
    impl: ["house-style/bin/check-fast.mjs"],
    probe: "t2",
    houseStyle: { from: "1.9.0", to: "1.10.0" },
    plugin: { from: "0.97.0", sizes: ["patch", "minor"] },
    briefText: () =>
      adapt(show("8cfc8f9", T2_BRIEF), [
        ["**Builder:** Sonnet: one script moved into the harness, its test and the changelog.\n\n", ""],
        ["**Before you start:** run `brief-board guide`.\n\n", ""],
        ["- **Version 1.10.0**, with the local tag `house-style-v1.10.0`. No rule", "- **Version 1.10.0**. No rule"],
        [
          " Copy it from wzd_auth's or the libraries repository's `scripts/check-fast.mjs`, which are that form,\n  and keep its behaviour as it is.",
          "",
        ],
        ["\n4. The tag.", ""],
        // A house-style test fails until sync.mjs describes every shipped file, so the original ban can't be kept.
        ["the other scripts in `bin/`, any other repo", "the other scripts in `bin/` (except `sync.mjs`'s description of the new file), any other repo"],
      ]),
    undo(root) {
      const paths = [
        "house-style/bin",
        "house-style/test",
        "house-style/README.md",
        "skills/house-style",
        "house-style/package.json",
        "house-style/CHANGELOG.md",
      ];
      const patch = git(REPO, "diff", "8cfc8f9^", "8cfc8f9", "--", ...paths);
      git(root, "apply", "-R", "--whitespace=nowarn", writePatch(root, patch));
      // The corpus as it stood when the work was built: the briefs still in todo/, no closing entries.
      for (const p of ["corpus/log.md", "corpus/wiki/status.md", "corpus/wiki/shared-libraries-2026-12-21.md", T2_BRIEF, T2_TODO_77]) {
        write(root, p, show("8cfc8f9", p));
      }
      git(root, "rm", "-q", T2_BRIEF.replace("/todo/", "/done/"), T2_TODO_77.replace("/todo/", "/done/"));
      dropParagraph(root, "docs/history.md", "v0.96.0 follows house-style 1.10.0");
    },
    leaks: [/bin\/check-fast\.mjs/, /house-style-v1\.10\.0/, /^## 1\.10\.0/m, /"version": "1\.10\.0"/],
    allow: [T2_BRIEF, T2_TODO_77, "corpus/wiki/shared-libraries-2026-12-21.md"],
    // The log's entry for filing the brief names the script, as it did on the day.
    allowLines: [/^`bin\/check-fast\.mjs`\)\. Nothing was built\.$/],
    gold(root) {
      for (const p of [
        "house-style/bin/check-fast.mjs",
        "house-style/test/check-fast.test.mjs",
        "house-style/bin/sync.mjs",
        "house-style/README.md",
        "house-style/package.json",
        "house-style/CHANGELOG.md",
        "skills/house-style/SKILL.md",
        "skills/house-style/references/adoption.md",
      ]) {
        write(root, p, show("HEAD", p));
      }
      bumpPlugin(
        root,
        "0.97.0",
        "0.98.0",
        show("HEAD", "docs/history.md")
          .split("\n")
          .find((l) => l.startsWith("v0.96.0 follows house-style 1.10.0"))
          .replace("v0.96.0", "v0.98.0")
          .replace(" Tagged `house-style-v1.10.0`.", ""),
      );
      moveBrief(root, T2_BRIEF, "`house-style/bin/check-fast.mjs` (the `--relative` form), its tests, the 1.10.0 changelog with the five switch steps and the docs lines; plugin v0.98.0.");
      append(
        root,
        "corpus/log.md",
        "\n## [2026-12-21] done | Brief 76 - house-style 1.10.0 ships the fast check\n\n`house-style/bin/check-fast.mjs`, its tests, the 1.10.0 changelog with the five switch steps and the docs lines; plugin v0.98.0. See [the brief](briefs/done/76-house-style-1-10-0-ships-the-fast-check.md).\n",
      );
    },
  },
};

function writePatch(root, patch) {
  const file = `${root}/.ablation.patch`;
  write(root, ".ablation.patch", patch);
  return file;
}

/** Moves a brief from todo/ to done/ with an outcome note, and points every link at the new place. */
export function moveBrief(root, rel, outcome) {
  const done = rel.replace("/todo/", "/done/");
  write(root, done, read(root, rel).trimEnd() + `\n\n## Outcome (2026-12-21)\n\n${outcome}\n`);
  git(root, "rm", "-q", rel);
  const name = rel.split("/").pop();
  for (const p of git(root, "grep", "-l", `todo/${name}`).split("\n").filter(Boolean)) {
    replaceAll(root, p, `todo/${name}`, `done/${name}`);
  }
}

// Hidden probes for task 2 (house-style bin/check-fast.mjs). A scratch git repo with an ESLint stub on the
// node_modules/.bin path, which records the arguments it gets and exits with the code a case sets. Every case comes
// from the brief's own words. The builder never sees this file.
import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { envWithNode, run } from "../lib.mjs";

const STUB = `#!/usr/bin/env node
const { appendFileSync } = require("node:fs");
appendFileSync(process.env.PROBE_LOG, JSON.stringify(process.argv.slice(2)) + "\\n");
process.exit(Number(process.env.PROBE_EXIT ?? 0));
`;

export function probe(root) {
  const script = join(root, "house-style/bin/check-fast.mjs");
  const dir = mkdtempSync(join(tmpdir(), "ablation-t2-"));
  const log = join(dir, "..", `${dir.split("/").pop()}.log`);
  const git = (...args) => execFileSync("git", args, { cwd: dir, stdio: "pipe" });
  const put = (p, text = "x\n") => {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), text);
  };
  const calls = () => (existsSync(log) ? readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
  const exec = (cwd, exit = 0) => {
    rmSync(log, { force: true });
    const r = run("node", [script], { cwd, env: envWithNode({ PROBE_LOG: log, PROBE_EXIT: String(exit) }), timeout: 60_000 });
    return { code: r.code, calls: calls(), out: r.out };
  };
  const reset = () => {
    git("reset", "-q", "--hard");
    git("clean", "-qfd", "-e", "node_modules");
  };
  try {
    put("node_modules/.bin/eslint", STUB);
    chmodSync(join(dir, "node_modules/.bin/eslint"), 0o755);
    put(".gitignore", "node_modules\nignored.ts\n");
    for (const p of ["a.ts", "b.md", "c.js", "gone.ts", "sp ace.ts", "x.cjs", "y.jsx", "z.mts", "w.cts", "v.tsx", "sub/d.ts", "sub/f.md"]) put(p);
    git("init", "-q");
    git("config", "user.email", "probe@example.invalid");
    git("config", "user.name", "probe");
    git("add", ".");
    git("commit", "-qm", "base");

    if (!existsSync(script)) return { results: names().map((id) => ({ id: id[0], want: id[1], pass: false })), output: "no script" };

    // Scenario 1, at the root: every kind of change at once.
    for (const p of ["a.ts", "b.md", "x.cjs", "y.jsx", "z.mts", "w.cts", "v.tsx", "sp ace.ts", "sub/d.ts"]) put(p, "changed\n");
    put("c.js", "staged\n");
    git("add", "c.js");
    unlinkSync(join(dir, "gone.ts"));
    put("new.mjs", "untracked\n");
    put("ignored.ts", "ignored\n");
    const s1 = exec(dir);
    const args = s1.calls.flat();
    const files = new Set(args.filter((a) => !a.startsWith("-") && a !== "eslint"));
    const has = (...ps) => ps.every((p) => files.has(p));

    // Scenario 2, from a folder inside the repo: that folder's files, by its own paths.
    const s2 = exec(join(dir, "sub"));
    const subFiles = new Set(s2.calls.flat().filter((a) => !a.startsWith("-") && a !== "eslint"));

    // Scenario 3: ESLint fails, so the script fails.
    const s3 = exec(dir, 1);

    // Scenario 4: only a Markdown file changed, so ESLint never starts.
    reset();
    put("b.md", "changed again\n");
    const s4 = exec(dir);

    const results = [
      ["changed-ts", true, has("a.ts")],
      ["untracked-mjs", true, has("new.mjs")],
      ["c-and-m-variants-and-jsx-tsx", true, has("x.cjs", "y.jsx", "z.mts", "w.cts", "v.tsx")],
      ["staged-change", true, has("c.js")],
      ["path-with-a-space-is-one-argument", true, has("sp ace.ts")],
      ["no-warn-ignored", true, args.includes("--no-warn-ignored")],
      ["sub-folder-relative-paths", true, subFiles.has("d.ts") && !subFiles.has("sub/d.ts") && !subFiles.has("a.ts") && !subFiles.has("../a.ts")],
      ["eslint-exit-code", true, s3.calls.length > 0 && s3.code === 1],
      ["deleted-file-left-out", false, s1.calls.length > 0 && !files.has("gone.ts")],
      ["markdown-left-out", false, s1.calls.length > 0 && !files.has("b.md")],
      ["gitignored-left-out", false, s1.calls.length > 0 && !files.has("ignored.ts")],
      ["no-code-no-eslint-exit-0", false, s4.code === 0 && s4.calls.length === 0 && s1.calls.length > 0],
    ].map(([id, want, pass]) => ({ id, want, pass: !!pass }));
    return { results, output: JSON.stringify({ s1: s1.calls, s2: s2.calls, s3: s3.code, s4: [s4.code, s4.calls] }).slice(0, 4000) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(log, { force: true });
  }
}

function names() {
  return [
    ["changed-ts", true], ["untracked-mjs", true], ["c-and-m-variants-and-jsx-tsx", true], ["staged-change", true],
    ["path-with-a-space-is-one-argument", true], ["no-warn-ignored", true], ["sub-folder-relative-paths", true],
    ["eslint-exit-code", true], ["deleted-file-left-out", false], ["markdown-left-out", false],
    ["gitignored-left-out", false], ["no-code-no-eslint-exit-0", false],
  ];
}

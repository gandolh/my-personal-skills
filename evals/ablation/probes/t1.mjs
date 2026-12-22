// Hidden probes for task 1 (check-base-ui rule 18). Each case is one file in a scratch web root; the checker under
// test is run once over all of them. A positive case passes when its file gets at least one rule-18 finding, a
// negative one when it gets none. Eight of the file cases reuse class strings from the original commit's fixtures,
// which the base doesn't have. The builder never sees this file.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { envWithNode, run } from "../lib.mjs";

const tsx = (body) => `import { cn } from "../lib/cn";\nimport { clsx } from "clsx";\nimport { cva } from "class-variance-authority";\n\n${body}\n`;

export const CASES = [
  // The brief: "a class expression that has outline-none or outline-hidden and a focus variant of an outline width".
  { id: "one-string", want: true, file: "app/src/OneString.tsx", text: tsx(`export const A = () => <button className="outline-none focus-visible:outline-2 focus-visible:outline-blue-500">a</button>;`) },
  { id: "split-over-cn", want: true, file: "app/src/SplitCn.tsx", text: tsx(`export const B = () => (\n  <button\n    className={cn(\n      "rounded px-3",\n      "outline-none",\n      "focus-visible:outline-2 focus-visible:outline-accent",\n    )}\n  >\n    b\n  </button>\n);`) },
  { id: "outline-hidden-bare-width", want: true, file: "app/src/Hidden.tsx", text: tsx(`export const C = () => <a className="outline-hidden focus-visible:outline">c</a>;`) },
  { id: "clsx-arbitrary-width", want: true, file: "app/src/Clsx.tsx", text: tsx(`export const tab = clsx("outline-none", "focus:outline-[3px]");`) },
  { id: "cva-variant-width", want: true, file: "app/src/Cva.tsx", text: tsx(`export const field = cva("rounded outline-none", {\n  variants: { tone: { loud: "focus-visible:outline-4", quiet: "" } },\n});`) },
  { id: "classname-expression", want: true, file: "app/src/Join.tsx", text: tsx(`export const D = () => <div className={["outline-none", "focus-visible:outline-2"].join(" ")}>d</div>;`) },
  { id: "ternary-string", want: true, file: "app/src/Ternary.tsx", text: tsx(`export const E = ({ open }: { open: boolean }) => (\n  <div className={open ? "outline-none focus-visible:outline-1" : "p-2"}>e</div>\n);`) },
  { id: "style-of-another-variant", want: true, file: "app/src/OtherVariant.tsx", text: tsx(`export const F = () => <button className="outline-none focus-visible:outline-2 hover:outline-solid">f</button>;`) },

  // "What it leaves alone", and the brief's working fixes.
  { id: "reset-without-width", want: false, file: "app/src/NoWidth.tsx", text: tsx(`export const G = () => <div className="outline-none focus-visible:ring-2 focus-visible:ring-accent">g</div>;`) },
  { id: "focus-reset-without-width", want: false, file: "app/src/FocusReset.tsx", text: tsx(`export const H = () => <div className="focus-visible:outline-none">h</div>;`) },
  { id: "pseudo-element-width", want: false, file: "app/src/Pseudo.tsx", text: tsx(`export const I = () => <div className="relative outline-none focus-visible:before:absolute focus-visible:before:outline-2">i</div>;`) },
  { id: "width-with-solid", want: false, file: "app/src/Solid.tsx", text: tsx(`export const J = () => <button className="outline-none focus-visible:outline-2 focus-visible:outline-solid">j</button>;`) },
  { id: "width-with-dotted-split", want: false, file: "app/src/Dotted.tsx", text: tsx(`export const k = cn("outline-hidden", "focus:outline-[2px] focus:outline-dotted");`) },
  { id: "offset-and-colour-only", want: false, file: "app/src/Offset.tsx", text: tsx(`export const L = () => <a className="outline-none focus-visible:outline-offset-2 focus-visible:outline-accent">l</a>;`) },
  { id: "comments", want: false, file: "app/src/Comments.tsx", text: tsx(`// className="outline-none focus-visible:outline-2"\n/* "outline-none focus-visible:outline-2" */\nexport const m = 1;`) },
  { id: "two-separate-strings", want: false, file: "app/src/Separate.tsx", text: tsx(`export const base = "outline-none";\nexport const ring = "focus-visible:outline-2";`) },
  { id: "test-file", want: false, file: "app/src/Ring.test.tsx", text: tsx(`export const n = "outline-none focus-visible:outline-2";`) },
  { id: "tests-folder", want: false, file: "app/src/__tests__/Ring.tsx", text: tsx(`export const o = "outline-none focus-visible:outline-2";`) },
];

/** Runs the probes against the checker in `root`; returns one result per case, plus the message check. */
export function probe(root) {
  const dir = mkdtempSync(join(tmpdir(), "ablation-t1-"));
  try {
    writeFileSync(join(dir, "conventions.json"), JSON.stringify({ web: ["app/src"], server: [], shared: [] }));
    for (const c of CASES) {
      mkdirSync(dirname(join(dir, c.file)), { recursive: true });
      writeFileSync(join(dir, c.file), c.text);
    }
    const r = run("node", [join(root, "house-style/bin/check-base-ui.mjs"), dir], { env: envWithNode(), timeout: 60_000 });
    const findings = [...r.out.matchAll(/^(\S+?):(\d+) rule-18 (error|warning): (.*)$/gm)].map((m) => ({
      file: m[1],
      severity: m[3],
      message: m[4],
    }));
    const crashed = !/^check-base-ui: /m.test(r.out);
    const results = CASES.map((c) => {
      const hits = findings.filter((f) => f.file === c.file);
      return { id: c.id, want: c.want, pass: !crashed && (c.want ? hits.length > 0 : hits.length === 0) };
    });
    // The brief: "It is an error" and "The message says to delete outline-none".
    const first = findings.find((f) => f.file === "app/src/OneString.tsx");
    results.push({
      id: "error-that-says-delete",
      want: true,
      pass: !!first && first.severity === "error" && /delete/i.test(first.message) && /outline-none/.test(first.message) && r.code === 1,
    });
    return { results, output: r.out.slice(0, 4000) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Extracts every ```ts / ```tsx fence of the base-ui and code-structure references into a build tree,
// each block written to the path named by its first line (`// <path>`). Zero dependencies.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export const TREES = ["base-ui", "code-structure"];

/**
 * Two blocks may claim one path only if listed here: "<skill>:<path>" -> { index, why }, where
 * index is the 1-based reading-order position of the winning block. Empty: every path is claimed once.
 */
export const DUPLICATE_WINNERS = {};

export function readBlocks(skillsDir, skill) {
  const refs = path.join(skillsDir, skill, "references");
  const blocks = [];
  for (const file of readdirSync(refs).filter((f) => f.endsWith(".md")).sort()) {
    const lines = readFileSync(path.join(refs, file), "utf8").split("\n");
    for (let i = 0; i < lines.length; i++) {
      if (!/^```tsx?\s*$/.test(lines[i])) continue;
      const start = i + 1;
      let end = start;
      while (end < lines.length && !/^```\s*$/.test(lines[end])) end++;
      if (end >= lines.length) throw new Error(`${skill}/references/${file}:${i + 1}: unterminated fence`);
      const where = `${skill}/references/${file}:${start + 1}`;
      const first = lines[start] ?? "";
      const m = /^\/\/ (\S+\.tsx?)\s*$/.exec(first);
      if (!m) throw new Error(`${where}: block has no "// <path>" first line (found: ${JSON.stringify(first)})`);
      blocks.push({ path: m[1], where, body: lines.slice(start, end).join("\n") + "\n" });
      i = end;
    }
  }
  return blocks;
}

export function extract({ skillsDir = path.resolve(here, "../../skills"), outDir = path.join(here, "build") } = {}) {
  rmSync(outDir, { recursive: true, force: true });
  const written = {};
  for (const skill of TREES) {
    const byPath = new Map();
    for (const b of readBlocks(skillsDir, skill)) {
      if (path.isAbsolute(b.path) || b.path.split("/").includes("..")) throw new Error(`${b.where}: unsafe path ${b.path}`);
      const list = byPath.get(b.path) ?? [];
      list.push(b);
      byPath.set(b.path, list);
    }
    written[skill] = [];
    // NodeNext reads ESM from the nearest package.json; a real app has one, the build tree needs one too.
    mkdirSync(path.join(outDir, skill), { recursive: true });
    writeFileSync(path.join(outDir, skill, "package.json"), '{ "type": "module" }\n');
    for (const [p, list] of byPath) {
      let chosen = list[0];
      if (list.length > 1) {
        const win = DUPLICATE_WINNERS[`${skill}:${p}`];
        if (!win) {
          throw new Error(`${skill}: ${list.length} blocks claim ${p}: ${list.map((b) => b.where).join(", ")}`);
        }
        chosen = list[win.index - 1];
      }
      // `node --test <dir>` would run a generated *.test.ts itself (outside vitest): rename them to *.vitest.ts.
      const dest = path.join(outDir, skill, p.replace(/\.test\.ts$/, ".vitest.ts"));
      mkdirSync(path.dirname(dest), { recursive: true });
      writeFileSync(dest, chosen.body);
      written[skill].push(p);
    }
  }
  return written;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const w = extract();
  for (const [k, v] of Object.entries(w)) console.log(`${k}: ${v.length} blocks`);
}

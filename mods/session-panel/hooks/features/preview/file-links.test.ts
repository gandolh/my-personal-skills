import { expect, test } from "claude-code/testing";

import { absolutePath, filesNamedIn, linkFiles, linkTo, placeOf } from "./file-links";

test("file links: a reply's files are found as code, as a link and in plain text", () => {
  const reply = [
    "Saved as `/tmp/a b.png` and [the chart](out/chart.webp).",
    "Also /home/me/shot.jpg, ![](~/pic.gif), src/app.ts:42 and file:///tmp/c.pdf.",
    "In `notes.md`, `bin/run` and `src/app.ts:10-20`.",
    "Not these: https://site.test/logo.png, `npm run x`, a@b.test, 1.5 or and/or.",
    "```",
    "/tmp/in-code.png",
    "```",
  ].join("\n");
  expect(filesNamedIn(reply)).toEqual([
    "/tmp/a b.png",
    "out/chart.webp",
    "/home/me/shot.jpg",
    "~/pic.gif",
    "src/app.ts:42",
    "file:///tmp/c.pdf",
    "notes.md",
    "bin/run",
    "src/app.ts:10-20",
  ]);
});

test("file links: only a file that is there becomes a link, and the rest stays as written", () => {
  const reply = "See `/tmp/a_b (1).png` or `/tmp/gone.png`, **soon**.";
  const { text, links } = linkFiles(reply, new Map([["/tmp/a_b (1).png", "/tmp/a_b (1).png"]]));
  expect(text).toBe("See [/tmp/a\\_b (1).png](file:///tmp/a_b%20%281%29.png) or `/tmp/gone.png`, **soon**.");
  expect(links).toEqual(["file:///tmp/a_b%20%281%29.png"]);
  expect(links.map(placeOf)).toEqual([{ path: "/tmp/a_b (1).png", line: 1 }]);
});

test("file links: a link keeps its own words, and the line it names", () => {
  const places = new Map([
    ["out/chart.png", "/work/out/chart.png"],
    ["src/app.ts:42", "/work/src/app.ts"],
  ]);
  expect(linkFiles("[the chart](out/chart.png)", places).text).toBe("[the chart](file:///work/out/chart.png)");
  expect(linkFiles("see `src/app.ts:42`", places).text).toBe("see [src/app.ts:42](file:///work/src/app.ts#L42)");
  expect(placeOf("file:///work/src/app.ts#L42")).toEqual({ path: "/work/src/app.ts", line: 42 });
});

test("file links: a path is completed from the home or the working folder", () => {
  expect(absolutePath("~/a.png", "/home/me", "/work")).toBe("/home/me/a.png");
  expect(absolutePath("./a.ts:7", "/home/me", "/work")).toBe("/work/a.ts");
  expect(absolutePath("/a.png", "", "")).toBe("/a.png");
  expect(absolutePath("a.png", "", "")).toBe("");
  const odd = { path: "/ü/100% (x)#1.png", line: 1 };
  expect(placeOf(linkTo(odd))).toEqual(odd);
  expect(placeOf("file:///tmp/100%.png").path).toBe("");
});

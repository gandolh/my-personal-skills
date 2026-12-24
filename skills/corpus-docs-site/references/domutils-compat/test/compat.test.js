import assert from "node:assert/strict";
import { test } from "node:test";

import * as DomUtils from "../index.js";

const SIZE = 100_000;
const LIMIT_MS = 2_000;

function link(parent, children) {
  let prev = null;
  for (const child of children) {
    child.parent = parent;
    child.prev = prev;
    child.next = null;
    if (prev) prev.next = child;
    prev = child;
  }
  parent.children = children;
  return parent;
}

function element(name, attribs = {}, children = [], type = "tag") {
  return link({ type, name, attribs, children: [], parent: null, prev: null, next: null }, children);
}

function text(data) {
  return { type: "text", data, parent: null, prev: null, next: null };
}

function comment(data) {
  return { type: "comment", data, parent: null, prev: null, next: null };
}

function document(children) {
  return link({ type: "root", children: [], parent: null, prev: null, next: null }, children);
}

function sameNodes(actual, expected) {
  assert.equal(actual.length, expected.length);
  for (let index = 0; index < expected.length; index++) {
    assert.ok(actual[index] === expected[index], `node ${index} differs`);
  }
}

function timed(t, label, run) {
  const start = performance.now();
  const result = run();
  const ms = Math.round(performance.now() - start);
  t.diagnostic(`${label}: ${ms} ms`);
  assert.ok(ms < LIMIT_MS, `${label} took ${ms} ms, the limit is ${LIMIT_MS} ms`);
  return result;
}

function small() {
  const one = text("one");
  const two = text("two");
  const three = text("three");
  const four = text("four");
  const b = element("b", {}, [two]);
  const p1 = element("p", { id: "p1" }, [one, b]);
  const br = element("br");
  const p2 = element("p", { id: "p2" }, [three, br]);
  const note = comment("note");
  const div = element("div", { id: "a", class: "x y" }, [p1, p2, note]);
  const script = element("script", {}, [text("zz")], "script");
  const span = element("span", { id: "s" }, [four, script]);
  const root = document([div, span]);
  return { root, div, p1, p2, b, br, note, span, script, one, two, three, four };
}

function deep() {
  const leafText = text("x");
  const leaf = element("leaf", { id: "bottom" }, [leafText]);
  const bottomUp = [leaf];
  let top = leaf;
  for (let index = 0; index < SIZE; index++) {
    top = element("div", {}, [top]);
    bottomUp.push(top);
  }
  return { top, leaf, leafText, bottomUp };
}

function wide() {
  const items = [];
  for (let index = 0; index < SIZE; index++) {
    items.push(element("li", { id: String(index) }, [text("a")]));
  }
  const list = element("ul", {}, items);
  return { list, items: items.slice() };
}

function feed(itemCount, mediaPerItem) {
  const items = [];
  for (let index = 0; index < itemCount; index++) {
    const media = [];
    for (let count = 0; count < mediaPerItem; count++) {
      media.push(element("media:content", { url: `http://example.test/m${count}`, medium: "image" }));
    }
    items.push(
      element("item", {}, [
        element("title", {}, [text(`t${index}`)]),
        element("link", {}, [text(`http://example.test/${index}`)]),
        ...media,
      ]),
    );
  }
  const channel = element("channel", {}, [
    element("title", {}, [text("T")]),
    element("link", {}, [text("http://example.test/")]),
    ...items,
  ]);
  return element("rss", {}, [channel]);
}

test("the seven names the 4 line dropped are back", () => {
  const { root, div, p1, script, one, note, span } = small();
  const style = element("style", {}, [], "style");
  const cdata = element(undefined, {}, [], "cdata");

  assert.equal(DomUtils.isTag(div), true);
  assert.equal(DomUtils.isTag(script), true);
  assert.equal(DomUtils.isTag(style), true);
  assert.equal(DomUtils.isTag(one), false);
  assert.equal(DomUtils.isTag(note), false);
  assert.equal(DomUtils.isTag(root), false);

  assert.equal(DomUtils.isText(one), true);
  assert.equal(DomUtils.isText(div), false);
  assert.equal(DomUtils.isComment(note), true);
  assert.equal(DomUtils.isComment(one), false);
  assert.equal(DomUtils.isCDATA(cdata), true);
  assert.equal(DomUtils.isCDATA(div), false);
  assert.equal(DomUtils.isDocument(root), true);
  assert.equal(DomUtils.isDocument(div), false);

  assert.equal(DomUtils.hasChildren(div), true);
  assert.equal(DomUtils.hasChildren(root), true);
  assert.equal(DomUtils.hasChildren(one), false);
  assert.equal(DomUtils.hasChildren(note), false);

  assert.ok(DomUtils.findOneChild((node) => node.name === "span", root.children) === span);
  assert.ok(DomUtils.findOneChild((node) => node.name === "p", div.children) === p1);
  assert.equal(
    DomUtils.findOneChild((node) => node.name === "b", root.children),
    undefined,
  );
});

test("small tree: what css-select 4 and 5 call on their adapter", () => {
  const { root, div, p1, p2, b, note, span } = small();

  sameNodes(DomUtils.getChildren(div), [p1, p2, note]);
  assert.ok(DomUtils.getParent(p1) === div);
  sameNodes(DomUtils.getSiblings(p2), [p1, p2, note]);
  assert.equal(DomUtils.getName(div), "div");
  assert.equal(DomUtils.getAttributeValue(div, "id"), "a");
  assert.equal(DomUtils.getAttributeValue(div, "nope"), undefined);
  assert.equal(DomUtils.hasAttrib(div, "class"), true);
  assert.equal(DomUtils.hasAttrib(div, "nope"), false);
  assert.equal(DomUtils.getText(div), "onetwothree\n");
  assert.ok(DomUtils.prevElementSibling(p2) === p1);
  assert.equal(DomUtils.prevElementSibling(p1), null);

  assert.equal(
    DomUtils.existsOne((node) => node.name === "b", root.children),
    true,
  );
  assert.equal(
    DomUtils.existsOne((node) => node.name === "nope", root.children),
    false,
  );
  assert.ok(DomUtils.findOne((node) => node.name === "b", root.children) === b);
  assert.equal(
    DomUtils.findOne((node) => node.name === "b", root.children, false),
    null,
  );
  sameNodes(
    DomUtils.findAll((node) => node.name === "p", root.children),
    [p1, p2],
  );
  sameNodes(DomUtils.removeSubsets([div, b, span, p1, div]), [div, span]);
});

test("small tree: what cheerio and cheerio-select call", () => {
  const { root, div, p1, p2, b, note, span, one, two, three } = small();

  sameNodes(
    DomUtils.find((node) => DomUtils.isTag(node), root.children, true, 3),
    [div, p1, b],
  );
  sameNodes(
    DomUtils.find((node) => node.type === "text", [div], true, Infinity),
    [one, two, three],
  );
  assert.equal(DomUtils.textContent(div), "onetwothree");
  assert.equal(DomUtils.textContent(span), "fourzz");
  assert.equal(DomUtils.innerText(span), "four");
  assert.equal(DomUtils.innerText(div), "onetwothree");
  assert.ok(DomUtils.nextElementSibling(p1) === p2);
  assert.equal(DomUtils.nextElementSibling(p2), null);
  sameNodes(DomUtils.uniqueSort([span, b, div, b, p2]), [div, b, p2, span]);

  DomUtils.removeElement(p2);
  sameNodes(div.children, [p1, note]);
  assert.ok(p1.next === note);
  assert.ok(note.prev === p1);
});

test("small tree: what htmlparser2 6, 8 and 10 call", () => {
  const { root, p1, p2 } = small();
  sameNodes(DomUtils.getElementsByTagName("p", root, true), [p1, p2]);
  sameNodes(DomUtils.getElementsByTagName("p", root, true, 1), [p1]);

  const parsed = DomUtils.getFeed([feed(1, 0)]);
  assert.equal(parsed.type, "rss");
  assert.equal(parsed.title, "T");
  assert.equal(parsed.link, "http://example.test/");
  assert.equal(parsed.items.length, 1);
  assert.equal(parsed.items[0].title, "t0");
  assert.equal(parsed.items[0].link, "http://example.test/0");
  assert.deepEqual(parsed.items[0].media, []);
  assert.equal(DomUtils.getFeed(root.children), null);
});

test(`${SIZE} nodes deep: text`, (t) => {
  const { top } = deep();
  assert.equal(
    timed(t, "textContent", () => DomUtils.textContent(top)),
    "x",
  );
  assert.equal(
    timed(t, "getText", () => DomUtils.getText(top)),
    "x",
  );
  assert.equal(
    timed(t, "innerText", () => DomUtils.innerText(top)),
    "x",
  );
});

test(`${SIZE} nodes deep: queries`, (t) => {
  const { top, leaf, leafText } = deep();
  const isLeaf = (node) => node.name === "leaf";
  const isNope = (node) => node.name === "nope";

  assert.ok(timed(t, "findOne", () => DomUtils.findOne(isLeaf, [top])) === leaf);
  assert.equal(
    timed(t, "existsOne hit", () => DomUtils.existsOne(isLeaf, [top])),
    true,
  );
  assert.equal(
    timed(t, "existsOne miss", () => DomUtils.existsOne(isNope, [top])),
    false,
  );
  assert.equal(timed(t, "findAll", () => DomUtils.findAll((node) => node.name === "div", [top])).length, SIZE);
  sameNodes(
    timed(t, "find", () => DomUtils.find((node) => node.type === "text", [top], true, Infinity)),
    [leafText],
  );
  sameNodes(
    timed(t, "getElementsByTagName", () => DomUtils.getElementsByTagName("leaf", [top], true)),
    [leaf],
  );
  assert.ok(timed(t, "getElementById", () => DomUtils.getElementById("bottom", [top])) === leaf);
});

test(`${SIZE} nodes deep: removeSubsets and uniqueSort over every node`, (t) => {
  const { top, leaf, bottomUp } = deep();

  sameNodes(
    timed(t, "removeSubsets", () => DomUtils.removeSubsets(bottomUp.slice())),
    [top],
  );
  const sorted = timed(t, "uniqueSort", () => DomUtils.uniqueSort(bottomUp.slice()));
  assert.equal(sorted.length, SIZE + 1);
  assert.ok(sorted[0] === top);
  assert.ok(sorted[1] === bottomUp[SIZE - 1]);
  assert.ok(sorted[SIZE] === leaf);
});

test(`${SIZE} nodes deep: a feed at the bottom`, (t) => {
  const { top, leaf } = deep();
  link(leaf, [feed(1, 0)]);
  const parsed = timed(t, "getFeed", () => DomUtils.getFeed([top]));
  assert.equal(parsed.type, "rss");
  assert.equal(parsed.title, "T");
  assert.equal(parsed.items.length, 1);
});

test(`${SIZE} nodes wide: text`, (t) => {
  const { list } = wide();
  const expected = "a".repeat(SIZE);
  assert.equal(
    timed(t, "textContent", () => DomUtils.textContent(list)),
    expected,
  );
  assert.equal(
    timed(t, "getText", () => DomUtils.getText(list)),
    expected,
  );
  assert.equal(
    timed(t, "innerText", () => DomUtils.innerText(list)),
    expected,
  );
});

test(`${SIZE} nodes wide: queries`, (t) => {
  const { list, items } = wide();
  const last = items[SIZE - 1];
  const lastId = String(SIZE - 1);

  assert.equal(timed(t, "findAll", () => DomUtils.findAll((node) => node.name === "li", [list])).length, SIZE);
  assert.ok(timed(t, "findOne", () => DomUtils.findOne((node) => node.attribs.id === lastId, [list])) === last);
  assert.equal(
    timed(t, "existsOne miss", () => DomUtils.existsOne((node) => node.name === "nope", [list])),
    false,
  );
  sameNodes(
    timed(t, "find", () => DomUtils.find((node) => node.name === "li", [list], true, 3)),
    [items[0], items[1], items[2]],
  );
  assert.equal(timed(t, "getElementsByTagName", () => DomUtils.getElementsByTagName("li", [list], true)).length, SIZE);
  assert.ok(timed(t, "getElementById", () => DomUtils.getElementById(lastId, [list])) === last);
});

test(`${SIZE} nodes wide: removeSubsets and uniqueSort over every node`, (t) => {
  const { list, items } = wide();

  sameNodes(
    timed(t, "removeSubsets with the parent", () => DomUtils.removeSubsets([list, ...items])),
    [list],
  );
  const kept = timed(t, "removeSubsets of siblings", () => DomUtils.removeSubsets(items.slice()));
  assert.equal(kept.length, SIZE);
  assert.ok(kept[0] === items[0]);
  assert.ok(kept[SIZE - 1] === items[SIZE - 1]);

  const sorted = timed(t, "uniqueSort", () => DomUtils.uniqueSort(items.slice().reverse()));
  assert.equal(sorted.length, SIZE);
  assert.ok(sorted[0] === items[0]);
  assert.ok(sorted[1] === items[1]);
  assert.ok(sorted[SIZE - 1] === items[SIZE - 1]);
});

test(`${SIZE} nodes wide: siblings`, (t) => {
  const { list, items } = wide();
  const middle = SIZE / 2;

  assert.equal(timed(t, "getChildren", () => DomUtils.getChildren(list)).length, SIZE);
  assert.equal(timed(t, "getSiblings", () => DomUtils.getSiblings(items[0])).length, SIZE);
  assert.ok(timed(t, "nextElementSibling", () => DomUtils.nextElementSibling(items[0])) === items[1]);
  assert.ok(timed(t, "prevElementSibling", () => DomUtils.prevElementSibling(items[SIZE - 1])) === items[SIZE - 2]);

  timed(t, "removeElement", () => DomUtils.removeElement(items[middle]));
  assert.equal(list.children.length, SIZE - 1);
  assert.ok(items[middle - 1].next === items[middle + 1]);
  assert.ok(items[middle + 1].prev === items[middle - 1]);

  const texts = [];
  for (let index = 0; index < SIZE; index++) texts.push(text("a"));
  const only = element("b");
  element("p", {}, [...texts, only]);
  assert.ok(timed(t, "nextElementSibling past text", () => DomUtils.nextElementSibling(texts[0])) === only);
  assert.equal(
    timed(t, "prevElementSibling past text", () => DomUtils.prevElementSibling(only)),
    null,
  );
});

test(`${SIZE} nodes wide: feeds`, (t) => {
  const itemsFeed = feed(SIZE, 0);
  const manyItems = timed(t, "getFeed, many items", () => DomUtils.getFeed([itemsFeed]));
  assert.equal(manyItems.items.length, SIZE);
  assert.equal(manyItems.items[SIZE - 1].title, `t${SIZE - 1}`);
  assert.deepEqual(manyItems.items[SIZE - 1].media, []);

  const mediaFeed = feed(1, SIZE);
  const manyMedia = timed(t, "getFeed, many media", () => DomUtils.getFeed([mediaFeed]));
  assert.equal(manyMedia.items.length, 1);
  assert.equal(manyMedia.items[0].media.length, SIZE);
  assert.equal(manyMedia.items[0].media[SIZE - 1].url, `http://example.test/m${SIZE - 1}`);
});

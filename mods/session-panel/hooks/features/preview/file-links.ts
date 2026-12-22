/** One place in a reply that names a file. `line` is 1 when it names none. */
type Mention = { whole: string; label: string; target: string };

export type LinkedText = { text: string; links: readonly string[] };

export type Place = { path: string; line: number };

const FENCE = /^\s*(?:```|~~~)/;

const LINE_AFTER = /:(\d+)(?:[-:]\d+)*$/;

/** Written as a path: from a folder it starts in, or with an ending such as `.ts`. */
const PATH_LIKE = /^(?:file:\/\/|~|\.{1,2})?\/[^\n]+$|^[^\n/]*\.\w{1,10}$|^[\w@.+-]+(?:\/[\w@.+ -]+)+$/;

const MENTIONS = new RegExp(
  [
    String.raw`!?\[(?<label>[^\]\n]*)\]\(<?(?<target>[^)\n>]+)>?\)`,
    String.raw`${"`"}(?<code>[^${"`"}\n]+)${"`"}`,
    String.raw`(?<![\w/:.~\-\]("'@])(?<bare>(?:(?:file:\/\/|~|\.{1,2})?\/|[\w@+-][\w@.+-]*\/)[^\s${"`"}()\[\]<>"'*|:]*\.\w{1,10}(?::\d+)?)(?![\w/])`,
  ].join("|"),
  "g",
);

/** The files a reply may name, as it writes them. Code blocks are left alone. */
export function filesNamedIn(markdown: string): string[] {
  const targets: string[] = [];
  replaceMentions(markdown, ({ whole, target }) => {
    targets.push(target);
    return whole;
  });
  return [...new Set(targets)];
}

/** Makes a link of every file whose place on disk is known. */
export function linkFiles(markdown: string, places: ReadonlyMap<string, string>): LinkedText {
  const links: string[] = [];
  const text = replaceMentions(markdown, ({ whole, label, target }) => {
    const path = places.get(target);
    if (path === undefined) {
      return whole;
    }
    const link = linkTo({ path, line: lineOf(target) });
    links.push(link);
    return `[${escaped(label === "" ? target : label)}](${link})`;
  });
  return { text, links: [...new Set(links)] };
}

export function linkTo({ path, line }: Place): string {
  const parts = path.split("/").map((part) => encodeURIComponent(part));
  const link = `file://${parts.join("/").replace(/\(/g, "%28").replace(/\)/g, "%29")}`;
  return line > 1 ? `${link}#L${line}` : link;
}

/** The place a link leads to; an empty path when it can't be read. */
export function placeOf(link: string): Place {
  const [, rest = "", line = "1"] = /^(?:file:\/\/)?([^#]*)(?:#L(\d+))?/.exec(link) ?? [];
  try {
    return { path: decodeURIComponent(rest), line: Number(line) };
  } catch {
    return { path: "", line: 1 };
  }
}

/** The whole path of a file that a reply names, without the line after it. */
export function absolutePath(target: string, home: string, cwd: string): string {
  const path = target.replace(LINE_AFTER, "");
  if (path.startsWith("file://")) {
    return placeOf(path).path;
  }
  if (path.startsWith("~/")) {
    return home === "" ? "" : `${home}${path.slice(1)}`;
  }
  if (path.startsWith("/")) {
    return path;
  }
  return cwd === "" ? "" : `${cwd}/${path.replace(/^\.\//, "")}`;
}

function lineOf(target: string): number {
  return Number(LINE_AFTER.exec(target)?.[1] ?? 1);
}

function replaceMentions(markdown: string, change: (mention: Mention) => string): string {
  let isFenced = false;
  return markdown
    .split("\n")
    .map((line) => {
      if (FENCE.test(line)) {
        isFenced = !isFenced;
        return line;
      }
      return isFenced ? line : replaceInLine(line, change);
    })
    .join("\n");
}

function replaceInLine(line: string, change: (mention: Mention) => string): string {
  return line.replace(MENTIONS, (whole, ...rest) => {
    const groups = rest[rest.length - 1] as Partial<Record<string, string>>;
    const target = groups["target"] ?? groups["code"] ?? groups["bare"] ?? "";
    const isWeb = /^(?!file:)[a-z][a-z+.-]*:\/\/|^mailto:/i.test(target);
    if (isWeb || !PATH_LIKE.test(target.replace(LINE_AFTER, ""))) {
      return whole;
    }
    return change({ whole, label: groups["label"] ?? "", target });
  });
}

function escaped(label: string): string {
  return label.replace(/[\\[\]*_`]/g, "\\$&");
}

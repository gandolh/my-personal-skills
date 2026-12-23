import type { CellSize } from "../../common/session";

/** What the pane has at once for an open file, under its head. */
export type Page = {
  rows: number;
  columns: number;
  /** One character of the terminal in pixels. */
  cell: CellSize;
};

/** What the pane draws of an open file. */
export type Content =
  | { kind: "problem"; text: string }
  | { kind: "text"; text: string; firstLine: number }
  | { kind: "markdown"; text: string }
  | { kind: "picture"; png: string; width: number; height: number };

export type OpenedFile = {
  content: Content;
  /** What of the file is shown: its size, a page, some lines. */
  part?: string;
  /** Where the part before and the part after start; absent at the ends. */
  previous?: number;
  next?: number;
};

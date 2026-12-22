/** What the Preview tab draws of a file. */
export type Content =
  | { kind: "problem"; text: string }
  | { kind: "text"; text: string; firstLine: number }
  | { kind: "markdown"; text: string }
  /** `fit` says what the picture has to fit in: the whole room, or its width only, so that text stays readable. */
  | { kind: "picture"; png: string; width: number; height: number; fit: "room" | "width" };

export type OpenedFile = {
  path: string;
  at: number;
  content: Content;
  isReading?: boolean;
  /** What of the file is shown: its size, a page, some lines. */
  part?: string;
  /** Where the part before and the part after start; absent at the ends. */
  previous?: number;
  next?: number;
};

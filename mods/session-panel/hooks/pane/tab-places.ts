/** A tab as the row draws it. Its label counts as many columns as it has characters. */
export type Tab = {
  name: string;
  label: string;
  /** A count next to the name; 0 shows none. */
  badge: number;
};

/** One label of the row: the columns that press it, and what stands in them from left to right. */
export type TabPlace = {
  name: string;
  left: number;
  width: number;
  label: string;
  badge: string;
  /** The label's own space on its right, filled with it. */
  end: string;
  /** The space up to the next label. It presses this one and is not filled. */
  gap: string;
};

/** The labels, and the blank row under them. In the terminal both press. */
export const TAB_ROWS = 2;

type Parts = Pick<TabPlace, "label" | "badge" | "end" | "gap">;

/**
 * Lays the labels on one line. Each has a space on both sides, and they touch, so every column up to the
 * last label presses one. Where that is too wide they stand one space apart, and past the pane's edge they are cut.
 */
export function placeTabs(tabs: readonly Tab[], columns: number): TabPlace[] {
  const roomy = tabs.map(roomyParts);
  const isRoomy = roomy.reduce((sum, parts) => sum + widthOf(parts), 0) <= columns;
  const row = isRoomy ? roomy : tabs.map((tab, index) => tightParts(tab, index === tabs.length - 1));
  const places: TabPlace[] = [];
  let left = 0;
  for (const [index, parts] of row.entries()) {
    const shown = cutParts(parts, columns - left);
    const width = widthOf(shown);
    if (width > 0) {
      places.push({ name: tabs[index]?.name ?? "", left, width, ...shown });
    }
    left += width;
  }
  return places;
}

/** The tab whose label stands in a column; empty where there is none. */
export function tabAt(places: readonly TabPlace[], column: number): string {
  return places.find(({ left, width }) => column >= left && column < left + width)?.name ?? "";
}

function roomyParts({ label, badge }: Tab): Parts {
  return { label: ` ${label}`, badge: spaced(badge), end: " ", gap: "" };
}

function tightParts({ label, badge }: Tab, isLast: boolean): Parts {
  return { label, badge: spaced(badge), end: "", gap: isLast ? "" : " " };
}

function spaced(badge: number): string {
  return badge === 0 ? "" : ` ${badge}`;
}

function widthOf({ label, badge, end, gap }: Parts): number {
  return label.length + badge.length + end.length + gap.length;
}

function cutParts({ label, badge, end, gap }: Parts, room: number): Parts {
  const beforeEnd = label.length + badge.length;
  return {
    label: cut(label, room),
    badge: cut(badge, room - label.length),
    end: cut(end, room - beforeEnd),
    gap: cut(gap, room - beforeEnd - end.length),
  };
}

function cut(text: string, room: number): string {
  return text.slice(0, Math.max(0, room));
}

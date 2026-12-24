import type { OpenSection } from "../../types";

/** A page as it opens: its first section, on that section's first page. */
export const FIRST_SECTION: OpenSection = { of: "", key: "", page: 0 };

/** What the person opened on this page. What they opened on another one counts for nothing here. */
export function sectionOn(section: OpenSection, of: string): OpenSection {
  return section.of === of ? section : FIRST_SECTION;
}

/** After a press on a heading. A press on the open one leads back to the first section. */
export function pressedSection(section: OpenSection, of: string, key: string): OpenSection {
  return sectionOn(section, of).key === key ? FIRST_SECTION : { of, key, page: 0 };
}

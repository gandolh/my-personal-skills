import type { EngineInterface, RenderInput } from "claude-code";

import { isActivityFresh } from "../common/activity";
import type { Kit } from "../ui/components";
import { makeKit } from "../ui/components";
import { changePane, countBeat, readBeat, readPane } from "./pane.repository";
import { TAB_ROWS } from "./tab-places";

/** What every part of the pane gets to draw itself. */
export type PaneView = {
  kit: Kit;
  requestId: string;
  now: number;
  /** The chosen tab; empty for the first. */
  tab: string;
  folded: readonly string[];
  /** The rows a tab's content has, between the tabs and what stands under them; 0 until those are counted. */
  room: number;
  /** The agent whose transcript Claude shows now; empty for the main conversation. */
  viewedAgent: string;
};

const PANE_ID = "session-panel";
const PANE_TITLE = "Session";
const INLINE_ROWS = 24;
const GAP_ROWS = 1;
const FRESH_BEATS = 2;
const SLOW_BEATS = 12;

let beats = 0;

/** The tabs the terminal's pane was last drawn with, in their order. */
let shownTabs: readonly string[] = [];

export async function readPaneView($: EngineInterface, e: RenderInput<"Pane">): Promise<PaneView> {
  await readBeat($);
  const { tab, folded } = await readPane($);
  const viewedAgent = e.props.view.agentId ?? "";
  return { kit: makeKit($, e), requestId: e.requestId, now: await $.clock.now(), tab, folded, room: 0, viewedAgent };
}

/** What is left for a tab's content, with the blank row over what stands under it taken off. */
export function roomOver(kit: Kit, rowsUnder: number): number {
  return Math.max(0, kit.bodyRows - TAB_ROWS - GAP_ROWS - rowsUnder);
}

/** Draws the pane again, and nothing else: an invalidate draws every message too. */
export function redrawPane($: EngineInterface): Promise<void> {
  return countBeat($);
}

/** Asked at every beat: true as often as a time in the pane changes, seconds or minutes when all is quiet. */
export async function isDrawingDue($: EngineInterface, isRunning: boolean): Promise<boolean> {
  beats += 1;
  const every = isActivityFresh(await $.clock.now()) ? FRESH_BEATS : SLOW_BEATS;
  return isRunning || beats === 1 || beats % every === 0;
}

export async function openPane($: EngineInterface): Promise<void> {
  await $.ui.open({ id: PANE_ID, title: PANE_TITLE, rows: INLINE_ROWS });
}

/** `/panel`: hides the pane, or shows it on its first tab. */
export async function togglePane($: EngineInterface): Promise<{ text: string }> {
  return (await isPaneShown($)) ? closePane($) : openPaneOn($, "", "Session pane opened.");
}

/** A command of one tab: hides the pane when it shows that tab, else opens it there. */
export async function togglePaneOn($: EngineInterface, tab: string): Promise<{ text: string }> {
  const shown = await readPane($);
  return shown.tab === tab && (await isPaneShown($))
    ? closePane($)
    : openPaneOn($, tab, `Session pane opened on ${tab}.`);
}

export async function showTab($: EngineInterface, tab: string): Promise<void> {
  await changePane($, () => ({ tab }));
}

export function keepShownTabs(names: readonly string[]): void {
  shownTabs = names;
}

/** The tab at a place in the row, counted from 1; empty where there is none. */
export function tabAtPlace(place: number): string {
  return shownTabs[place - 1] ?? "";
}

export function isFolded(view: PaneView, key: string): boolean {
  return view.folded.includes(key);
}

export async function changeFold($: EngineInterface, key: string): Promise<void> {
  await changePane($, ({ folded }) => ({ folded: toggled(folded, key) }));
}

export async function forgetPane($: EngineInterface): Promise<void> {
  beats = 0;
  await changePane($, () => ({ folded: [] }));
}

async function openPaneOn($: EngineInterface, tab: string, text: string): Promise<{ text: string }> {
  await showTab($, tab);
  await openPane($);
  return { text };
}

async function closePane($: EngineInterface): Promise<{ text: string }> {
  await $.ui.close({ id: PANE_ID });
  return { text: "Session pane closed." };
}

/** Whether the pane is on screen now, not only opened. */
export async function isPaneShown($: EngineInterface): Promise<boolean> {
  const open = await $.ui.panes().catch(() => []);
  return open.some((entry) => entry.id === PANE_ID && entry.isShown);
}

function toggled(folded: readonly string[], key: string): readonly string[] {
  return folded.includes(key) ? folded.filter((name) => name !== key) : [...folded, key];
}

import type { EngineInterface, On, RenderElement } from "claude-code";

import type { PaneView } from "./pane/pane.service";
import type { Tab } from "./pane/tab-places";
import { registerAgents } from "./features/agents/agents.controller";
import { forgetAgents } from "./features/agents/agents.service";
import { checkRuns, hasRunningAgents } from "./features/agents/agents.upkeep";
import { drawAgents } from "./features/agents/agents.view";
import { registerCapture } from "./features/capture/capture.controller";
import { forgetRecords } from "./features/capture/capture.service";
import { registerFill } from "./features/fill/fill.controller";
import { forgetFill } from "./features/fill/fill.service";
import { drawFill } from "./features/fill/fill.view";
import { drawFiles } from "./features/files/files.view";
import { serversGroup } from "./features/mcp/mcp.view";
import { registerNetwork } from "./features/network/network.controller";
import { closeCall, offerNetworkCommand } from "./features/network/network.service";
import { drawNetwork } from "./features/network/network.view";
import { hearCtrlClicks } from "./features/preview/ctrl-clicks";
import { registerPreview } from "./features/preview/preview.controller";
import { closePreview, hasPreview } from "./features/preview/preview.service";
import { drawPreview } from "./features/preview/preview.view";
import { registerNotes } from "./features/notes/notes.controller";
import { countNotes, offerNotes } from "./features/notes/notes.service";
import { drawNotes } from "./features/notes/notes.view";
import { noteOldSkills } from "./features/notes/skills-note.service";
import { registerQuestions } from "./features/questions/questions.controller";
import { countQuestions, offerQuestions } from "./features/questions/questions.service";
import { drawQuestions } from "./features/questions/questions.view";
import { registerQuota } from "./features/quota/quota.controller";
import { loadQuota } from "./features/quota/quota.service";
import { drawQuota } from "./features/quota/quota.view";
import { registerReplies } from "./features/replies/replies.controller";
import { closeShow, forgetShow } from "./features/terrarium/show";
import { registerTerrarium } from "./features/terrarium/terrarium.controller";
import { forgetSceneSize } from "./features/terrarium/terrarium.repository";
import { drawTerrarium, hasTerrarium } from "./features/terrarium/terrarium.view";
import type { Kit } from "./ui/components";
import { Rows } from "./ui/components";

/**
 * Every feature of the mod, and where it takes part. A new one is a folder in
 * `features/` plus a line in each place below that it needs.
 *
 * The functions are named one by one because Claude Code loads a mod only when it
 * can see where `$` and `on` go: they can't be called through a list or an object.
 */
const TABS = [
  { name: "agents", label: "Agents" },
  { name: "files", label: "Files" },
  { name: "network", label: "Network" },
  { name: "terrarium", label: "✿" },
  { name: "questions", label: "Questions" },
  { name: "notes", label: "✎" },
] as const;

type TabName = (typeof TABS)[number]["name"];

/** The hooks of each feature. */
export function registerFeatures(on: On): void {
  registerCapture(on);
  registerFill(on);
  registerAgents(on);
  registerNetwork(on);
  registerQuestions(on);
  registerNotes(on);
  registerQuota(on);
  registerPreview(on);
  registerTerrarium(on);
  registerReplies(on);
}

/** What a feature sets up when the session starts: its commands, its tools, a clean slate. */
export async function startFeatures($: EngineInterface, isTerminal: boolean): Promise<void> {
  forgetShow();
  await offerNetworkCommand($);
  await offerQuestions($).catch(() => undefined);
  await offerNotes($).catch(() => undefined);
  await noteOldSkills($).catch(() => undefined);
  await forgetSceneSize($).catch(() => undefined);
  if (isTerminal) {
    hearCtrlClicks($);
  }
}

/** What a feature forgets when the conversation is cleared or another one is resumed. */
export async function forgetConversation($: EngineInterface): Promise<void> {
  await forgetRecords($);
  await forgetFill($);
  await forgetAgents($);
  await closeCall($);
  await closePreview($);
}

/** Work a feature does every few seconds, whether or not the pane is drawn. */
export async function updateFeatures($: EngineInterface): Promise<void> {
  await checkRuns($);
}

/** Whether the pane shows a clock that runs, so it is drawn every few seconds. */
export function isAnythingRunning($: EngineInterface): Promise<boolean> {
  return hasRunningAgents($);
}

/** The tabs to show, each with the number next to its name. */
export async function listTabs($: EngineInterface, { kit }: PaneView): Promise<readonly Tab[]> {
  const badges: Partial<Record<TabName, number>> = { questions: await countQuestions($), notes: await countNotes($) };
  return tabsOn(kit).map((tab) => ({
    ...tab,
    badge: badges[tab.name] ?? 0,
    isBadgeDim: tab.name === "notes",
  }));
}

/** The view on a tab that is there. A session can hold one that an update took away, or that this pane has no room for. */
export function onKnownTab(view: PaneView): PaneView {
  return { ...view, tab: tabOf(view) };
}

/** Whether the tab's content is as high as the room and loses its top in a low one. */
export function fillsRoom(view: PaneView): boolean {
  return tabOf(view) === "terrarium";
}

export async function drawTab($: EngineInterface, view: PaneView): Promise<RenderElement[]> {
  const name = tabOf(view);
  if (name !== "terrarium" && view.kit.isTerminal) {
    closeShow();
  }
  switch (name) {
    case "agents":
      return drawAgents($, view);
    case "files":
      return (await hasPreview($)) ? drawPreview($, view) : drawFiles($, view);
    case "network":
      return drawNetwork($, view, await serversGroup($, view));
    case "terrarium":
      return drawTerrarium($, view);
    case "questions":
      return drawQuestions($, view);
    case "notes":
      return drawNotes($, view);
  }
}

/** What stays under every tab, and how many rows it takes. */
export async function drawUnderTabs(
  $: EngineInterface,
  view: PaneView,
): Promise<{ meters: RenderElement; rows: number }> {
  const fill = await drawFill($, view);
  const limits = await loadQuota($, view.now);
  // Without a reading of the limits one row says so.
  const rows = fill.length + Math.max(1, limits.length);
  return { meters: Rows(view.kit, [...fill, await drawQuota($, view)]), rows };
}

function tabOf({ kit, tab }: PaneView): TabName {
  return tabsOn(kit).find(({ name }) => name === tab)?.name ?? TABS[0].name;
}

/** The terrarium has a tab only where it can show. */
function tabsOn(kit: Kit): readonly (typeof TABS)[number][] {
  return hasTerrarium(kit) ? TABS : TABS.filter(({ name }) => name !== "terrarium");
}

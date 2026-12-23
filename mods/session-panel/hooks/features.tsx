import type { EngineInterface, On, RenderElement } from "claude-code";

import type { Tab } from "./pane/pane.view";
import type { PaneView } from "./pane/pane.service";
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
import { drawMcp } from "./features/mcp/mcp.view";
import { registerNetwork } from "./features/network/network.controller";
import { forgetNetwork, offerNetworkCommand } from "./features/network/network.service";
import { drawNetwork } from "./features/network/network.view";
import { hearCtrlClicks } from "./features/preview/ctrl-clicks";
import { registerPreview } from "./features/preview/preview.controller";
import { closePreview, hasPreview } from "./features/preview/preview.service";
import { drawPreview } from "./features/preview/preview.view";
import { registerQuestions } from "./features/questions/questions.controller";
import { countQuestions, offerQuestions } from "./features/questions/questions.service";
import { drawQuestions } from "./features/questions/questions.view";
import { registerQuota } from "./features/quota/quota.controller";
import { drawQuota } from "./features/quota/quota.view";
import { registerReplies } from "./features/replies/replies.controller";
import { forgetShow } from "./features/terrarium/show";
import { registerTerrarium } from "./features/terrarium/terrarium.controller";
import { restoreScene } from "./features/terrarium/terrarium.service";
import { drawTerrarium } from "./features/terrarium/terrarium.view";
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
  { name: "mcp", label: "MCP" },
  { name: "questions", label: "Questions" },
] as const;

type TabName = (typeof TABS)[number]["name"];

/** The hooks of each feature. */
export function registerFeatures(on: On): void {
  registerCapture(on);
  registerFill(on);
  registerAgents(on);
  registerNetwork(on);
  registerQuestions(on);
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
  await restoreScene($).catch(() => undefined);
  if (isTerminal) {
    hearCtrlClicks($);
  }
}

/** What a feature forgets when the conversation is cleared or another one is resumed. */
export async function forgetConversation($: EngineInterface): Promise<void> {
  await forgetRecords($);
  await forgetFill($);
  await forgetAgents($);
  await forgetNetwork($);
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
export async function listTabs($: EngineInterface): Promise<readonly Tab[]> {
  const badges: Partial<Record<TabName, number>> = { questions: await countQuestions($) };
  return TABS.map((tab) => ({ ...tab, badge: badges[tab.name] ?? 0 }));
}

/** The view on a tab that is there. A session can still hold the name of one that an update took away. */
export function onKnownTab(view: PaneView): PaneView {
  return { ...view, tab: tabNamed(view.tab) };
}

export async function drawTab($: EngineInterface, view: PaneView): Promise<RenderElement[]> {
  const name = tabNamed(view.tab);
  switch (name) {
    case "agents":
      return drawAgents($, view);
    case "files":
      return (await hasPreview($)) ? drawPreview($, view) : drawFiles($, view);
    case "network":
      return drawNetwork($, view);
    case "mcp":
      return drawMcp($, view);
    case "questions":
      return drawQuestions($, view);
  }
}

/** The parts that stay under every tab, from top to bottom. */
export async function drawUnderTabs($: EngineInterface, view: PaneView): Promise<readonly (RenderElement | null)[]> {
  const isFileShown = tabNamed(view.tab) === "files" && (await hasPreview($));
  const limits = [...(await drawFill($, view)), await drawQuota($, view)];
  return [await drawTerrarium($, view, !isFileShown), Rows(view.kit, limits)];
}

function tabNamed(name: string): TabName {
  return TABS.find((tab) => tab.name === name)?.name ?? TABS[0].name;
}

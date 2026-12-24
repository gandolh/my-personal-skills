import type { EngineInterface } from "claude-code";

import { pressedSection } from "../../common/open-section";
import { showTab } from "../../pane/pane.service";
import type { AgentNode } from "./agent-tree";
import { changeOpenAgent } from "./agents.repository";
import { showAgent } from "./agents.service";

/** Claude shows the agent, and the tab follows Claude. Where Claude can't, the pane opens the agent's page by itself. */
export function openAgent($: EngineInterface, agent: Pick<AgentNode, "id" | "isListed">): () => Promise<void> {
  return async function onPress() {
    const isViewed = agent.isListed && (await viewAgent($, agent.id));
    await showAgent($, isViewed ? "" : agent.id);
  };
}

export function openMain($: EngineInterface): () => Promise<void> {
  return function onPress() {
    return showAgent($, "main");
  };
}

export function openQuestions($: EngineInterface): () => Promise<void> {
  return function onPress() {
    return showTab($, "questions");
  };
}

/** Back to the list, and to the main conversation in Claude. Escape would stop an agent that runs. */
export function goBack($: EngineInterface, viewedAgent: string): () => Promise<void> {
  return async function onPress() {
    await showAgent($, "");
    if (viewedAgent !== "") {
      await $.ui.view({}).catch(() => undefined);
    }
  };
}

/** Opens a section of an agent's page, or folds it again. */
export function toggleSection($: EngineInterface, of: string): (key: string) => () => Promise<void> {
  return function toggle(key: string) {
    return () => changeOpenAgent($, ({ section }) => ({ section: pressedSection(section, of, key) }));
  };
}

/** Turns a section of an agent's page. */
export function turnSection($: EngineInterface, of: string): (key: string) => (page: number) => Promise<void> {
  return function turn(key: string) {
    return (page: number) => changeOpenAgent($, () => ({ section: { of, key, page } }));
  };
}

/** Shows all of the prompt, or its first rows again. */
export function toggleWholePrompt($: EngineInterface): () => Promise<void> {
  return function onPress() {
    return changeOpenAgent($, (open) => ({ isPromptWhole: !open.isPromptWhole }));
  };
}

export function toggleWholeReport($: EngineInterface): () => Promise<void> {
  return function onPress() {
    return changeOpenAgent($, (open) => ({ isReportWhole: !open.isReportWhole }));
  };
}

async function viewAgent($: EngineInterface, agentId: string): Promise<boolean> {
  try {
    const { deny } = await $.ui.view({ agentId });
    return deny === undefined;
  } catch {
    return false;
  }
}

import type { EngineInterface } from "claude-code";

import type { ContextLimits, OpenAgent, UseRecord } from "../../../types";
import { sessionStatus } from "../../common/session";
import type { PaneView } from "../../pane/pane.service";
import { readUses } from "../capture/capture.service";
import type { Fill } from "../fill/fill.service";
import { loadFill, loadLimits } from "../fill/fill.service";
import { countQuestions } from "../questions/questions.service";
import type { MainState } from "./agent-groups";
import { mainState } from "./agent-groups";
import type { AgentNames } from "./agent-names";
import { loadAgentNames } from "./agent-names";
import type { AgentNode } from "./agent-tree";
import { flatten } from "./agent-tree";
import { readOpenAgent } from "./agents.repository";
import { loadAgentTree } from "./agents.service";

/** Everything the Agents tab draws from. */
export type AgentsView = PaneView & {
  /** The agents no other agent here started, each with its children. */
  roots: readonly AgentNode[];
  all: readonly AgentNode[];
  uses: readonly UseRecord[];
  names: AgentNames;
  main: MainState;
  open: OpenAgent;
  /** How full the main conversation is; null before its first answer. */
  fill: Fill | null;
  /** Where the session is compacted; null before the engine has told. */
  limits: ContextLimits | null;
};

export async function loadAgentsView($: EngineInterface, view: PaneView): Promise<AgentsView> {
  const roots = await loadAgentTree($);
  return {
    ...view,
    roots,
    all: flatten(roots),
    uses: await readUses($),
    names: await loadAgentNames($),
    main: mainState(await sessionStatus($), await countQuestions($)),
    open: await readOpenAgent($),
    fill: await loadFill($),
    limits: await loadLimits($),
  };
}

/** What one agent did: `main` for the main conversation. */
export function usesOf(context: AgentsView, id: string): readonly UseRecord[] {
  const agent = id === "main" ? "" : id;
  return context.uses.filter((use) => use.agent === agent);
}

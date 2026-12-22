import type { EngineInterface, RenderElement } from "claude-code";

import { countOf, joinMeta, repeatText, shortFolder } from "../../common/format";
import { toggleFold } from "../../pane/pane.actions";
import type { PaneView } from "../../pane/pane.service";
import { isFolded } from "../../pane/pane.service";
import { Aside, Note, Rows, Section, UseRow } from "../../ui/components";
import type { AgentNames } from "../agents/agent-names";
import { agentTag, loadAgentNames } from "../agents/agent-names";
import { readUses } from "../capture/capture.service";
import { isSearch } from "../capture/tool-uses";
import type { UseGroup } from "../capture/use-marks";
import { failedTone, fileCount, fileRank, groupMark, groupUses, isFailed, timeText } from "../capture/use-marks";
import { showPreview } from "../preview/preview.service";

const FILE_ROWS = 150;

type FilesView = PaneView & { names: AgentNames };

export async function drawFiles($: EngineInterface, view: PaneView): Promise<RenderElement[]> {
  const context: FilesView = { ...view, names: await loadAgentNames($) };
  const files = (await readUses($)).filter((use) => use.kind === "file");
  if (files.length === 0) {
    return [Note(context.kit, "No files yet.")];
  }
  const newestFiles = groupUses(files, (use) => use.target);
  const shown = new Set(newestFiles.slice(0, FILE_ROWS).map((file) => file.key));
  const sections = byRank(
    groupUses(
      files.filter((use) => shown.has(use.target)),
      (use) => use.folder,
    ),
    folderRank,
  ).map((folder) => folderSection($, context, folder));
  const hidden = newestFiles.length - FILE_ROWS;
  if (hidden > 0) {
    sections.push(Note(context.kit, `${countOf(hidden, "older file", "older files")} not shown`));
  }
  return sections;
}

function folderSection($: EngineInterface, context: FilesView, folder: UseGroup): RenderElement {
  const key = `folder:${folder.key}`;
  return Section(context.kit, {
    foldKey: key,
    title: folderTitle(folder.key),
    meta: joinMeta(String(fileCount(folder.uses)), timeText(context.now, folder.last)),
    isFolded: isFolded(context, key),
    onToggle: toggleFold($, key),
    rows: byRank(
      groupUses(folder.uses, (use) => use.label),
      (file) => fileRank(file.uses),
    ).map((file) => fileRow($, context, file)),
  });
}

function fileRow($: EngineInterface, context: FilesView, file: UseGroup): RenderElement {
  const newest = file.uses[file.uses.length - 1] ?? file.last;
  const row = fileLine($, context, file);
  if (!isFailed(newest) || newest.summary === "") {
    return row;
  }
  return Rows(context.kit, [row, Aside(context.kit, { text: newest.summary, isDim: false })]);
}

function fileLine($: EngineInterface, context: FilesView, file: UseGroup): RenderElement {
  const mark = groupMark(context.kit, file.uses);
  return UseRow(context.kit, {
    lead: "",
    mark: mark.mark,
    markTone: mark.tone,
    isStrong: mark.isStrong,
    label: file.key,
    labelTone: failedTone(file.uses[file.uses.length - 1] ?? file.last),
    truncate: "truncate-middle",
    detail: null,
    meta: joinMeta(
      agentTag(context.names, file.last.agent),
      joinMeta(repeatText(file.uses.length), timeText(context.now, file.last)),
    ),
    press: canOpen(context, file)
      ? { key: `file:${file.last.target}`, onPress: () => showPreview($, file.last.target) }
      : undefined,
  });
}

function folderTitle(folder: string): string {
  if (folder === ".") {
    return "Project root";
  }
  return shortFolder(folder);
}

function byRank(groups: readonly UseGroup[], rankOf: (group: UseGroup) => number): UseGroup[] {
  return groups
    .map((group, index) => ({ group, index, rank: rankOf(group) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((ranked) => ranked.group);
}

function folderRank(folder: UseGroup): number {
  const files = groupUses(folder.uses, (use) => use.label);
  return Math.min(...files.map((file) => fileRank(file.uses)));
}

/** Elsewhere a button would outshine its row, and VS Code opens files in its own editor. */
function canOpen({ kit }: FilesView, { last }: UseGroup): boolean {
  return kit.isTerminal && !isSearch(last);
}

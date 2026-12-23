import type { EngineInterface, RenderElement } from "claude-code";

import type { CallRecord } from "../../../types";
import type { PaneView } from "../../pane/pane.service";
import { toggleFold } from "../../pane/pane.actions";
import { isFolded } from "../../pane/pane.service";
import type { Kit, Tone } from "../../ui/components";
import type { ListGroup } from "../../ui/pages";
import { Rows, Section, UseRow } from "../../ui/components";
import { readCalls } from "../capture/capture.service";
import type { McpServer } from "./mcp.service";
import { loadServers } from "./mcp.service";

/** In the pane's list of folds this key means open: the section starts folded. */
const OPEN = "mcp:open";

const LOOKS: Record<McpServer["state"], { mark: string; tone: Tone; word: string }> = {
  connected: { mark: "●", tone: "success", word: "" },
  pending: { mark: "…", tone: "suggestion", word: "connecting" },
  failed: { mark: "✗", tone: "error", word: "failed" },
  "needs-auth": { mark: "○", tone: "subtle", word: "sign in" },
  disabled: { mark: "○", tone: "subtle", word: "off" },
};

const ORDER: readonly McpServer["state"][] = ["failed", "needs-auth", "connected", "pending", "disabled"];

type ServerList = { names: ReadonlyMap<string, string>; calls: ReadonlyMap<string, number> };

/** The servers of the session, for the end of the Network tab. One that needs a look shows while it is folded. */
export async function serversGroup($: EngineInterface, view: PaneView): Promise<ListGroup | null> {
  const { kit } = view;
  const servers = await loadServers($);
  if (servers.length === 0) {
    return null;
  }
  const list: ServerList = { names: shownNames(servers), calls: callsByServer(await readCalls($)) };
  const ordered = ORDER.flatMap((state) =>
    servers.filter((server) => server.state === state).sort((a, b) => byUse(list, a, b)),
  );
  const isClosed = kit.isTerminal && !isFolded(view, OPEN);
  const section = {
    foldKey: OPEN,
    title: "MCP servers",
    meta: String(servers.length),
    isFolded: isClosed,
    onToggle: toggleFold($, OPEN),
  };
  return {
    headingRows: 1,
    blocks: (isClosed ? ordered.filter(needsLook) : ordered).map((server) => ({
      element: serverRow(kit, list, server),
      rows: 1,
    })),
    // A section that is folded draws no rows of its own.
    draw: (rows) =>
      isClosed ? Rows(kit, [Section(kit, { ...section, rows: [] }), ...rows]) : Section(kit, { ...section, rows }),
  };
}

function needsLook({ state }: McpServer): boolean {
  return state === "failed" || state === "needs-auth";
}

function serverRow(kit: Kit, list: ServerList, server: McpServer): RenderElement {
  const look = LOOKS[server.state];
  return UseRow(kit, {
    lead: "",
    mark: look.mark,
    markTone: look.tone,
    isStrong: false,
    label: nameOf(list.names, server),
    truncate: "truncate-end",
    detail: null,
    meta: server.state === "connected" ? countText(useCount(list, server)) : look.word,
  });
}

function countText(count: number): string {
  return count === 0 ? "" : `×${count}`;
}

function useCount(list: ServerList, server: McpServer): number {
  return list.calls.get(plain(server.name)) ?? 0;
}

function byUse(list: ServerList, a: McpServer, b: McpServer): number {
  return useCount(list, b) - useCount(list, a) || nameOf(list.names, a).localeCompare(nameOf(list.names, b));
}

function callsByServer(calls: readonly CallRecord[]): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const call of calls) {
    if (call.via === "MCP") {
      const key = plain(call.group);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
}

function plain(name: string): string {
  return name.replace(/[^a-zA-Z0-9]/g, "_").toLowerCase();
}

function shownNames(servers: readonly McpServer[]): Map<string, string> {
  const short = servers.map((server) => shortName(server.name));
  return new Map(
    servers.map((server, index) => {
      const name = short[index] ?? server.name;
      const isShared = short.filter((other) => other === name).length > 1;
      return [server.name, isShared ? server.name : name];
    }),
  );
}

function shortName(name: string): string {
  if (name.startsWith("plugin:")) {
    return name.slice(name.lastIndexOf(":") + 1);
  }
  return name.replace(/^claude\.ai /, "");
}

function nameOf(names: ReadonlyMap<string, string>, server: McpServer): string {
  return names.get(server.name) ?? server.name;
}

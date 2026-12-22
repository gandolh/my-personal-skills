import type { EngineInterface, RenderElement } from "claude-code";

import type { CallRecord } from "../../../types";
import type { PaneView } from "../../pane/pane.service";
import { toggleFold } from "../../pane/pane.actions";
import { isFolded } from "../../pane/pane.service";
import type { Kit, Tone } from "../../ui/components";
import { Note, Rows, Section, UseRow } from "../../ui/components";
import { readCalls } from "../capture/capture.service";
import type { McpServer } from "./mcp.service";
import { loadServers } from "./mcp.service";

const OFF_OPEN = "mcp:open";

const OFF_WORDS: Record<McpServer["state"], string> = {
  connected: "",
  pending: "connecting",
  failed: "failed",
  "needs-auth": "sign in",
  disabled: "off",
};

const OFF_ORDER: readonly McpServer["state"][] = ["failed", "needs-auth", "disabled"];

export async function drawMcp($: EngineInterface, view: PaneView): Promise<RenderElement[]> {
  const { kit } = view;
  const servers = await loadServers($);
  if (servers.length === 0) {
    return [Note(kit, "No MCP servers.")];
  }
  const names = shownNames(servers);
  const calls = callsByServer(await readCalls($));
  const on = servers
    .filter((server) => server.state === "connected")
    .map((server) => ({ server, count: calls.get(plain(server.name)) ?? 0 }))
    .sort((a, b) => b.count - a.count || byName(names, a.server, b.server));
  const sections: RenderElement[] = [
    Rows(kit, [
      ...on.map((row) =>
        serverRow(kit, "●", "success", nameOf(names, row.server), {
          meta: countText(row.count),
        }),
      ),
      ...servers
        .filter((server) => server.state === "pending")
        .map((server) =>
          serverRow(kit, "…", "suggestion", nameOf(names, server), {
            meta: OFF_WORDS.pending,
          }),
        ),
    ]),
  ];
  if (on.length === 0) {
    sections.unshift(Note(kit, "None connected."));
  }
  const off = OFF_ORDER.flatMap((state) =>
    servers.filter((server) => server.state === state).sort((a, b) => byName(names, a, b)),
  );
  if (off.length > 0) {
    sections.push(offSection($, view, off, names));
  }
  return sections;
}

function offSection(
  $: EngineInterface,
  view: PaneView,
  off: readonly McpServer[],
  names: ReadonlyMap<string, string>,
): RenderElement {
  const { kit } = view;
  return Section(kit, {
    foldKey: OFF_OPEN,
    title: "Not connected",
    meta: String(off.length),
    isFolded: !isFolded(view, OFF_OPEN),
    onToggle: toggleFold($, OFF_OPEN),
    rows: off.map((server) =>
      serverRow(kit, offMark(server), offTone(server), nameOf(names, server), {
        meta: OFF_WORDS[server.state],
      }),
    ),
  });
}

function serverRow(kit: Kit, mark: string, markTone: Tone, label: string, row: { meta: string }): RenderElement {
  return UseRow(kit, {
    lead: "",
    mark,
    markTone,
    isStrong: false,
    label,
    truncate: "truncate-end",
    detail: null,
    meta: row.meta,
  });
}

function offMark(server: McpServer): string {
  if (server.state === "failed") {
    return "✗";
  }
  return "○";
}

function offTone(server: McpServer): Tone {
  if (server.state === "failed") {
    return "error";
  }
  return "subtle";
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

function countText(count: number): string {
  if (count === 0) {
    return "";
  }
  return `×${count}`;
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

function byName(names: ReadonlyMap<string, string>, a: McpServer, b: McpServer): number {
  return nameOf(names, a).localeCompare(nameOf(names, b));
}

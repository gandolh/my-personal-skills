import type { UseKind, UseOp, UseOutcome } from "../../../types";
import { baseName, oneLine } from "../../common/format";
import { mask } from "../../common/masking";
import { mcpNames } from "./network/mcp-calls";

export type UseShape = {
  kind: UseKind;
  op: UseOp;
  target: string;
  folder: string;
  label: string;
};

const FILE_READ_TOOLS = new Set(["Read"]);

const FILE_WRITE_TOOLS = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);

const FILE_SEARCH_TOOLS = new Set(["Grep", "Glob"]);

const COMMAND_TOOLS = new Set(["Bash", "PowerShell"]);

const AGENT_TOOLS = new Set(["Agent", "Task"]);

export function shapeUse(tool: string, args: Record<string, unknown>, root: string): UseShape | null {
  if (FILE_READ_TOOLS.has(tool)) {
    return fileUse("read", textArg(args, "file_path"), root);
  }
  if (FILE_WRITE_TOOLS.has(tool)) {
    return fileUse("write", firstText(args, ["file_path", "notebook_path"]), root);
  }
  if (FILE_SEARCH_TOOLS.has(tool)) {
    return searchUse(tool, args, root);
  }
  if (COMMAND_TOOLS.has(tool)) {
    return commandUse(textArg(args, "command"));
  }
  if (tool === "WebFetch") {
    return netUse(textArg(args, "url"));
  }
  if (tool === "WebSearch") {
    return netUse(`search ${textArg(args, "query")}`);
  }
  if (AGENT_TOOLS.has(tool)) {
    return agentUse(args);
  }
  if (tool === "Skill") {
    return skillUse(textArg(args, "skill"));
  }
  return mcpUse(tool);
}

export function isSearch(use: { kind: UseKind; tool: string }): boolean {
  return use.kind === "file" && FILE_SEARCH_TOOLS.has(use.tool);
}

export function outcomeOf(result: { isError?: boolean; deny?: string }): UseOutcome {
  if (result.deny !== undefined) {
    return "denied";
  }
  if (result.isError === true) {
    return "error";
  }
  return "ok";
}

export function relativePath(root: string, path: string): string {
  if (root === "") {
    return path;
  }
  if (path === root) {
    return ".";
  }
  if (path.startsWith(`${root}/`)) {
    return path.slice(root.length + 1);
  }
  return path;
}

export function folderOf(path: string): string {
  const slash = path.lastIndexOf("/");
  if (slash === -1) {
    return ".";
  }
  if (slash === 0) {
    return "/";
  }
  return path.slice(0, slash);
}

export function callIdOf(useId: string, index: number): string {
  return `${useId}:${index}`;
}

export function useIdOf(callId: string): string {
  return callId.slice(0, callId.lastIndexOf(":"));
}

function slashed(path: string): string {
  return path.replace(/\\/g, "/");
}

function textArg(args: Record<string, unknown>, name: string): string {
  const value = args[name];
  if (typeof value === "string") {
    return value;
  }
  return "";
}

function firstText(args: Record<string, unknown>, names: readonly string[]): string {
  for (const name of names) {
    const value = textArg(args, name);
    if (value !== "") {
      return value;
    }
  }
  return "";
}

function fileUse(op: UseOp, path: string, root: string): UseShape | null {
  if (path === "") {
    return null;
  }
  const target = mask(relativePath(slashed(root), slashed(path)));
  return {
    kind: "file",
    op,
    target,
    folder: folderOf(target),
    label: baseName(target),
  };
}

function searchUse(tool: string, args: Record<string, unknown>, root: string): UseShape {
  const folder = mask(relativePath(slashed(root), slashed(textArg(args, "path")))) || ".";
  const pattern = oneLine(mask(textArg(args, "pattern")));
  return {
    kind: "file",
    op: "read",
    target: folder,
    folder,
    label: `${tool.toLowerCase()} ${pattern}`,
  };
}

function commandUse(command: string): UseShape | null {
  if (command === "") {
    return null;
  }
  const target = oneLine(mask(command));
  return { kind: "command", op: "exec", target, folder: "", label: target };
}

function netUse(text: string): UseShape {
  const target = oneLine(mask(text));
  return { kind: "net", op: "call", target, folder: "", label: target };
}

function agentUse(args: Record<string, unknown>): UseShape {
  const type = textArg(args, "subagent_type") || "agent";
  const description = oneLine(mask(textArg(args, "description")));
  return {
    kind: "agent",
    op: "call",
    target: type,
    folder: "",
    label: joinLabel(type, description),
  };
}

function joinLabel(head: string, tail: string): string {
  if (tail === "") {
    return head;
  }
  return `${head}: ${tail}`;
}

function skillUse(skill: string): UseShape | null {
  if (skill === "") {
    return null;
  }
  return { kind: "skill", op: "call", target: skill, folder: "", label: skill };
}

function mcpUse(tool: string): UseShape | null {
  const names = mcpNames(tool);
  if (names === undefined) {
    return null;
  }
  const target = `${names.server} ${names.name}`;
  return { kind: "mcp", op: "call", target, folder: "", label: target };
}

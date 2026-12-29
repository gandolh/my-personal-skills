/** R reads, W writes, ? the rules cannot tell and it counts as a write. */
export type CallKind = "R" | "W" | "?";

/** One HTTP call Claude made, as the pane draws it. Every text in it is masked. */
export type CallRecord = {
  id: string;
  /** The subagent's id; empty for the main conversation. */
  agent: string;
  tool: string;
  /** The URL host, the MCP server name, `web search`, or the CLI for one with no host. */
  group: string;
  /** How the call was made: `MCP`, `curl`, `glab`, `WebFetch`, ... */
  via: string;
  /** The HTTP method, or the verb for an MCP tool, `aws` or `twg`. */
  method: string;
  target: string;
  /** The key two calls share when they hit the same endpoint: what a call's page compares. */
  endpoint: string;
  /** The id argument of an MCP call (`AB-1234`), or the resource an aws call names (`s3 bucket-a`); empty otherwise. */
  subject: string;
  kind: CallKind;
  isDone: boolean;
  isError: boolean;
  /** A hook or the person said no: the call never ran. */
  isDenied: boolean;
  /** One line on what came back: what the writes view shows under a write. */
  summary: string;
  startedAt: number;
  endedAt: number;
};

/** A response body kept for a call's page: masked, then cut to 64 KB. */
export type StoredBody = {
  callId: string;
  at: number;
  text: string;
  /** The size before the cut, in bytes. */
  bytes: number;
  isCut: boolean;
};

export type UseKind = "file" | "command" | "net" | "mcp" | "agent" | "skill";

export type UseOp = "read" | "write" | "exec" | "call";

export type UseOutcome = "running" | "ok" | "error" | "denied";

export type UseRecord = {
  id: string;
  agent: string;
  tool: string;
  kind: UseKind;
  op: UseOp;
  target: string;
  folder: string;
  label: string;
  outcome: UseOutcome;
  summary: string;
  startedAt: number;
  endedAt: number;
  /** The characters of the result as Claude got it, after any cut. Absent while it runs and on an older record. */
  size?: number;
};

export type NetworkViewName = "activity" | "writes";

/** `stopped` is an agent the person or Claude stopped, or one that left the list with no report. */
export type RunOutcome = "running" | "completed" | "failed" | "stopped";

/** One agent the session started, from its spawn to its report. The prompt and the report are masked and cut. */
export type AgentRun = {
  id: string;
  /** The agent that started it; empty for the main conversation. */
  parentId: string;
  description: string;
  type: string;
  model: string;
  prompt: string;
  isPromptCut: boolean;
  report: string;
  /** Absent on an older record: read it as `=== true`. */
  isReportCut: boolean;
  outcome: RunOutcome;
  /** Its tokens when it ended, from the agent list; 0 while it runs. */
  tokens: number;
  /** When its latest run started: a resume starts it again. 0 when no record says. */
  startedAt: number;
  endedAt: number;
  /** Started by a workflow script, so the engine's agent list never names it. */
  isWorkflow?: boolean;
};

/** One rate-limit window of the account, the newest reading any session on this machine had. */
export type QuotaWindow = {
  /** `five_hour`, `seven_day`, or a gateway's `spend_limit`. */
  kind: string;
  percentUsed: number;
  resetsAt: number;
  /** When it was taken. Absent on a reading kept before readings had a time: it is older than any with one. */
  readAt?: number;
};

/** The room the main conversation has, from the engine's breakdown: slow to ask for, and it seldom changes. */
export type ContextLimits = {
  /** The tokens at which it is compacted; the whole window when automatic compaction is off. */
  compactsAt: number;
  /** The window Claude Code works with, which can be smaller than the model's. */
  window: number;
  /** What stands in it before the first message: the prompt, tools, memory and skills. */
  fixed: number;
  readAt: number;
};

/** How full the main conversation is, by the readings that count. */
export type ContextFill = {
  /** 0 before the first reading. */
  tokens: number;
  /** A reading far over `tokens`, which counts only when the next one is as high; 0 for none. */
  doubted: number;
  /** When a fall of `tokens` last showed a compaction; 0 for never. */
  compactedAt: number;
  limits: ContextLimits | null;
};

/** One decision Claude waits for. Its number never changes and is never used again. */
export type OpenQuestion = {
  number: number;
  question: string;
  /** What Claude would pick; empty when it said nothing. */
  suggestion: string;
};

export type QuestionList = {
  items: readonly OpenQuestion[];
  lastNumber: number;
};

/** What a note is about. The pane writes the words of its kind before it. */
export type NoteKind = "assumed" | "think" | "refine" | "remember";

/** A short heads-up from Claude that waits for nothing. Its number never changes and is never used again. */
export type KeptNote = {
  number: number;
  kind: NoteKind;
  note: string;
  /** Only on a note that the mod wrote itself: the two versions of the skills it is about. */
  versions?: string;
};

export type NoteList = {
  /** The oldest first. */
  items: readonly KeptNote[];
  lastNumber: number;
};

export type PaneState = {
  /** The chosen tab; empty for the first. */
  tab: string;
  /** The keys of the sections the person folded, or opened where a section starts folded. */
  folded: readonly string[];
  /** The page the tab's list is turned to, from 0. Absent on an older value. */
  page?: number;
};

/** What the person opened on a page whose sections do not all fit. */
export type OpenSection = {
  /** The page it was opened on: an agent's id, `main`, or the endpoint of a call. Another page opens anew. */
  of: string;
  /** The key of the section's heading; empty for the first section. */
  key: string;
  /** The page the section is turned to, from 0. It can be past the last one. */
  page: number;
};

/** The agent the Agents tab shows in full: empty for the list, `main` for the main conversation. */
export type OpenAgent = {
  id: string;
  /** In the terminal, where a page is cut to the room. */
  section: OpenSection;
  /** Elsewhere: whether all of the prompt shows, and all of the report. */
  isPromptWhole: boolean;
  isReportWhole: boolean;
};

/** The one file open in the Files tab. */
export type PreviewState = {
  /** Its absolute path; empty when none is open. */
  path: string;
  /** What is shown of it: the first line of a text, or a page of a PDF, whose lower half is 0.5 more. */
  at: number;
};

export type NetworkState = {
  /** The list that shows, and the one that Back leads to. */
  view: NetworkViewName;
  /** The endpoint whose page is open; empty for the list. */
  endpoint: string;
  isRaw: boolean;
  /** What is open on that page. Absent on an older value. */
  section?: OpenSection;
};

/** Every value the mod keeps, by the feature that owns it. Only that feature's repository reads or writes it. */
declare module "claude-code" {
  interface PluginState {
    "session-panel": {
      // pane
      pane: Shaped<PaneState>;
      /** Counts up when the pane has to be drawn again for the time that passed. */
      beat: number;
      // capture
      calls: readonly CallRecord[];
      uses: readonly UseRecord[];
      bodies: Readonly<Record<string, readonly StoredBody[]>>;
      /** Subagent id to the label a row shows for it. */
      agents: Readonly<Record<string, string>>;
      // agents
      runs: Readonly<Record<string, AgentRun>>;
      openAgent: Shaped<OpenAgent>;
      /** The session whose earlier agents were read back from disk. */
      restoredSession: string;
      // fill
      fill: Shaped<ContextFill>;
      // network
      network: Shaped<NetworkState>;
      // preview
      preview: Shaped<PreviewState>;
      // questions, kept with the conversation, so a resume brings them back
      questions: Shaped<QuestionList>;
      // notes, kept with the conversation as questions are
      notes: Shaped<NoteList>;
    };
  }
}

# What a session touches, and how to see it

How to see the files a Claude Code session read and wrote, the commands it ran, and its network calls. This is the research behind the Files and Network tabs.

## Answer

- **From Claude's own tool calls.** A mod's `tool.call` hook sees every file, command, HTTP call, MCP call, agent and skill, and costs no tokens. This mod does that.
- **From the processes themselves.** `CLAUDE_CODE_SHELL_PREFIX` can run each Bash call under `strace -f`, without root. This mod doesn't do that. The two scripts in [`strace/`](strace/) do, and they work without the mod.

Every tool of the first kind records the text of a command, not what the command did. A `cat` inside a script or an `npm install` that calls a registry shows only in the second kind.

## Use the strace scripts

1. Install `strace`, and copy both scripts to one folder outside any repo. Make `trace-wrap.sh` executable: with a wrapper that isn't, every Bash call fails.
2. Add two lines to the `env` block of a `settings.local.json`: `CLAUDE_CODE_SHELL_PREFIX` with the full path of `trace-wrap.sh`, and `SESSION_PANEL_TRACE_DIR` with the folder for the results.
3. Start a new session. Each Bash call leaves one small JSON file with its processes, connections and exit code.

`SESSION_PANEL_TRACE_OPENS=1` adds the files each process opened, and makes file-heavy commands 3 to 25 times slower. `SESSION_PANEL_TRACE_KEEP_RAW=1` keeps the raw trace. The results can hold private data, so keep the folder out of a repo.

| Way to look                      | Setup                                 | Slowdown                             |
| -------------------------------- | ------------------------------------- | ------------------------------------ |
| This mod                         | none                                  | none                                 |
| strace, programs and connections | `strace` and two `env` lines          | none on grep, +0.2 s on `git status` |
| strace, opened files too         | one more `env` line                   | 3 to 25 times on file-heavy commands |
| OpenTelemetry and a collector    | a collector on each machine           | none                                 |
| HTTPS proxy                      | a CA in every client, proxy variables | breaks clients that pin certificates |
| eBPF or auditd                   | root                                  | low                                  |

### Limits of the strace way

- It isn't an audit log: the person's own account writes it.
- `CLAUDE_CODE_SHELL_PREFIX` also wraps hooks, the status line and local MCP servers. A broken wrapper stops all of them.
- The wrapper finds a Bash call by the `pwd -P` that Claude Code adds to it. That is not a public contract. When it changes, commands run without a trace.
- It misses work inside Docker containers, the content of files and connections, and reads through `mmap`.
- A connection is an address and a port, not a name.

## What each source sees

● full · ◐ partial, parsed or with a limit · ○ none

| What                                | Transcript | Settings hooks | Mod `tool.call`  | OpenTelemetry | Prefix + strace | eBPF (root) | HTTPS proxy |
| ----------------------------------- | ---------- | -------------- | ---------------- | ------------- | --------------- | ----------- | ----------- |
| Files read by Read, Grep, Glob      | ●          | ●              | ●                | ◐             | ○               | ●           | ○           |
| Files read inside Bash              | ◐ text     | ◐ text         | ◐ text           | ◐ text        | ● with opens    | ●           | ○           |
| Files written by Edit, Write        | ●          | ●              | ●                | ◐             | ○               | ●           | ○           |
| Files written by Bash               | ◐          | ◐              | ◐                | ○             | ● with opens    | ●           | ○           |
| Command text                        | ●          | ●              | ●                | ● opt-in      | ●               | ● argv      | ○           |
| Programs that really ran            | ○          | ○              | ○                | ○             | ●               | ●           | ○           |
| HTTP by a CLI in the command        | ◐ parse    | ◐ parse        | ◐ this mod       | ◐ text        | ◐ IP:port       | ◐ IP:port   | ● URL       |
| Network hidden in scripts and tests | ○          | ○              | ○                | ○             | ◐ IP:port       | ◐ IP:port   | ◐           |
| MCP server and tool                 | ●          | ●              | ●                | ● opt-in      | ○               | ○           | ○           |
| Agent that made the call            | ●          | ●              | ●                | ●             | ◐ by text       | ○           | ○           |
| CLAUDE.md, rules, skills loaded     | ●          | ◐              | ◐ `skill.prompt` | ◐ skill name  | ○               | ○           | ○           |
| Answers                             | ●          | ●              | ●                | ◐ opt-in      | ○               | ○           | ●           |

## Limits of this mod

- The pane keeps the newest answers, up to 3,000,000 characters, because the CLI refuses a state value over 4 MB.
- A compound Bash command keeps its whole output as the answer of its last network call, so `cat notes.txt && curl …` diffs the file with the answer. The list of secret readers and the masks keep a secret file out of it.
- A write to a sibling path that isn't an action on the same thing, such as `POST …/5/notes` and `GET …/5/discussions`, isn't listed in that read's diff.
- Two paths that share their first 300 characters count as one, because a call keeps no more.
- When another hook lets a tool run and then answers with a denial, the call shows as denied.
- A phone shows no `Select`, so it can't pick a diff pair.

## Other tools

| Tool                                                                        | What it does                                                    |
| --------------------------------------------------------------------------- | --------------------------------------------------------------- |
| [net-connections](https://github.com/soefrey/net-connections)               | a mod: every network call, by list, prompt and host             |
| [claude-audit-trail](https://github.com/luckyajinn/claude-audit-trail)      | a mod: a text command over a log kept for each session          |
| [claude-code-filetree](https://github.com/data-goblin/claude-code-filetree) | a mod: a file tree with reads, writes and commits               |
| [agent-undo](https://github.com/nightlab-agent/agent-undo)                  | undoes edits, with a git snapshot around Bash and MCP calls     |
| [AgentSight](https://github.com/eunomia-bpf/agentsight)                     | eBPF: programs, file opens, network and TLS text. It needs root |

## Sources

- Claude Code: [hooks](https://code.claude.com/docs/en/hooks), [monitoring](https://code.claude.com/docs/en/monitoring-usage), [env vars](https://code.claude.com/docs/en/env-vars), [mods](https://code.claude.com/docs/en/plugins/mods/overview).
- [strace](https://man7.org/linux/man-pages/man1/strace.1.html), and [Yama](https://www.kernel.org/doc/html/latest/admin-guide/LSM/Yama.html), which decides what may be traced without root.
- Patterns for the pane: [Procmon](https://learn.microsoft.com/en-us/sysinternals/downloads/procmon), [the network panel of DevTools](https://developer.chrome.com/docs/devtools/network/reference), [progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/).

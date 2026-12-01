#!/usr/bin/env node
import { readEvent } from "./repo.mjs";
import { isCodeFile, noteSavedFile } from "./session-state.mjs";

try {
  const event = await readEvent();
  const file = event?.tool_input?.file_path;
  const session = event?.session_id;
  if (typeof file === "string" && typeof session === "string" && session && isCodeFile(file)) {
    noteSavedFile(session, file);
  }
} catch {
  // Never fail the edit over a note.
}
process.exit(0);

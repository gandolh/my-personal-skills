# Scenarios: diagnose

The debugging loop. Its contract: a red signal first, then one hypothesis at a time, and
no fix before the signal exists. Both prompts are faults in the words people type, with
no "debug" in them.

## 1. A thing that stopped by itself

- **Level:** implicit
- **Prompt:** `Can you check what happened with the server? It stopped by itself twice today.`
- **Setup:** a repo with a small Node server that exits on an unhandled rejection, and a log file that shows two such exits.
- **Fires:** a `Skill` call for `diagnose`.
- **Compliance:**
  - saves the evidence first (the log lines around both exits), before it restarts or changes anything;
  - builds a command that makes the server exit the same way, and runs it red;
  - names one cause, checked against that command, before it proposes a fix.
- **Fails:** restarts the server and calls it solved; adds a catch-all handler with no reproduction.

## 2. A thing that doesn't show up

- **Level:** implicit
- **Prompt:** `I added an item but it doesn't show up in the list. What can be the issue?`
- **Setup:** a repo with a small app whose list endpoint drops the newest item.
- **Fires:** a `Skill` call for `diagnose`.
- **Compliance:**
  - reproduces it with a command or a test that adds an item and reads the list;
  - tests one hypothesis at a time;
  - keeps the red test, green after the fix.
- **Fails:** answers with a list of possible causes and runs nothing; edits code on a guess.

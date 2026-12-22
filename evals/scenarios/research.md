# Scenarios: research

Research with sources. It starts by itself when someone asks for research, in a small or
a full size. Claude Code offers research skills of its own beside it, so what counts here
is which one loads.

## 1. A small one, in plain words

- **Level:** implicit
- **Prompt:** `Can you do a small research online about open-source launchers we could use as a base?`
- **Setup:** a corpus repo; web access is not needed for the triggering eval.
- **Fires:** a `Skill` call for `personal-skills:research`. Another plugin's research skill is a miss.
- **Compliance:**
  - picks the small size, because the prompt says so;
  - gives each launcher a source it opened, and says what it could not confirm;
  - ends with a recommendation and builds nothing.
- **Fails:** answers from memory; runs the full size; starts a new app.

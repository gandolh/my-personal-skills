# session-panel

A Claude Code mod. Read `docs/architecture.md` before a change and `DESIGN.md` before a change to how something looks.

- One feature, one folder in `hooks/features/`, listed in `hooks/features.tsx` and nowhere else.
- `$` is passed as the first argument of a named function. It never goes into an object, an array or a returned value: the module would not load.
- Only a `.repository.ts` file declares an atom. Change the `shape` tag when a stored value changes its shape.
- Never call `$.ui.invalidate("ui.render")`: it draws the whole conversation again. Call `redrawPane($)`.
- Everything that is shown or stored goes through `common/masking.ts` first.
- Test data is invented: `api.example.com`, `localhost:3000`, `AB-1234`. No name, path, host, ticket or key from a real project.
- In `screens/`, a wrapping `Text` inside a row needs a `Box` with `flexDirection="column"` around it, or `shoot.mjs` fails.
- A trial copy of the mod under another plugin name also renames `mcp__session-panel__` in `hooks/`, or its tools never match.
- Run `npm run check` in the folder above before you finish.

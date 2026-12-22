# How `check-base-ui` checks the rules

The checker ships in the library's `house-style/` folder and reaches each
repo with the rest of house-style, by `npm run house-style:sync`. Nobody
copies it by hand.

```sh
node vendor/house-style/bin/check-base-ui.mjs [--warn-only] [--version 1.9.0] [repo-root]
```

- `check:conventions` runs it, with `--warn-only` from the repo's harness
  brief until its own Base UI brief is done.
- What it counts: errors are rules 1, 2, 3, 5, 6 (arbitrary colours only),
  11, 14 (the key only) and 18; warnings are 9 and 10. Rules 4 and 7, inline `style` under 5, and
  radius, shadow and z literals under 6 are review only. A repo brief's
  "record the counts for rules 4-7" means counts found in review, not checker
  output.
- Each finding is one line, `file:line rule-N error|warning: message`. Exit
  0 when no error is left, 1 when one is, 2 when it can't check (a bad flag,
  a malformed `conventions.json`). Warnings never fail the run.
- The repo's `conventions.json` (root, `scripts/` or `tools/`) names the web
  roots as source folders (`web/src`, `apps/*/src`, `ui/app`). Inside each
  root, `ui` lists where Base UI may be imported (default `**/components/ui`
  and `**/features/*/ui`), and `stylesheet` names the one stylesheet
  (default `styles/index.css`).
- A finding the repo accepts is an exception there: the check, the rule
  number, the path, an optional `match`, and a `reason`. An exception
  without a reason is an error. An exception may also record a review-only
  rule's case (Ward's dark-only console under rule 14), so a reviewer finds
  it.
- Tests (`*.test.*`, `*.spec.*`, files under `test`, `tests`, `__tests__`,
  `testing` or `e2e`) are exempt from rules 3, 6, 9, 10, 11, 14 and 18.
- `ui` and `stylesheet` are per web root, one value each. A kit package whose
  components folder isn't `components/ui` (imbatranimOS: 18 findings), a
  token sheet shared by several roots, a lazy route's vendor sheet and a
  public-pages sheet (ward-auth, churchix's three token sheets) each take an
  exception with a reason. A repo whose one stylesheet stays at `src/index.css`
  sets `"stylesheet": "index.css"` (comercial-website) instead of an exception.
- Rule 9 skips an icon child inside a trigger (postern's `ComposeForm` and
  `SearchBox` warned on lucide icons until house-style 1.3.0): a name
  imported from an icon package, or one named `Icon` or `…Icon`. Another
  icon component still warns; it is a warning and stays one, don't except it.

The house-style package README has the full format.

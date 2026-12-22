# How `check-structure` and dependency-cruiser check the rules

`check-structure` ships in the library's `house-style/` folder and reaches
each repo with the rest of house-style, by `npm run house-style:sync`.

```sh
node vendor/house-style/bin/check-structure.mjs [--warn-only] [repo-root]
```

- `check:conventions` runs knip, `depcruise` on the source folders, then the
  two checkers. `check-structure` keeps `--warn-only` from the repo's
  harness brief until its server brief.
- Each finding is one line, `file:line rule-N error|warning: message`.
  Exit 0 when no error is left, 1 when one is, 2 when it can't check (a bad
  flag, a malformed `conventions.json`). It prints a line saying rules 5 and
  7 are dependency-cruiser's.
- Rules 1, 2 and 6 look at server roots, rule 3 at server and shared roots,
  rule 11 at every root. A server root with no `app.ts` is a rule 2 finding.
- Tests (`*.test.*`, `*.spec.*`, files under `test`, `tests`, `__tests__`,
  `testing` or `e2e`) are exempt from rules 1, 3 and 6. Comments and strings
  are masked first.
- Rule 6 reads `app.get(path, handler)`, `app.get(path, options, handler)`,
  `app.get(path, { schema, handler })` and `app.route({ url, … })`. A path
  that isn't a literal (`app.get(routes.x.path, handler)`) is read on `app`,
  `fastify`, `instance`, `server`, `scope`, `router`, or a name the file
  registers a literal route on, never on `cache.get(key, fallback)`. An
  options object that spreads (`...shared`) counts as having a schema.
- A hand parse is request input given to a `parse`, `safeParse` or
  `validate` (`X.parse(request.body.x)` included), or a whole
  `request.body`, `query`, `params` or `headers` given to another
  `parse…` or `validate…` helper. A property of validated input handed to
  a helper of the route's own (`parseRange(request.headers.range, size)`)
  is not one.
- Rule 3's one reader is the `config.ts` at the top of each server or
  shared root; a second `config.ts` below it is a finding. A message that
  names `NODE_ENV` is not a read; `process.env["NODE_ENV"]` is.
- A finding the repo accepts is an exception in `conventions.json`, with the
  check, the rule, the path, an optional `match` and a required `reason`.
  `match` is a substring of the finding's source line or of its message.
  Use the whole message, or a part of the line no other finding in the file
  shares: `/api/covers/:id` alone also hides `/api/covers/:id/thumb`, and
  `GET /` hides every GET route in the file.

  ```json
  {
    "check": "structure",
    "rule": 6,
    "path": "server/src/features/covers/routes.ts",
    "match": "GET /api/covers/:id declares no schema",
    "reason": "Streams the image file: binary replies have no response schema (Q53)."
  }
  ```

The house dependency-cruiser preset forbids cycles (`no-circular`),
unresolvable imports, a feature reached past its index from another feature
(`feature-through-index`) or from `app.ts` (`app-through-feature-index`), a
`domain/` module that imports a feature (`domain-not-to-features`) and
Fastify under `lib/` (`lib-without-fastify`), since house-style 1.3.0. It
counts type-only imports. A feature's own `domain/` folder or `app.ts` is its
insides, and neither rule reads it. A repo's rule with a preset rule's name
replaces that rule's `from` and `to`: ward-auth keeps its own
`domain-not-to-features`, whose list also names its `lib/`, `db/` and
`plugins/`, until its domain folders move under `domain/`. sports-app's "a
plugin never imports a feature" stays the repo's own. The preset runs in
every repo from the harness brief on; a rule the repo can't pass yet is
lowered to a warning by name in its own `.dependency-cruiser.cjs`, a todo in
the repo's corpus says what removes it (the config carries no comment, house
style rule 24), and the server brief raises it again:

```js
module.exports = {
  extends: "./vendor/house-style/.dependency-cruiser.cjs",
  forbidden: [
    // 2026-11-12: a warning until each feature names its own options type instead of importing app.ts.
    { name: "no-circular", severity: "warn" },
  ],
};
```

knip, with house-style's preset, reports unused files and dependencies as
errors and unused exports as warnings. The house-style package README has
the `conventions.json` format and every checker's rules.

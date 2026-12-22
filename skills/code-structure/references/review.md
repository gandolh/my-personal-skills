# What review covers

A reviewer works through these, skipping what the tools report:

- **Rule 1.** The timeouts suit the repo: a long poll under
  `connectionTimeout` (wicket's 25 s, lantern's 26 s record route, ward-auth's
  slow SMTP), an upload under `requestTimeout` (comercial-website's 500 MB),
  `keepAliveTimeout` above the proxy's. `TRUSTED_PROXIES` names the proxy's
  network in a container, or every client shares one rate-limit bucket. A
  long poll, stream or websocket is cancelled in `preClose`, and the built
  server exits 0 on SIGTERM with one held
  ([shutdown-and-timeouts.md](shutdown-and-timeouts.md)).
- **Rule 2.** The order in `buildApp`, and every feature registered by name.
- **Rule 4.** `fastify-plugin` on each cross-cutting plugin and on none of
  the features; no `decorate` for a dependency; no `declare module
  "fastify"` except for a request-scoped value.
- **Rule 6.** A `response` schema for every status the handler sends itself
  and for no other: a declared status the handler doesn't send (a guard's
  401) answers 500 when the guard's body doesn't match it. No `.transform()`
  and no `.strict()` in a response schema, and no `.default()` or `.catch()`
  that a reply relies on (encode applies neither). A declared 4xx is generic.
  Each stream or binary route has its `conventions.json` entry.
- **Rules 7 and 8.** No SQL in a handler; no thrown message in a 5xx reply;
  Fastify's own 4xx keep their status; the error plugin is registered first
  and tested on a real route; the fixed 500 message is checked against what
  the client shows.
- **Rule 9.** A test per feature through `buildTestApp`, a schema-failure
  case, and a `pretest`.
- **Rule 10.** A page belongs to the feature that owns its route; a
  component two features use moves to `components/` rather than living in
  one of them.
- **Rule 12.** Every `rm`, `unlink`, `rename`, `rmdir` or overwrite whose path
  comes from input or a stored value resolves it, checks the root, the depth
  and the owner before the call, and has a test for a refused path.

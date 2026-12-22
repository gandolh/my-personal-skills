---
name: code-structure
description: The estate's code structure for its Fastify 5 servers and the React apps beside them, as 12 numbered rules, each with its reason, its source and what enforces it (house-style's check-structure, its dependency-cruiser preset, or review), with copy-ready skeletons and the order a server's migration follows.
when_to_use: Use when the user says "code structure", "where does this go", "add a route", "add an endpoint", "structure the server", "why does check-structure flag this", or a repo's server brief says to follow the code-structure skill. Not for NestJS, the web app's components (base-ui), lint and formatting (house-style) or the deploy (bootstrap-vps-deploy).
---

# Code structure for the Fastify and React apps

The estate runs 19 Fastify 5 servers, most of them in a repo with npm
workspaces `shared/`, `server/` and `web/`. This
skill sets one structure for them, each rule with its reason and its source,
checked by a script wherever a script can see it.

It targets Fastify 5.12.x, `@fastify/type-provider-zod` 1.0.x and zod 4.2 or
later (the provider needs it). Fastify 6 is in alpha, and nothing here is
checked against it.

Why each rule is as it is: [research.md](references/research.md) for the sources,
the library's [decisions.md](../../corpus/wiki/decisions.md) for the owner's four
decisions, and [grilling-2026-11-10.md](../../corpus/wiki/grilling-2026-11-10.md)
and [its technical page](../../corpus/wiki/grilling-2026-11-10-technical-calls.md)
for the calls whose Q numbers appear below.

## The layout

```text
<repo>/
  package.json         npm workspaces: shared, server, web
  scripts/             scripts run by hand; they may print and read the environment
  shared/src/          zod schemas and types both sides import: the API contract
  server/src/
    server.ts          the entry: settings, buildApp, shutdown, listen; nothing else
    app.ts             buildApp(config): plugins, then features; never listens
    config.ts          the one parse of the environment (zod) into a typed Config
    plugins/           cross-cutting, fastify-plugin wrapped: errors, auth, security headers, static files
    features/<name>/   index.ts, routes.ts (an encapsulated plugin), store.ts (its SQL), service.ts?, *.test.ts
    domain/<name>/     code several features share that isn't pure: tokens, grants, an OIDC provider; never imports a feature
    db/                open and migrate; a store too big to split (Q54)
    lib/               pure helpers and the ApiError class; no Fastify import
    testing/           buildTestApp, fakes, fixtures
  web/src/
    main.tsx, App.tsx, router.ts
    components/ui/     Base UI wrappers (the base-ui skill)
    features/<name>/   one domain's pages, components, hooks and API calls, with an index.ts
    lib/               the API client, cn, pure helpers
    styles/index.css   the one stylesheet (the base-ui skill)
```

The roots are each repo's own, named in its `conventions.json` (atrium's
`apps/api/src`, `apps/web/src` and `packages/*/src`; public-resource-map's
`backend/src`), and every path above is read from inside a root. In the
skeletons, `@app/shared` stands for the repo's shared package under its own
scope (`@almanac/shared`, `@wicket/shared`).

## The rules

| # | Rule | Why | Source | Enforced by |
|---|---|---|---|---|
| 1 | `server.ts` is the only file that calls `listen`. It reads the settings, builds the app with the process's options (the logger, `trustProxy`, and `connectionTimeout`, `requestTimeout` and `keepAliveTimeout` set for this repo), wires `close-with-grace` (a held response is cancelled in `preClose`, or the shutdown waits for it), and listens on the host the deploy needs (`0.0.0.0` in a container). Values and checks: [shutdown-and-timeouts.md](references/shutdown-and-timeouts.md) | Tests and scripts build the app without opening a port, and one file owns the process | Fastify's Testing guide; the demo's `server.ts`; Collina | `check-structure` rule 1, tests excepted |
| 2 | `app.ts` exports `buildApp(config)`. It builds the `FeatureContext` and registers by name, in a fixed order: external plugins, then the app's `plugins/`, then the features. No `@fastify/autoload` | Fastify loads in registration order, so the order is the architecture; a feature registered by name is found with grep and keeps its option types | Fastify's Plugins guide; the demo's `plugins/external`, `plugins/app`, `routes/`; owner decision 3 | `check-structure` rule 2 (no `app.ts`, or no exported `buildApp`); the order is review |
| 3 | `config.ts` is the only file that reads `process.env`. Where the server loads a `.env`, it does so by an explicit path; it parses once with zod into a typed `Config` (settings types live here too) and throws naming every bad variable. Nothing reads `NODE_ENV`, `config.ts` included: name a setting for what it switches, or record one exception. A CLI inside the app (the entry, a seed command) reads its settings through `config.ts`; a script run by hand lives outside the roots, in `scripts/` | One place says what the app needs, and it fails at start rather than at the first request; `NODE_ENV` switches behaviour no setting names | Collina's anti-patterns; the demo's `server.ts`; the quiet env loaders the repo briefs found | `check-structure` rule 3 (server and shared roots, tests excepted); `n/no-process-env` (house-style rule 15) |
| 4 | A cross-cutting plugin (errors, auth, security headers, static files) lives in `plugins/`, wrapped in `fastify-plugin` so it reaches every feature. A feature isn't wrapped, so its hooks stay inside it. Dependencies travel as plugin options; a decorator holds only a request-scoped value (`request.user`) | Every `register` makes a child scope, and that encapsulation is Fastify's architecture; an option is typed and found with grep, a decorator is global | Fastify's Plugins guide and Encapsulation reference; the demo; owner decision 2 (Almanac's `FeatureContext`), Q24 | review |
| 5 | A server feature is a folder, `features/<name>/`, with an `index.ts` as its public surface. Code outside the folder, `app.ts` included, imports it through that index; another feature does only if it must. No import cycles, type-only imports included: a store two features read lives in `db/` (Q54), a feature names its own options type rather than importing `app.ts`, and test helpers two features share live in `testing/` | A change to one domain stays in one folder, and its insides change without breaking callers | The demo's `routes` README; Collina; Pocock's `setup-ts-deep-modules` (owner decision 7) | dependency-cruiser `feature-through-index`, `app-through-feature-index` (`app.ts`) and `no-circular` |
| 6 | Every route declares its schemas through `@fastify/type-provider-zod`: `params`, `querystring` and `body` as it takes them, and `response` for each status its handler sends. Zod from `shared/` when the client imports the schema, else from the feature folder (Q55), or the repo's existing schema library (sports-app's TypeBox, Q28). No handler parses request input. A response schema is transform-free and not strict; pass-through JSON is a loose object (Q25). A declared status encodes every reply on it, so a declared 4xx is the generic body. Streams and binary replies are exempt, declare no response schema, and each has a `conventions.json` entry (Q53) | Validation, typed handlers and fast serialisation from one declaration, and a field the schema doesn't name never leaves the server | Fastify's Validation-and-Serialization and Type-Providers references; Collina; owner decision 4 | `check-structure` rule 6, a heuristic: a route with no `schema`, and request input handed to a `parse`, `safeParse` or `validate` call. A declared `response` is review |
| 7 | Handlers stay thin. SQL lives in the feature's `store.ts` (a factory returning an interface, house-style rule 20), logic two routes share in `service.ts`, pure code in `lib/`, which never imports Fastify. A store too big to split stays whole in `db/` (Q54). Code several features share that isn't pure (ward-auth's tokens, grants and OIDC provider) lives in `domain/<name>/`, which the features import and which never imports a feature | A handler reads as input, call, reply; a store is faked with a plain object; pure code is tested without a server; shared domain code sits under the features, so no cycle runs through it | The demo's data access through repositories; Collina; the owner's call (2026-11-13) | dependency-cruiser `lib-without-fastify` and `domain-not-to-features`; the rest is review |
| 8 | Errors: throw `ApiError(code, message, details?)`, the one error class (Q56), or where every handler sends its own 4xx, none. One handler, set at the root by a `fastify-plugin` plugin registered first, answers in the repo's existing error body (`{ error, message, issues? }` where it has none): an `ApiError` with its code's status, a schema failure with 400 and its issues, a 4xx Fastify or a plugin raised with its status, anything else with 500, a fixed message, and the error logged with the request. The 404 handler answers the same body, rate-limited where `@fastify/rate-limit` is present | Fastify's default handler sends a thrown message verbatim at every status, a 500's included; the web parses one body | Fastify's Errors reference; the demo; Collina; Q43 | review |
| 9 | Each feature has `inject()` tests through `testing/buildTestApp.ts`: the whole app on a fresh temporary data folder, fakes passed in the context, closed after each test, with a schema-failure case. vitest, except atrium on `node:test` (Q27); Shelfmark tests handlers and plugins without `inject()` (Q26). Every server has a `pretest` that builds what its tests import | `inject()` runs the whole request path (hooks, validation, serialisation) with no socket | Fastify's Testing guide; the demo's test helper; Collina | review |
| 10 | Web: a feature is a folder, `web/src/features/<name>/`, holding one domain's pages, components, hooks and API calls, used through its `index.ts`. Base UI wrappers live in `components/ui/`, the API client and pure helpers in `lib/` | The client changes with its feature, as the server does | Rule 5 applied to the client; base-ui rule 3 | dependency-cruiser `feature-through-index` and `no-circular`, which match any `features/` path; `check-base-ui` for `ui/`; the rest is review |
| 11 | A file past about 400 lines is a warning: split it by sub-domain before adding to it | A file that long holds more than one idea, and the next change touches all of them | The demo's `routes` README (a growing file becomes a folder) | `check-structure` rule 11, a warning, in every root |
| 12 | A delete, move or overwrite on a path the code builds (from a request, a record, a job's argument) checks the resolved target first: symlinks resolved, under an allowed root, at least one level below it, and owned by what asks (a record or marker read before the call). A refusal logs the target and stops; it never falls back to a broader path | Trust follows who wrote the value, not the channel that brought it, and a shape check proves a path is well formed, not that this caller may delete it | addyosmani/agent-skills' `security-and-hardening` (MIT, idea only) | review |

The skeletons in the references meet all twelve.

## How the rules are checked

House-style brings the checker to each repo; `check:conventions` runs knip,
`depcruise` on the source folders, then `check-base-ui` and
`node vendor/house-style/bin/check-structure.mjs [--warn-only] [repo-root]`.
A finding the repo accepts is an exception with a `reason` in its
`conventions.json`. [checking.md](references/checking.md) has the exit codes, what
each rule reads and skips, how to word an exception's `match`, and the
dependency-cruiser preset.

## What review covers

[review.md](references/review.md) is the reviewer's list: what to look for under
each rule the tools can't see.

## The references

- [server-skeleton.md](references/server-skeleton.md): the entry files,
  the error plugin, one feature with its schemas in `shared/`, and its
  `inject()` tests. Copy it, then rename.
- [zod-type-provider.md](references/zod-type-provider.md): the setup, what a
  response schema may hold, how a zod issue becomes the error body, the traps.
- [shutdown-and-timeouts.md](references/shutdown-and-timeouts.md): the
  timeouts the repos chose, what holds a shutdown, and the SIGTERM check.
- [reply-capture.md](references/reply-capture.md): the capture that proves a
  migration changes nothing, and the differences that are expected.
- [pins.md](references/pins.md): the versions the skeletons were checked on.
- [web-skeleton.md](references/web-skeleton.md): the `web/src` tree, the
  API client and a feature's calls.
- [migrating-a-server.md](references/migrating-a-server.md): the order every
  server brief follows, one working step at a time.
- [research.md](references/research.md): what the sources say, and what
  the skill took from each.

Every TypeScript block there is a whole module whose first line is its path,
compiled and tested on every `npm run check` of the library.

## In a repo

Each server moves in a brief of its own that follows
[migrating-a-server.md](references/migrating-a-server.md). Renaming `index.ts` to
`server.ts` changes the Dockerfile's `CMD` in the same commit (Q1). The web side
moves with the repo's Base UI and Tailwind briefs (the base-ui skill).

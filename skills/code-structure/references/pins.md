# The pins

The versions the skeletons were checked on. Each server pins exact
versions (`save-exact=true`); one already on another patch of the same
minor (Fastify 5.12.7) needn't bump for this skill, and a package it adds
takes the version below:

| Package | Version | Note |
|---|---|---|
| `fastify` | `5.12.8` | any 5.12.x; 5.12.7 and 5.12.8 behaved alike on everything re-measured 2026-11-12; SocialEvents moved from 5.8.5 first |
| `@fastify/type-provider-zod` | `1.0.3` | needs zod 4.2 or later |
| `@fastify/swagger`, `openapi-types` | `9.9.3`, `12.1.3` | the provider's required peers: npm installs them, so pin them, and name them in the repo's dependency notes |
| `zod` | `4.6.7` | 4.2 or later, but 4.6.6 or later: GHSA-mrhx-c7xc-m3w5 is in 4.5.4; one copy in the lockfile; atrium, comercial-website's `backend` and public-resource-map moved from zod 3 first |
| `fastify-plugin` | `6.0.1` | |
| `close-with-grace` | `2.5.0` | |
| `@fastify/rate-limit` | `11.2.2` | where a repo limits; without it the 404 handler drops its `preHandler` |
| `vitest` | `4.1.12` | atrium stays on `node:test` |

Checked on 2026-11-11: the skeletons type-check with TypeScript 6.0.3 under
the house flags and their tests pass on these versions.

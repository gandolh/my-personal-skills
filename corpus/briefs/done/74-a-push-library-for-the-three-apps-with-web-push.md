# Task 74: a push library for the three apps with Web Push

**Depends on:** none. Brief 58's repository and its build are in place.

**Builder:** opus. A new library with two bundles and their tests, in the libraries repository; no consumer is
switched here.

**Before you start:** run `brief-board guide`.

## Context

Filed 2026-12-18 from [shared-libraries-2026-12-18.md](../../wiki/shared-libraries-2026-12-18.md) (rows A and B).
The survey of 2026-12-02 put Web Push under Later "when a third app adds push"; orangery added it in December, after
almanac and satchel, copying almanac's files.

The copies, checked on 2026-12-18:

| Repo | Browser module | Server sender | Delivery |
|---|---|---|---|
| almanac | `web/src/push/subscription.ts` (116 lines) | `server/src/features/push/sender.ts` (29): TTL 1 hour, urgency high | `deliver` in `server/src/features/push/service.ts` |
| satchel | `web/src/push/subscription.ts` (91) | `server/src/features/push/sender.ts` (29): TTL 24 hours, urgency normal | `deliver` in `server/src/features/push/notifier.ts` |
| orangery | `web/src/features/reminder/push.ts` (103) | `server/src/features/push/sender.ts` (35): urgency high, TTL per send, 1 hour by default | `deliver` in `server/src/features/push/service.ts` |

- **Browser:** `PushSupport`, `PushEnvironment`, `isIos`, `pushSupport`, `readEnvironment`, `base64UrlToBytes`,
  `sameKey`, `subscriptionBody` and `subscribeWith` are the same text in all three. `pushRegistration` is the same in
  almanac and satchel (the registration for the app's base if it is active, else `navigator.serviceWorker.ready`
  raced against 4 seconds); orangery's also registers `<base>sw.js` when no registration exists. Almanac's
  `workerUrl`, `openRequestPath` and `registerWorker` and orangery's `currentRegistration` are each app's own.
- **Server:** each sender calls `web-push`'s `sendNotification(target, payload, { vapidDetails, TTL, urgency,
  timeout: 10_000 })`. Each delivery sends, forgets the device when the push service answers 404 or 410, and
  otherwise logs the push service's host, the status and the error's message.
- Each app pins `web-push` 3.6.7 and `@types/web-push` 3.6.4 in `server/package.json`. Almanac's and orangery's
  route tests mock `web-push` (`vi.mock("web-push", ...)`); satchel's sender test passes a fake `sendNotification`.
  All three assert the exact options object passed to it.

## Decisions

All settled. None of them is open.

- **The package** is `packages/push/`, `@libraries/push`, version 1.0.0, with `CHANGELOG.md` (the 1.0.0 entry) and a
  `README.md` holding the contract below. No dependencies and no peer dependencies: the library imports nothing, not
  even `web-push`; the app passes `web-push`'s `sendNotification` in. That keeps the app's pin and its tests'
  `vi.mock("web-push")` working as they are. No development dependencies beyond the root's: tests run in Node with
  `vi.stubGlobal` for `navigator`, `window` and `matchMedia`, and plain fakes for registrations and subscriptions.
- **Two bundles**, from the `library` field:
  - `push.js` from `src/index.ts`, "Browser bundle: Web Push support, the subscription helpers and the worker wait";
  - `push-server.js` from `src/server.ts`, "Server bundle: the Web Push sender and one delivery's outcome".
  - `provides`: "A browser with service workers and the Push API, for push.js", "web-push's sendNotification, passed
    in, for push-server.js".
- **The browser API, exactly:**

  ```ts
  export type PushSupport = "ok" | "ios-home-screen" | "ios-update" | "unsupported";
  export interface PushEnvironment {
    userAgent: string;
    platform: string;
    maxTouchPoints: number;
    standalone: boolean;
    serviceWorker: boolean;
    pushManager: boolean;
    notification: boolean;
  }
  export interface PushSubscriptionBody {
    endpoint: string;
    expirationTime: number | null;
    keys: { p256dh: string; auth: string };
  }
  export interface PushRegistrationOptions {
    registerUrl?: string;
    waitMs?: number;
  }
  export function isIos(env: Pick<PushEnvironment, "userAgent" | "platform" | "maxTouchPoints">): boolean;
  export function pushSupport(env: PushEnvironment): PushSupport;
  export function readEnvironment(): PushEnvironment;
  export function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer>;
  export function sameKey(current: ArrayBuffer | null, key: Uint8Array): boolean;
  export function subscriptionBody(json: PushSubscriptionJSON): PushSubscriptionBody | null;
  export function pushRegistration(
    scope: string,
    options?: PushRegistrationOptions,
  ): Promise<ServiceWorkerRegistration | null>;
  export function subscribeWith(registration: ServiceWorkerRegistration, publicKey: string): Promise<PushSubscription>;
  ```

  Each function's body is almanac's text, `pushRegistration` aside. The doc comments name "the app" where almanac's name Almanac.
  `pushRegistration(scope, options)`: with no `navigator.serviceWorker`, null; the registration for `scope` if it is
  active; otherwise, when `registerUrl` is given and no registration exists, `register(registerUrl, { scope })`
  first; then `navigator.serviceWorker.ready` raced against `waitMs` (default 4000), null when the time runs out.
- **The server API, exactly:**

  ```ts
  export interface PushTarget {
    endpoint: string;
    keys: { p256dh: string; auth: string };
  }
  export interface VapidKeys {
    subject: string;
    publicKey: string;
    privateKey: string;
  }
  export type PushUrgency = "very-low" | "low" | "normal" | "high";
  export interface PushRequestOptions {
    vapidDetails: VapidKeys;
    TTL: number;
    urgency: PushUrgency;
    timeout: number;
  }
  export type SendNotification = (target: PushTarget, payload: string, options: PushRequestOptions) => Promise<unknown>;
  export type SendPush = (target: PushTarget, payload: string, ttlSeconds?: number) => Promise<void>;
  export interface WebPushSenderOptions {
    sendNotification: SendNotification;
    ttlSeconds: number;
    urgency: PushUrgency;
    timeoutMs?: number;
  }
  export type PushOutcome =
    | { kind: "sent" }
    | { kind: "gone"; statusCode: number }
    | { kind: "failed"; statusCode: number | undefined; reason: string };
  export const PUSH_TIMEOUT_MS = 10_000;
  export function webPushSender(vapid: VapidKeys, options: WebPushSenderOptions): SendPush;
  export function deliverPush(send: SendPush, target: PushTarget, payload: string, ttlSeconds?: number): Promise<PushOutcome>;
  export function pushServiceOf(endpoint: string): string;
  ```

  - `webPushSender` calls `sendNotification(target, payload, options)` with exactly four keys:
    `vapidDetails` built from `vapid`'s three fields only (a config object with more fields passes none of them on),
    `TTL` the send's `ttlSeconds` or else the option's, `urgency`, and `timeout` (`timeoutMs`, default
    `PUSH_TIMEOUT_MS`). A rejection passes through unchanged, its `statusCode` included. The three apps' tests
    assert that object exactly, so it may hold no other key.
  - `deliverPush` never throws: it resolves `sent` when `send` resolves; when `send` rejects with a numeric
    `statusCode` of 404 or 410, `gone`; otherwise `failed`, with the `statusCode` when it is a number and the reason
    (`error.message` for an `Error`, `String(error)` otherwise). Forgetting the device, marking it delivered and the
    log lines stay in each app.
  - `pushServiceOf` is the endpoint's host, or `unknown` for a string `URL.canParse` refuses.
  - `webpush.sendNotification` from `web-push` 3.6.7 with `@types/web-push` 3.6.4 is assignable to
    `SendNotification` (its subscription and options types are wider than these); each switch's typecheck proves it.
- **Not in 1.0.0:** the subscription checks in each app's `shared/` (`isPushEndpoint` and the key checks, inside zod
  schemas in a composite `tsc -b` workspace that has never imported a vendored copy), the service workers' push
  handlers (two are static files under `public/`), the VAPID key scripts and everything with a table behind it. The
  README says so in one short section, so a later version starts from it.
- **No skill changes**, so no plugin version bump. The libraries README's table gains the `push` row.
- **No consumer here.** Almanac 24, satchel 20 and orangery 07 switch, each in its own repo, after this brief.

## Files you OWN

- In the libraries repository: `packages/push/` (new), the README's library table, the lockfile if the workspace
  changes it, and `knip.config.js` or `scripts/conventions.json` only if the check asks for the new package (brief
  59 needed both for the first one).
- In my-personal-skills: this brief's outcome, `corpus/log.md`, `corpus/wiki/status.md` (one line), rows A and B of
  `corpus/wiki/shared-libraries-2026-12-18.md` if what shipped differs, and the links to this brief there and in
  `shared-libraries-2026-12-repo.md` (`todo/` becomes `done/` when it moves).

## Files you must NOT touch

- `packages/theme/`, `ward/`, `test/` and the scripts themselves (`scripts/*.mjs`) in the libraries repository.
- Every other repo: almanac, satchel and orangery switch in their own briefs.
- Every skill.

## Steps

1. Write `packages/push/` with its `package.json` (the `library` field as decided, `"private": true`,
   `"type": "module"`, MIT), a `tsconfig.json` for its declaration build in `packages/theme/`'s shape, `src/index.ts`,
   `src/server.ts`, the README and the changelog.
2. Write the tests (vitest, Node): every `pushSupport` case from the three apps' tests (a browser with everything;
   an iPhone in a Safari tab; the Home Screen app with and without Push; an iPad that says it is a Mac and a real
   Mac; no service workers, Push or notifications); `base64UrlToBytes` padded and not; `sameKey` for the same key,
   another key, another length and null; `subscriptionBody` with both keys and without each part; `subscribeWith`
   reusing a subscription made with the same key, unsubscribing one made with another, and subscribing with
   `userVisibleOnly: true`; `pushRegistration` with no service worker support, an active registration, none with and
   without `registerUrl`, and the time running out (fake timers); `readEnvironment` over stubbed globals;
   `webPushSender`'s options object (exactly four keys, a send's TTL over the option's, extra `vapid` fields left
   out, a rejection passed through with its status); `deliverPush` for a resolve, 404, 410, 500, an error with no
   status and a thrown string; `pushServiceOf` for a URL and a garbage string.
3. `npm run build`, then confirm `packages/push/dist/` holds `push.js`, `push-server.js` and their `.d.ts`, that
   neither bundle imports anything, and that `push-server.d.ts` names no DOM type.
4. `npm run check` in the libraries repository; commit there ("Add the push library, 1.0.0").
5. Write the outcome, the log entry and the status line here; `bash corpus/lint.sh`; commit.

## Acceptance

- [ ] `npm run check` exits 0 in the libraries repository, with the tests in step 2.
- [ ] `npm run build` writes `push.js`, `push.d.ts`, `push-server.js` and `push-server.d.ts`, with no `import` in
      either bundle.
- [ ] The README holds the API above and the "not in 1.0.0" section; the changelog has the 1.0.0 entry; the
      repository README's table has a `push` row at 1.0.0.
- [ ] `bash corpus/lint.sh` exits 0 in my-personal-skills.

## Commits and end move

Commits go in each repo touched, in its own message style, each ending with the co-author line. Nothing is deployed:
the board ticket goes to `done` after the closeout commit.

## Owner steps

- None. The switches ship with their own briefs.

## Owner decisions

- Asked 2026-12-18 (owner): "extract some more libs if possible", research and briefs first. The library's scope,
  its API and the passed-in `sendNotification` are this brief's technical calls; no user sees a change.

## Outcome (2026-12-20)

Built as written in the libraries repository (`9b616a4`, "Add the push library, 1.0.0"), on a branch for the owner's
review, from a cloud session on Node 26.15.0 where brief-board was not installed.

- **The package:** `packages/push/`, `@libraries/push` 1.0.0, MIT, with no dependencies of any kind. The `library`
  field, the README (the API above, the behaviour, a "Using it" pair and the "Not in 1.0.0" section) and the 1.0.0
  changelog entry are as decided. The repository README's table has the `push` row; the lockfile gained the
  workspace's 9 lines. `knip.config.js` and `scripts/conventions.json` needed nothing: `packages/*` already covers it.
- **The code:** each browser function's body is almanac's text, the doc comments say "the app". `pushRegistration`
  takes the scope, registers `registerUrl` only when no registration exists, and races `ready` against `waitMs`
  (4000). `deliverPush` calls `send` with a third argument only when it got `ttlSeconds`, so a fake send asserted
  with two arguments still matches.
- **Added after the first commit** (`push 1.0.0: deliverPush takes a send that needs its TTL`, same branch, still
  1.0.0): a `SendPushWithTtl` type and a `deliverPush` overload that takes it with a TTL. Orangery's send always names
  its TTL; re-exporting the optional-TTL `SendPush` broke its test server's types, and its send didn't fit
  `deliverPush`. Almanac and Satchel were vendored again (only the declarations and a doc comment changed).
- **Tests:** 32 in `src/index.test.ts` and `src/server.test.ts` (31, plus the overload's), Node with `vi.stubGlobal`, covering every case in
  step 2: the six `pushSupport` situations and the iPad-or-Mac pair, `readEnvironment` over stubbed globals,
  `base64UrlToBytes`, `sameKey`, `subscriptionBody`, `subscribeWith`'s three paths, `pushRegistration`'s five plus
  the timeout and `waitMs` on fake timers, the sender's exact four keys, a send's TTL, the extra `vapid` fields, the
  rejection passed through, `deliverPush` for a resolve, 404, 410, 500, no status, a string status and a thrown
  string, and `pushServiceOf`.
- **The build:** `push.js`, `push.d.ts`, `push-server.js` and `push-server.d.ts`, with no `import` in any of them and
  no DOM type in `push-server.d.ts`.
- **Checks:** `npm run check` in libraries passed (typecheck, lint, format, conventions, tests); `bash corpus/lint.sh`
  here. The assignability of `webpush.sendNotification` is proven by the switches' typechecks: almanac 24, satchel
  20 and orangery 07 were built in the same session, each with `npm run check` passing and no push test changed.

**Owner steps:** review and merge the libraries branch, then the three app branches. The switches ship with their own
briefs.

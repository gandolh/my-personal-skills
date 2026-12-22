// Runs the bootstrap-vps-deploy template for real against stand-ins on the PATH. `ssh` runs the remote command under
// `sh` on this machine, and `caddy` and `pm2` fail when the test says so.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const template = resolve(dirname(fileURLToPath(import.meta.url)), "../skills/bootstrap-vps-deploy/references/deploy.ts");
const scratch = mkdtempSync(join(tmpdir(), "deploy-template-test-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

const STUBS = {
  ssh: 'for last; do :; done\nexec sh -c "$last"',
  scp: 'for last; do from=$to; to=$last; done\ncp "$from" "${to#*:}"',
  sudo: 'exec "$@"',
  caddy: 'echo "caddy $*" >> "$CALLS"\ntest -z "$BAD_CADDY"',
  systemctl: 'echo "systemctl $*" >> "$CALLS"',
  pm2: 'echo "pm2 $*" >> "$CALLS"\ncase "$1" in describe) test -n "$PM2_RUNS";; reload) test -z "$BAD_RELOAD";; esac',
  rsync: ":",
  npm: ":",
};

function project({ snippet, passwordless = true } = {}) {
  const dir = mkdtempSync(join(scratch, "app-"));
  const at = (...p) => join(dir, ...p);
  for (const d of ["bin", "deploy", "sites", "www", "srv"]) mkdirSync(at(d));
  for (const [name, body] of Object.entries(STUBS)) {
    writeFileSync(at("bin", name), `#!/bin/sh\n${body}\n`);
    chmodSync(at("bin", name), 0o755);
  }
  cpSync(template, at("deploy", "deploy.ts"));
  writeFileSync(at("package.json"), JSON.stringify({ name: "app", type: "module" }));
  writeFileSync(at("deploy", "Caddyfile"), "new snippet\n");
  if (snippet) writeFileSync(at("sites", "app.caddy"), snippet);
  const env = {
    SSH_HOST: "box",
    REMOTE_DIR: at("www", "app"),
    REMOTE_CADDYFILE: at("Caddyfile"),
    REMOTE_CADDY_SNIPPET: at("sites", "app.caddy"),
    SUDO_NOPASSWD: String(passwordless),
    SERVER_DIR: at("srv", "app"),
    PM2_NAME: "app",
  };
  writeFileSync(at("deploy", ".env"), Object.entries(env).map(([k, v]) => `${k}=${v}\n`).join(""));
  const run = (cmd, args, extra = {}) => {
    const r = spawnSync(cmd, args, {
      cwd: dir,
      encoding: "utf8",
      input: "y\n",
      env: { ...process.env, PATH: `${at("bin")}:${process.env.PATH}`, CALLS: at("calls"), ...extra },
    });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  return {
    phase: (name, extra) => run(process.execPath, [at("deploy", "deploy.ts"), name], extra),
    run,
    calls: () => (existsSync(at("calls")) ? readFileSync(at("calls"), "utf8").trim().split("\n") : []),
    sites: () => Object.fromEntries(readdirSync(at("sites")).map((f) => [f, readFileSync(at("sites", f), "utf8")])),
  };
}

describe("deploy template: the Caddy snippet", () => {
  it("installs a valid snippet and reloads", () => {
    const app = project({ snippet: "old snippet\n" });
    const r = app.phase("pre-deploy");
    assert.equal(r.code, 0, r.out);
    assert.deepEqual(app.sites(), { "app.caddy": "new snippet\n" });
    assert.deepEqual(app.calls().map((c) => c.split(" ").slice(0, 2).join(" ")), ["caddy validate", "systemctl reload"]);
  });

  it("puts the old snippet back when validation fails, and doesn't reload", () => {
    const app = project({ snippet: "old snippet\n" });
    const r = app.phase("pre-deploy", { BAD_CADDY: "1" });
    assert.notEqual(r.code, 0);
    assert.match(r.out, /not valid and is taken out again/);
    assert.deepEqual(app.sites(), { "app.caddy": "old snippet\n" });
    assert.ok(!app.calls().some((c) => c.startsWith("systemctl")));
  });

  it("removes the new snippet when validation fails and there was none", () => {
    const app = project();
    assert.notEqual(app.phase("pre-deploy", { BAD_CADDY: "1" }).code, 0);
    assert.deepEqual(app.sites(), {});
  });

  it("prints a command for a sudo with a password that does the same", () => {
    const app = project({ snippet: "old snippet\n", passwordless: false });
    const printed = app.phase("pre-deploy").out.replace(/\x1b\[[0-9;]*m/g, "").match(/^ {2}(ssh box 'sudo sh -c .*)$/m)?.[1];
    assert.ok(printed, "no command was printed");
    assert.deepEqual(app.sites(), { "app.caddy": "old snippet\n" });
    assert.notEqual(app.run("sh", ["-c", printed], { BAD_CADDY: "1" }).code, 0);
    assert.match(app.calls().join("\n"), /caddy validate/);
    assert.deepEqual(app.sites(), { "app.caddy": "old snippet\n" });
  });
});

describe("deploy template: the pm2 service", () => {
  const verbs = (app) => app.calls().map((c) => c.split(" ")[1]);

  it("reloads a running service and starts a missing one", () => {
    const running = project();
    const r = running.phase("server", { PM2_RUNS: "1" });
    assert.equal(r.code, 0, r.out);
    assert.deepEqual(verbs(running), ["describe", "reload", "save"]);
    const missing = project();
    assert.equal(missing.phase("server").code, 0);
    assert.deepEqual(verbs(missing), ["describe", "start", "save"]);
  });

  it("starts no second copy when the reload fails", () => {
    const app = project();
    assert.notEqual(app.phase("server", { PM2_RUNS: "1", BAD_RELOAD: "1" }).code, 0);
    assert.deepEqual(verbs(app), ["describe", "reload"]);
  });
});

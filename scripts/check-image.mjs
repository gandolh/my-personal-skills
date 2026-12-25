#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { chmodSync, closeSync, existsSync, mkdtempSync, openSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, extname, join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const USAGE =
  "usage: node scripts/check-image.mjs <repo> [--file <Dockerfile>] [--env-file <file>] [--data <folder in the container>] " +
  "[--probe <url>]... [--probe-js <file>] [--wait <seconds>] [--keep] [-- <arguments for docker run>]";

class Refused extends Error {}
class Failed extends Error {
  constructor(step, note, log) {
    super(note);
    Object.assign(this, { step, log });
  }
}

function parseArgs(argv) {
  const opts = { file: null, envFile: null, data: null, probes: [], probeJs: null, wait: 90, keep: false, extra: [] };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const value = () => {
      const v = argv[++i];
      if (v === undefined) throw new Refused(`${a} needs a value`);
      return v;
    };
    if (a === "--") {
      opts.extra = argv.slice(i + 1);
      break;
    }
    if (a === "--file") opts.file = value();
    else if (a === "--env-file") opts.envFile = value();
    else if (a === "--data") opts.data = value();
    else if (a === "--probe") opts.probes.push(value());
    else if (a === "--probe-js") opts.probeJs = resolve(value());
    else if (a === "--wait") opts.wait = Number(value());
    else if (a === "--keep") opts.keep = true;
    else if (a.startsWith("-")) throw new Refused(a === "-h" || a === "--help" ? "" : `unknown option ${a}`);
    else positional.push(a);
  }
  if (positional.length !== 1) throw new Refused("needs <repo>");
  if (!(opts.wait > 0)) throw new Refused("--wait needs a number of seconds");
  if (opts.data && !opts.data.startsWith("/")) throw new Refused("--data needs a full path in the container");
  if (opts.probeJs && !existsSync(opts.probeJs)) throw new Refused(`no such file: ${opts.probeJs}`);
  for (const url of opts.probes)
    if (!/^https?:\/\//.test(url)) throw new Refused(`--probe needs an http address: ${url}`);
  return { ...opts, repo: resolve(positional[0]) };
}

function settingsFile(repo, asked) {
  const file = asked ? resolve(asked) : join(repo, ".env.example");
  const names = [basename(file), existsSync(file) ? basename(realpathSync(file)) : ""];
  if (names.some((n) => /^\.env(?:\..*)?$/.test(n) && n !== ".env.example"))
    throw new Refused(
      `${asked ?? file} may hold real settings; only a .env.example or a file made for the check goes in`,
    );
  if (existsSync(file)) return file;
  if (asked) throw new Refused(`no such file: ${asked}`);
  return null;
}

const keepsToLoopback = (settings) => /^HOST=(?:127(?:\.\d+){3}|localhost|::1)\s*$/m.test(settings);

export function hideValues(text, settings) {
  const values = settings
    .split("\n")
    .filter((l) => /^\s*[^#\s=][^=]*=./.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])
    .flatMap(([name, v]) => [v, v.replace(/^(["'])(.*)\1$/, "$2")].map((value) => ({ name, value })))
    .filter((v) => v.value)
    .sort((a, b) => b.value.length - a.value.length);
  let out = text;
  for (const { name, value } of values) {
    const plain = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(value.length < 6 ? `(?<!\\w)${plain}(?!\\w)` : plain, "g"), `[${name}]`);
  }
  return out;
}

async function main() {
  let opts;
  let settings;
  let dockerfile;
  let commit;
  try {
    opts = parseArgs(process.argv.slice(2));
    settings = settingsFile(opts.repo, opts.envFile);
    const git = (...args) => spawnSync("git", args, { cwd: opts.repo, encoding: "utf8" });
    commit = existsSync(opts.repo) ? (git("rev-parse", "--short", "HEAD").stdout ?? "").trim() : "";
    if (!commit) throw new Refused(`not a git checkout with a commit: ${opts.repo}`);
    const dirty = git("status", "--porcelain").stdout.split("\n").filter(Boolean);
    if (dirty.length)
      throw new Refused(`${dirty.length} changed or untracked file(s): the image would not be commit ${commit}`);
    const choices = opts.file ? [opts.file] : ["infrastructure/Dockerfile", "Dockerfile"];
    dockerfile = choices.find((f) => existsSync(resolve(opts.repo, f)));
    if (!dockerfile) throw new Refused(`no ${choices.join(" or ")} in the repo`);
  } catch (err) {
    if (!(err instanceof Refused)) throw err;
    console.error(`${err.message}\n${USAGE}`.trim());
    return 2;
  }

  const slug =
    basename(opts.repo)
      .toLowerCase()
      .replace(/[^a-z\d]+/g, "-")
      .replace(/^-|-$/g, "") || "repo";
  const name = `check-image-${slug}-${randomBytes(4).toString("hex")}`;
  const image = `${name}:${commit}`;
  const logs = mkdtempSync(join(tmpdir(), `${name}-`));
  const data = opts.data ? mkdtempSync(join(tmpdir(), `${name}-data-`)) : null;
  if (data) chmodSync(data, 0o777);

  const stopped = new AbortController();
  let child = null;
  const onSignal = (signal) => {
    process.exitCode = signal === "SIGINT" ? 130 : 143;
    stopped.abort(new Failed("stopped", signal));
    child?.kill("SIGINT");
  };
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, onSignal);

  const docker = (args, { log, input } = {}) =>
    new Promise((done, fail) => {
      stopped.signal.throwIfAborted();
      const out = log ? openSync(join(logs, log), "a") : null;
      const from = input ? openSync(input, "r") : "ignore";
      child = spawn("docker", args, { cwd: opts.repo, stdio: [from, out ?? "pipe", out ?? "pipe"] });
      let text = "";
      for (const stream of [child.stdout, child.stderr]) stream?.on("data", (chunk) => (text += chunk));
      child.on("error", (err) => fail(new Failed("docker", err.message)));
      child.on("close", (code) => {
        for (const fd of [out, from]) if (typeof fd === "number") closeSync(fd);
        if (stopped.signal.aborted) fail(stopped.signal.reason);
        else done({ code: code ?? 1, text: text.trim() });
      });
    });
  const line = (status, step, note) => console.log(`${String(status).padStart(4)}  ${step.padEnd(9)} ${note}`);
  const since = (start) => `${Math.round((performance.now() - start) / 1000)} s`;

  const build = async () => {
    const start = performance.now();
    const r = await docker(["build", "--file", resolve(opts.repo, dockerfile), "--tag", image, "."], {
      log: "build.log",
    });
    if (r.code !== 0) throw new Failed("build", `exit ${r.code}`, "build.log");
    line(0, "build", since(start));
  };

  const start = async () => {
    const args = [
      "run",
      "--detach",
      "--name",
      name,
      "--health-interval",
      "2s",
      "--health-start-period",
      `${opts.wait}s`,
    ];
    if (settings) args.push("--env-file", settings);
    if (settings && keepsToLoopback(readFileSync(settings, "utf8"))) {
      args.push("--env", "HOST=0.0.0.0");
      line("note", "run", "HOST=0.0.0.0 in place of the settings file's loopback address");
    }
    if (data) args.push("--volume", `${data}:${opts.data}`);
    const r = await docker([...args, ...opts.extra, image], { log: "run.log" });
    if (r.code !== 0) throw new Failed("run", `exit ${r.code}`, "run.log");
  };

  const waitUntilHealthy = async () => {
    const start = performance.now();
    const spent = () => (performance.now() - start) / 1000;
    for (;;) {
      const r = await docker(["inspect", "--format", "{{json .State}}", name]);
      if (r.code !== 0) throw new Failed("healthy", "the container is gone", "app.log");
      const state = JSON.parse(r.text);
      if (["exited", "dead"].includes(state.Status))
        throw new Failed("healthy", `it exited with ${state.ExitCode}`, "app.log");
      const health = state.Health?.Status ?? "none";
      if (health === "healthy") return line(0, "healthy", `after ${since(start)}`);
      if (health === "unhealthy") throw new Failed("healthy", "its health check fails", "app.log");
      if (health === "none" && spent() > Math.min(5, opts.wait / 2))
        return line("skip", "healthy", "the image has no HEALTHCHECK; it is still running after 5 s");
      if (spent() > opts.wait) throw new Failed("healthy", `not healthy after ${opts.wait} s`, "app.log");
      await sleep(500, null, { signal: stopped.signal }).catch(() => stopped.signal.throwIfAborted());
    }
  };

  const printVersions = async () => {
    const versions = [];
    for (const program of ["node", "npm"]) {
      const r = await docker(["exec", name, program, "--version"]);
      versions.push(`${program} ${r.code === 0 ? r.text.split("\n").at(-1) : "not there"}`);
    }
    line(0, "versions", versions.join(", "));
  };

  const probe = async () => {
    for (const url of opts.probes) {
      const signal = AbortSignal.any([stopped.signal, AbortSignal.timeout(10_000)]);
      const r = await fetch(url, { signal }).catch((err) => ({ status: err.cause?.code ?? err.name }));
      stopped.signal.throwIfAborted();
      if (!r.ok) throw new Failed("probe", `${url} answered ${r.status}`, "app.log");
      line(0, "probe", `${url} answered ${r.status}`);
    }
    if (!opts.probeJs) return;
    const kind = extname(opts.probeJs) === ".mjs" ? ["--input-type=module"] : [];
    const r = await docker(["exec", "--interactive", name, "node", ...kind, "-"], {
      log: "probe.log",
      input: opts.probeJs,
    });
    if (r.code !== 0) throw new Failed("probe-js", `${basename(opts.probeJs)} exited with ${r.code}`, "probe.log");
    line(0, "probe-js", basename(opts.probeJs));
  };

  const cleanUp = () => {
    const quietly = (...args) => spawnSync("docker", args, { encoding: "utf8", detached: true, timeout: 60_000 });
    const app = openSync(join(logs, "app.log"), "a");
    spawnSync("docker", ["logs", name], { stdio: ["ignore", app, app], detached: true, timeout: 60_000 });
    closeSync(app);
    if (opts.keep) return line("kept", "docker", `docker rm -f ${name} && docker image rm ${image}`);
    quietly("rm", "--force", "--volumes", name);
    quietly("image", "rm", image);
    const left = [
      quietly("container", "inspect", name).status === 0 && name,
      quietly("image", "inspect", image).status === 0 && image,
    ].filter(Boolean);
    try {
      if (data) rmSync(data, { recursive: true, force: true });
    } catch {
      left.push(data);
    }
    return left.length ? line("note", "left over", left.join(", ")) : line(0, "removed", "the container and the image");
  };

  console.log(`check-image ${basename(opts.repo)} at ${commit} (${dockerfile})`);
  let failure = null;
  try {
    for (const step of [build, start, waitUntilHealthy, printVersions, probe]) await step();
  } catch (err) {
    if (!(err instanceof Failed)) throw err;
    failure = err;
    line(1, err.step, err.message);
  } finally {
    cleanUp();
  }
  if (failure?.log) {
    const text = existsSync(join(logs, failure.log)) ? readFileSync(join(logs, failure.log), "utf8") : "";
    const tail = text.trimEnd().split("\n").slice(-25).join("\n");
    console.log(
      `--- the end of ${failure.log}\n${hideValues(tail, settings ? readFileSync(settings, "utf8") : "")}\n---`,
    );
  }
  console.log(`${failure ? "FAIL" : "PASS"}  logs: ${logs}`);
  return failure ? process.exitCode || 1 : 0;
}

if (process.argv[1] && basename(process.argv[1]) === "check-image.mjs") process.exit(await main());

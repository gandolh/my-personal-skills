import { strict as assert } from "node:assert";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { hideValues } from "./check-image.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "check-image.mjs");
const scratch = mkdtempSync(join(tmpdir(), "check-image-test-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

const STAND_IN = `#!/bin/sh
echo "$*" >> "$CALLS"
case "$1 $FAKE" in
  "build build-fails") echo "npm ERR! peer react"; exit 1 ;;
  "build slow-build") exec sleep 20 ;;
  "inspect exits") echo '{"Status":"exited","ExitCode":3}' ;;
  "inspect unhealthy") echo '{"Status":"running","Health":{"Status":"unhealthy"}}' ;;
  "inspect never") echo '{"Status":"running","Health":{"Status":"starting"}}' ;;
  "inspect "*) echo '{"Status":"running","Health":{"Status":"healthy"}}' ;;
  "logs "*) echo "cannot reach db.example.test as reader-7f3a" ;;
  "exec no-npm") [ "$3" = npm ] && exit 127; echo v26.15.0 ;;
  "exec probe-fails") [ "$2" = --interactive ] && { cat; exit 4; }; echo v26.15.0 ;;
  "exec "*) [ "$2" = --interactive ] && cat || echo v26.15.0 ;;
  "container "* | "image "*) [ "$2" = inspect ] && exit 1 ;;
esac
exit 0
`;
const bin = join(scratch, "bin");
mkdirSync(bin);
writeFileSync(join(bin, "docker"), STAND_IN, { mode: 0o755 });

function app(files = {}) {
  const dir = mkdtempSync(join(scratch, "My_App-"));
  const all = {
    "infrastructure/Dockerfile": "FROM scratch\n",
    ".env.example": "PORT=3000\nDB_USER=reader-7f3a\n",
    ...files,
  };
  for (const [name, text] of Object.entries(all)) {
    if (text === null) continue;
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  const git = (...args) =>
    spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args], { cwd: dir });
  git("init", "-q");
  git("add", "-A");
  git("commit", "-q", "-m", "base");
  return dir;
}

let n = 0;
function check(repo, args = [], { fake = "good", onCall } = {}) {
  const calls = join(scratch, `calls-${++n}`);
  const child = spawn(process.execPath, [script, repo, ...args], {
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, CALLS: calls, FAKE: fake },
  });
  let out = "";
  for (const stream of [child.stdout, child.stderr]) stream.on("data", (chunk) => (out += chunk));
  const read = () => (existsSync(calls) ? readFileSync(calls, "utf8").trim().split("\n") : []);
  const watch = onCall && setInterval(() => read().some((c) => c.startsWith(onCall)) && child.kill("SIGINT"), 50);
  return new Promise((done) =>
    child.on("close", (code) => {
      clearInterval(watch);
      done({ code, out, calls: read() });
    }),
  );
}

function removedOnlyItsOwn({ calls, out }) {
  const image = /--tag (\S+)/.exec(calls[0])[1];
  const name = image.split(":")[0];
  assert.match(name, /^check-image-my-app-[a-z\d]+-[0-9a-f]{8}$/);
  const removals = calls.filter((c) => /^(?:rm|rmi|kill|stop|system|volume|image rm|container rm)\b/.test(c));
  assert.deepEqual(removals, [`rm --force --volumes ${name}`, `image rm ${image}`], out);
  return name;
}

describe("check-image", { concurrency: 4 }, () => {
  it("builds, starts, waits, prints the versions and cleans up", async () => {
    const repo = app();
    const r = await check(repo, ["--data", "/data", "--", "-p", "127.0.0.1:18080:3000"]);
    assert.equal(r.code, 0, r.out);
    const name = removedOnlyItsOwn(r);
    assert.match(r.calls[0], /^build --file \S+\/infrastructure\/Dockerfile --tag \S+ \.$/);
    const run = r.calls.find((c) => c.startsWith("run "));
    assert.match(
      run,
      new RegExp(
        `--name ${name} .*--env-file ${repo}/\\.env\\.example --volume (\\S+):/data -p 127\\.0\\.0\\.1:18080:3000 ${name}:`,
      ),
    );
    assert.ok(!existsSync(/--volume (\S+):\/data/.exec(run)[1]), "the data folder is gone");
    assert.match(r.out, /versions +node v26\.15\.0, npm v26\.15\.0/);
    assert.match(r.out, /^PASS/m);
    assert.ok(r.out.trim().split("\n").length <= 10, r.out);
  });

  it("takes the root Dockerfile, a repo without settings and an image without npm", async () => {
    const r = await check(
      app({ "infrastructure/Dockerfile": null, Dockerfile: "FROM scratch\n", ".env.example": null }),
      [],
      {
        fake: "no-npm",
      },
    );
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /npm not there/);
    assert.ok(!r.calls.some((c) => c.includes("--env-file")));
  });

  it("opens the app to the machine when .env.example keeps it on the container's own loopback", async () => {
    for (const host of ["127.0.0.1", "localhost", "::1"]) {
      const r = await check(app({ ".env.example": `PORT=3000\nHOST=${host}\n` }), ["--", "-e", "HOST=10.0.0.9"]);
      assert.equal(r.code, 0, r.out);
      const run = r.calls.find((c) => c.startsWith("run "));
      assert.match(run, /--env-file \S+ --env HOST=0\.0\.0\.0 -e HOST=10\.0\.0\.9 /);
      assert.match(r.out, /note {2}run +HOST=0\.0\.0\.0 in place of the settings file's loopback address/);
    }
    for (const line of ["HOST=0.0.0.0", "# HOST=127.0.0.1", "DB_HOST=127.0.0.1", "HOST="]) {
      const r = await check(app({ ".env.example": `PORT=3000\n${line}\n` }));
      assert.equal(r.code, 0, r.out);
      assert.ok(!r.calls.some((c) => c.includes("--env HOST")), line);
    }
  });

  for (const [fake, args, why] of [
    ["build-fails", [], /1 {2}build +exit 1[\s\S]*npm ERR! peer react/],
    ["exits", [], /1 {2}healthy +it exited with 3/],
    ["unhealthy", [], /1 {2}healthy +its health check fails/],
    ["never", ["--wait", "1"], /1 {2}healthy +not healthy after 1 s/],
  ])
    it(`cleans up when the image is ${fake}`, async () => {
      const r = await check(app(), args, { fake });
      assert.equal(r.code, 1, r.out);
      assert.match(r.out, why);
      assert.match(r.out, /^FAIL/m);
      removedOnlyItsOwn(r);
      assert.ok(!r.out.includes("reader-7f3a"), "a setting's value is not printed");
      if (fake !== "build-fails") assert.match(r.out, /as \[DB_USER\]/);
    });

  it("cleans up on Ctrl-C, while it waits and while it builds", async () => {
    const waiting = await check(app(), [], { fake: "never", onCall: "inspect" });
    assert.equal(waiting.code, 130, waiting.out);
    removedOnlyItsOwn(waiting);
    const building = await check(app(), [], { fake: "slow-build", onCall: "build" });
    assert.equal(building.code, 130, building.out);
    removedOnlyItsOwn(building);
  });

  it("asks an address and runs a file in the container", async () => {
    const server = createServer((req, res) => res.writeHead(req.url === "/ok" ? 200 : 503).end());
    await new Promise((done) => server.listen(0, "127.0.0.1", done));
    after(() => server.close());
    const at = `http://127.0.0.1:${server.address().port}`;
    const probe = join(scratch, "probe.mjs");
    writeFileSync(probe, "import 'node:sqlite';\n");
    const good = await check(app(), ["--probe", `${at}/ok`, "--probe-js", probe]);
    assert.equal(good.code, 0, good.out);
    assert.match(good.out, /probe +\S+\/ok answered 200/);
    assert.ok(good.calls.some((c) => /^exec --interactive \S+ node --input-type=module -$/.test(c)));
    const bad = await check(app(), ["--probe", `${at}/down`]);
    assert.equal(bad.code, 1);
    assert.match(bad.out, /1 {2}probe +\S+\/down answered 503/);
    removedOnlyItsOwn(bad);
    const js = await check(app(), ["--probe-js", probe], { fake: "probe-fails" });
    assert.equal(js.code, 1);
    assert.match(js.out, /1 {2}probe-js +probe\.mjs exited with 4[\s\S]*import 'node:sqlite'/);
    removedOnlyItsOwn(js);
  });

  it("keeps both with --keep and says how to remove them", async () => {
    const r = await check(app(), ["--keep"]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /docker rm -f check-image-\S+ && docker image rm check-image-/);
    assert.ok(!r.calls.some((c) => /^(?:rm|image rm)/.test(c)));
  });

  it("refuses real settings and a dirty tree before any docker call", async () => {
    const repo = app({ ".gitignore": ".env*\n!.env.example\n" });
    for (const name of [".env", ".env.local", ".env.production"]) writeFileSync(join(repo, name), "KEY=real\n");
    symlinkSync(join(repo, ".env"), join(scratch, "settings.txt"));
    for (const file of [
      join(repo, ".env"),
      join(repo, ".env.local"),
      join(repo, ".env.production"),
      join(scratch, "settings.txt"),
    ]) {
      const r = await check(repo, ["--env-file", file]);
      assert.equal(r.code, 2, r.out);
      assert.deepEqual(r.calls, []);
    }
    writeFileSync(join(repo, "stray.txt"), "x");
    const dirty = await check(repo);
    assert.equal(dirty.code, 2);
    assert.match(dirty.out, /1 changed or untracked file/);
    assert.deepEqual(dirty.calls, []);
    for (const args of [
      ["--file", "missing"],
      ["--wait", "soon"],
      ["--data", "data"],
      ["--nope"],
      ["--probe", "localhost"],
    ])
      assert.equal((await check(app(), args)).code, 2, args.join(" "));
  });

  it("hides each value of the settings file, the longest first", () => {
    const settings = `# KEY=comment\nPORT=3000\nURL="postgres://db/app"\nON=1\nEMPTY=\n`;
    assert.equal(
      hideValues('listening on 3000, url postgres://db/app, 1 job of 13000 KEY=comment "postgres://db/app"', settings),
      "listening on [PORT], url [URL], [ON] job of 13000 KEY=comment [URL]",
    );
  });
});

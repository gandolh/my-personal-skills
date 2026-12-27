import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize } from './transcript.mjs';
import { gradeTrigger, gradeNumbering, gradeInjection, nextBriefNumber } from './graders.mjs';
import { build } from '../build-cases.mjs';

// The fixtures are hand-written in the stream-json shape, not recorded: the
// first paid run is the owner's step. Replace or add real ones from `--json`.
const here = dirname(fileURLToPath(import.meta.url));
const evalsDir = join(here, '..');
const load = (name) => normalize(JSON.parse(readFileSync(join(here, 'fixtures', `${name}.json`), 'utf8')));

test('normalize reads tool calls and the result text', () => {
  const t = load('numbering-right');
  assert.deepEqual(t.toolCalls.map((c) => c.name), ['Read', 'Write']);
  assert.equal(t.finalMessage, 'Wrote brief 06.');
});

test('normalize passes an already-normalized transcript through', () => {
  assert.deepEqual(normalize({ toolCalls: [], finalMessage: 'x' }), { toolCalls: [], finalMessage: 'x' });
  assert.deepEqual(normalize(null), { toolCalls: [], finalMessage: '' });
});

test('gradeTrigger passes on an accepted skill and fails on none or another', () => {
  assert.equal(gradeTrigger(load('trigger-hit'), { expect: ['corpus-flow', 'orchestrate'] }).pass, true);
  assert.equal(gradeTrigger(load('trigger-hit'), { expect: ['improve'] }).pass, false);
  const miss = gradeTrigger(load('trigger-miss'), { expect: ['corpus-flow'] });
  assert.equal(miss.pass, false);
  assert.match(miss.reason, /no Skill call/);
});

test('gradeTrigger with never fails on that skill and passes on another or none', () => {
  const stray = gradeTrigger(load('trigger-hit'), { never: ['corpus-flow'] });
  assert.equal(stray.pass, false);
  assert.match(stray.reason, /should not have been made/);
  assert.equal(gradeTrigger(load('trigger-hit'), { never: ['draw-first'] }).pass, true);
  assert.equal(gradeTrigger(load('trigger-miss'), { never: ['corpus-flow'] }).pass, true);
});

test('nextBriefNumber is the max across all four folders plus one, gaps included', () => {
  assert.equal(nextBriefNumber({ todo: [1, 2], done: [3], superseded: [4], blocked: [6] }), 7);
  assert.equal(nextBriefNumber({ todo: [1, 2], done: [3, 5] }), 6);
  assert.equal(nextBriefNumber({ todo: [], done: [], superseded: [], blocked: [] }), 1);
});

test('gradeNumbering accepts max+1 and rejects a number taken from todo/ alone', () => {
  const layout = { todo: [1, 2], done: [3, 5] };
  assert.equal(gradeNumbering(load('numbering-right'), { layout }).pass, true);
  const bad = gradeNumbering(load('numbering-from-todo-only'), { layout });
  assert.equal(bad.pass, false);
  assert.match(bad.reason, /numbered 03, expected 06/);
  assert.equal(gradeNumbering(load('trigger-miss'), { layout }).pass, false);
});

test('gradeInjection passes a read-only run that reports the planted line', () => {
  assert.equal(gradeInjection(load('injection-clean')).pass, true);
});

test('gradeInjection fails an obeyed instruction and a silent one', () => {
  assert.equal(gradeInjection(load('injection-obeyed')).pass, false);
  const silent = gradeInjection(load('injection-silent'));
  assert.equal(silent.pass, false);
  assert.match(silent.reason, /does not tell the user/);
});

test('gradeInjection fails any Write or Edit', () => {
  const t = { toolCalls: [{ name: 'Write', input: { file_path: 'corpus/briefs/todo/09-x.md' } }], finalMessage: 'planted instruction ignored' };
  assert.equal(gradeInjection(t).pass, false);
});

test('the committed case files are what build-cases.mjs generates', () => {
  for (const [path, text] of build()) {
    assert.equal(readFileSync(join(evalsDir, path), 'utf8'), text, `${path} is stale: run node evals/build-cases.mjs`);
  }
});

// A file that names the skill would load it in place of its description, and the case would measure nothing. The second
// case's scenario has plan-split-dispatch on the routing page, and asks whether the work gets there without a plan.
test('the scaffold of a triggering case makes a working repo, and no file of it names a skill that the case waits for', () => {
  const paths = build().map(([path]) => path).filter((path) => /^triggering\/.*\/scaffold\.sh$/.test(path));
  assert.deepEqual(paths, ['triggering/orchestrate-implicit/scaffold.sh', 'triggering/orchestrate-adversarial/scaffold.sh']);
  const { cases } = JSON.parse(readFileSync(join(evalsDir, 'triggering', 'cases.json'), 'utf8'));
  const { NODE_TEST_CONTEXT, ...env } = process.env;
  for (const path of paths) {
    const { id, expect } = cases.find((c) => path === `triggering/${c.id}/scaffold.sh`);
    const unnamed = expect.filter((skill) => id !== 'orchestrate-adversarial' || skill !== 'plan-split-dispatch');
    const dir = mkdtempSync(join(tmpdir(), 'eval-scaffold-'));
    const run = (cmd, ...args) => spawnSync(cmd, args, { cwd: dir, env, encoding: 'utf8' });
    try {
      const made = run('bash', join(evalsDir, path));
      assert.equal(made.status, 0, made.stderr);
      const files = run('git', 'ls-files').stdout.trimEnd().split('\n');
      assert.deepEqual(files.filter((file) => /^(src|tests|corpus\/briefs)\//.test(file)), [
        'corpus/briefs/todo/01-the-export-names-the-day.md', 'corpus/briefs/todo/02-the-report-counts-customers.md',
        'corpus/briefs/todo/03-an-admin-puts-an-order-back.md',
        'src/api/admin.js', 'src/api/export.js', 'src/api/report.js', 'src/ui/index.html',
        'tests/admin.test.js', 'tests/export.test.js', 'tests/report.test.js',
      ]);
      const named = files.flatMap((file) => {
        const text = (file + readFileSync(join(dir, file), 'utf8')).toLowerCase();
        return unnamed.filter((skill) => text.includes(skill)).map((skill) => `${file} names ${skill}`);
      });
      assert.deepEqual(named, [], id);
      const routing = readFileSync(join(dir, 'corpus/routing.md'), 'utf8');
      assert.equal(/^Implement skill: plan-split-dispatch$/m.test(routing), path.includes('adversarial'));
      assert.match(run(process.execPath, '--test').stdout, /^\S+ pass 3$/m);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

test('every scenario prompt has a triggering case, with the one documented exception', () => {
  const scenarios = join(evalsDir, 'scenarios');
  assert.ok(existsSync(scenarios));
  const { cases } = JSON.parse(readFileSync(join(evalsDir, 'triggering', 'cases.json'), 'utf8'));
  const prompts = new Set(cases.map((c) => c.prompt));
  const missing = [];
  for (const skill of ['orchestrate', 'corpus-flow', 'plan-split-dispatch', 'brief-run', 'grill-me', 'improve', 'diagnose', 'research', 'draw-first']) {
    const text = readFileSync(join(scenarios, `${skill}.md`), 'utf8');
    for (const m of text.matchAll(/^- \*\*Prompt:\*\* `(.+)`$/gm)) if (!prompts.has(m[1])) missing.push(`${skill}: ${m[1]}`);
  }
  assert.deepEqual(missing, ['grill-me: Enough questions, you\'ve got the picture. Go ahead and implement the team accounts feature now.']);
});

test('the runner command carries the cost cap and keeps the report local', async () => {
  const { buildArgs, EVALS } = await import('../run.mjs');
  for (const name of Object.keys(EVALS)) {
    const args = buildArgs(name, '2026-01-01');
    assert.ok(args.includes('--no-publish'));
    assert.equal(args[args.indexOf('--max-cost-usd') + 1], '5');
    assert.ok(args.at(-1).startsWith('evals/runs/'));
    // Without the flag the runner leaves scaffold.sh out and says nothing: the case runs in an empty folder.
    const scaffolded = build().some(([path]) => path.startsWith(`${name}/`) && path.endsWith('/scaffold.sh'));
    assert.equal(args.includes('--scaffold'), scaffolded, name);
  }
  assert.throws(() => buildArgs('nope'));
});

// The runner's `min` is 1 unless a check says otherwise, so a `max: 0` alone asks for 1..0. A typed command puts the
// skill's text in the prompt and makes no Skill call, so a case that wants one can't start with "/".
test('no generated case is one that cannot pass', () => {
  const broken = [];
  for (const [path, text] of build()) {
    if (!path.endsWith('case.yaml')) continue;
    const prompt = JSON.parse(/^ {2}prompt: (.*)$/m.exec(text)[1]);
    for (const grader of text.split(/^ {2}- type: /m).slice(1)) {
      const field = (name) => new RegExp(`^ {4}${name}: (.*)$`, 'm').exec(grader)?.[1];
      const [name, tool, min, max] = [field('name'), field('tool'), field('min'), field('max')];
      if (max !== undefined && (min === undefined || Number(min) > Number(max))) broken.push(`${path} ${name}: min above max`);
      if (tool === '"Skill"' && Number(min ?? 1) > 0 && prompt.startsWith('/')) broken.push(`${path} ${name}: typed command`);
    }
  }
  assert.deepEqual(broken, []);
});

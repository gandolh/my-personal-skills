import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inventory, summarize, loadMode, tierOf, vendoredPrefixes } from './inventory-text.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const attribution = `## Vendored, with upstream pins

| Skill(s) | Upstream |
|---|---|
| \`hallmark\` (v2.0.0) | x |
| \`impeccable\` + the 4 \`impeccable-*\` agents | x |
| \`no-comments\` + the \`comment-sicko\` agent | x |
| \`web-platform/references/mwg/\` (20 guides) | x |

## Influences
| \`not-vendored\` | x |
`;

test('vendoredPrefixes reads only the vendored table, with agents and sub-folders', () => {
  const v = vendoredPrefixes(attribution);
  assert.ok(v.includes('skills/hallmark/'));
  assert.ok(v.includes('agents/impeccable-'));
  assert.ok(v.includes('agents/comment-sicko.md'));
  assert.ok(v.includes('skills/web-platform/references/mwg/'));
  assert.ok(!v.some((p) => p.includes('not-vendored')));
});

test('tierOf sorts instructions, skills, vendored text and the record apart', () => {
  const v = vendoredPrefixes(attribution);
  const cases = {
    'CLAUDE.md': 'repo-instructions',
    'corpus/CLAUDE.md': 'repo-instructions',
    'corpus/routing.md': 'repo-instructions',
    'docs/writing-skills.md': 'repo-instructions',
    'corpus/index.md': 'catalog',
    'corpus/wiki/status.md': 'record',
    'corpus/briefs/done/01-x.md': 'record',
    'docs/history.md': 'record',
    'house-style/CHANGELOG.md': 'record',
    'skills/base-ui/SKILL.md': 'skill',
    'skills/base-ui/references/dialog.md': 'skill-ref',
    'skills/hallmark/SKILL.md': 'vendored',
    'skills/web-platform/references/mwg/a.md': 'vendored',
    'skills/web-platform/SKILL.md': 'skill',
    'agents/impeccable-documenter.md': 'vendored',
    'agents/design-judge.md': 'agent',
    'agent-sources/brief-builder.md': 'agent',
    'evals/README.md': 'repo-instructions',
    'evals/scenarios/improve.md': 'eval-case',
    'house-style/test/fixtures/a.md': 'fixture',
  };
  for (const [path, tier] of Object.entries(cases)) assert.equal(tierOf(path, v), tier, path);
});

test('the real repo: every row has a tier and a load mode, and the tiers add up', () => {
  const rows = inventory(root);
  assert.ok(rows.length > 100);
  for (const r of rows) {
    assert.ok(r.tier, r.path);
    assert.ok(r.load, r.path);
  }
  assert.equal(rows.find((r) => r.path === 'CLAUDE.md').load, 'always');
  assert.match(loadMode({ path: 'corpus/CLAUDE.md', tier: 'repo-instructions' }, {}), /^lazy: .* corpus\/ is read$/);
  const total = summarize(rows).reduce((a, s) => a + s.bytes, 0);
  assert.equal(total, rows.reduce((a, r) => a + r.bytes, 0));
});

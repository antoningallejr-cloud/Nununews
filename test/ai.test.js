import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAiResponse } from '../src/ai.js';
import { applyResults, tooManyFailures } from '../src/judge.js';

test('přečte JSON pole i s textem okolo', () => {
  const out = parseAiResponse('Here you go:\n```json\n[{"id":"a1","keep":true}]\n```');
  assert.deepEqual(out, [{ id: 'a1', keep: true }]);
});

test('nepovedený JSON vrátí null', () => {
  assert.equal(parseAiResponse('[{"id":"a1",'), null);
  assert.equal(parseAiResponse('žádné pole'), null);
  assert.equal(parseAiResponse('{"id":"a1"}'), null);
});

const batch = {
  language: 'en',
  articles: [
    { url: 'u1', title: 'A', source_name: 'S', section: 'veda', image_url: '', article_published_at: '' },
    { url: 'u2', title: 'B', source_name: 'S', section: 'veda', image_url: '', article_published_at: '' },
    { url: 'u3', title: 'C', source_name: 'S', section: 'veda', image_url: '', article_published_at: '' },
    { url: 'u4', title: 'D', source_name: 'S', section: 'veda', image_url: '', article_published_at: '' },
  ],
};

test('přijme, odmítne, chybějící odpověď = odmítnuto, špatný jazyk = přeskočeno', () => {
  const { records, skipped } = applyResults(batch, [
    { id: 'a1', keep: true, score: 80, summary: 'Scientists found a new species of frog in the forest.' },
    { id: 'a2', keep: true, score: 30, summary: 'Low score article about the town.' },
    { id: 'a4', keep: true, score: 90, summary: 'Vědci objevili nový druh žáby, který je v lese.' },
  ], new Date('2026-12-04T10:00:00Z'));
  assert.deepEqual(records.map((r) => [r.url, r.status]), [['u1', 'accepted'], ['u2', 'rejected'], ['u3', 'rejected']]);
  assert.deepEqual(skipped, ['u4']);
  assert.equal(records[0].summary_cs, '');
  assert.equal(records[0].first_seen_at, '2026-12-04T10:00:00.000Z');
});

test('více než polovina selhaných dávek = chyba', () => {
  assert.equal(tooManyFailures(2, 3), true);
  assert.equal(tooManyFailures(1, 2), false);
  assert.equal(tooManyFailures(0, 0), false);
});

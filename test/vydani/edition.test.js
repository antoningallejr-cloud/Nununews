import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildEdition, slotForHour, prio, latestEditionAt, pruneEditions } from '../../src/vydani/edition.js';
import { pragueIso, isoWeek } from '../../src/time.js';

const now = new Date('2026-12-04T05:00:00Z'); // 6:00 v Praze (zima)
let n = 0;
const art = (o = {}) => ({
  url: `https://ex.com/${n++}`, status: 'accepted', section: 'veda', score: 80, language: 'en',
  source_name: `S${n}`, title: 't', first_seen_at: '2026-12-04T01:00:00Z', ...o,
});

test('název vydání podle pražské hodiny (s rezervou pro letní čas)', () => {
  assert.equal(slotForHour(6), 'ranní');
  assert.equal(slotForHour(7), 'ranní');
  assert.equal(slotForHour(13), 'polední');
  assert.equal(slotForHour(18), 'večerní');
  assert.equal(slotForHour(10), 'mimořádné');
});

test('id vydání je pražský ISO čas jako v n8n', () => {
  assert.equal(pragueIso(new Date('2026-12-04T05:00:00.000Z')), '2026-12-04T06:00:00.000+01:00');
  assert.equal(pragueIso(new Date('2026-07-01T04:00:00.000Z')), '2026-07-01T06:00:00.000+02:00');
});

test('ISO týden', () => {
  assert.deepEqual(isoWeek(new Date('2026-12-04T12:00:00Z')), { weekYear: 2026, week: 49 });
  assert.deepEqual(isoWeek(new Date('2027-01-01T12:00:00Z')), { weekYear: 2026, week: 53 });
});

test('filtr: jen přijaté, známá sekce, skóre ≥ 50, za 36 h, bez duplicit', () => {
  const rows = buildEdition([
    art({ url: 'u1' }),
    art({ url: 'u1' }),
    art({ status: 'rejected' }),
    art({ section: 'sport' }),
    art({ score: 49 }),
    art({ first_seen_at: '2026-12-02T10:00:00Z' }),
  ], null, now);
  assert.deepEqual(rows.map((r) => r.url), ['u1']);
  assert.equal(rows[0].slot, 'ranní');
  assert.equal(rows[0].rank, 1);
  assert.equal(rows[0].is_new, true);
});

test('kvóty: sekce, max 4 z jednoho zdroje, jazykový limit', () => {
  const many = Array.from({ length: 40 }, (_, i) => art({ section: 'ai', source_name: `Z${i % 8}` }));
  const rows = buildEdition(many, null, now);
  assert.equal(rows.length, 20);
  const perSrc = {};
  for (const r of rows) perSrc[r.source_name] = (perSrc[r.source_name] || 0) + 1;
  assert.ok(Object.values(perSrc).every((c) => c <= 4));

  const es = Array.from({ length: 10 }, (_, i) => art({ language: 'es', source_name: `E${i}` }));
  assert.equal(buildEdition(es, null, now).length, 6);
});

test('španělština: originál A2/B1 má přednost před zjednodušeným', () => {
  assert.equal(prio({ language: 'es', score: 70, b1_level: 'B1', simplified: false }), 75);
  assert.equal(prio({ language: 'es', score: 70, b1_level: 'B2', simplified: true }), 65);
  assert.equal(prio({ language: 'en', score: 70 }), 70);
});

test('is_new podle posledního vydání', () => {
  const rows = buildEdition([
    art({ url: 'old', first_seen_at: '2026-12-03T10:00:00Z', score: 90 }),
    art({ url: 'fresh', first_seen_at: '2026-12-04T03:00:00Z' }),
  ], '2026-12-03T18:00:00.000+01:00', now);
  const byUrl = Object.fromEntries(rows.map((r) => [r.url, r.is_new]));
  assert.deepEqual(byUrl, { old: false, fresh: true });
});

test('poslední vydání a mazání vydání starších 7 dní', () => {
  const rows = [
    { edition_at: '2026-11-20T06:00:00.000+01:00' },
    { edition_at: '2026-12-03T18:00:00.000+01:00' },
  ];
  assert.equal(latestEditionAt(rows), '2026-12-03T18:00:00.000+01:00');
  assert.equal(pruneEditions(rows, now).length, 1);
});

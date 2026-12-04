import { test } from 'node:test';
import assert from 'node:assert/strict';
import { itemsToArticles, selectNewArticles, cleanSnippet, pickImageUrl } from '../src/items.js';
import { activeSources } from '../src/sources.js';
import { parseCsv } from '../src/csv.js';
import { pruneOld } from '../src/store.js';

const now = new Date('2026-12-04T12:00:00Z');
const src = { name: 'Zdroj', language: 'cs', section: 'veda' };

test('zahodí položky starší 48 h, bez data ponechá, max 15', () => {
  const items = [
    { title: 'staré', link: 'https://e.cz/old', isoDate: '2026-12-01T00:00:00Z' },
    { title: 'bez data', link: 'https://e.cz/nodate' },
    ...Array.from({ length: 20 }, (_, i) => ({ title: `n${i}`, link: `https://e.cz/${i}`, isoDate: `2026-12-04T0${i % 10}:00:00Z` })),
  ];
  const out = itemsToArticles(items, src, now);
  assert.equal(out.length, 15);
  assert.ok(!out.some((a) => a.title === 'staré'));
});

test('úprava snippetu: bez HTML, sjednocené mezery, max 400 znaků', () => {
  assert.equal(cleanSnippet('<p>Ahoj\n\n  světe</p>'), 'Ahoj světe');
  assert.equal(cleanSnippet('x'.repeat(500)).length, 400);
});

test('obrázek jen přes http/https', () => {
  assert.equal(pickImageUrl({ 'media:thumbnail': { $: { url: 'https://i/a.jpg' } } }), 'https://i/a.jpg');
  assert.equal(pickImageUrl({ enclosure: { url: 'ftp://x/a.jpg', type: 'image/jpeg' } }), '');
  assert.equal(pickImageUrl({ enclosure: { url: 'https://x/a.mp3', type: 'audio/mpeg' } }), '');
});

test('bez duplicit, bez známých url, vyžaduje titulek, od nejnovějších', () => {
  const a = (url, title, ts) => ({ url, title, ts });
  const out = selectNewArticles(
    [a('u1', 'A', '2026-12-04T01'), a('u1', 'A2', '2026-12-04T05'), a('u2', '', '2026-12-04T06'), a('u3', 'C', '2026-12-04T09'), a('u4', 'D', '2026-12-04T08')],
    new Set(['u4']), 100,
  );
  assert.deepEqual(out.map((x) => x.url), ['u3', 'u1']);
});

test('aktivní zdroje z CSV', () => {
  const rows = parseCsv('name,feed_url,language,section,active,note\nA,https://a/feed,en,veda,true,"x, y"\nB,https://b/feed,cs,ai,false,\n');
  assert.deepEqual(activeSources(rows), [{ name: 'A', feed_url: 'https://a/feed', language: 'en', section: 'veda' }]);
  assert.equal(rows[0].note, 'x, y');
});

test('úklid smaže záznamy starší 14 dní', () => {
  const out = pruneOld([
    { url: 'old', first_seen_at: '2026-11-01T00:00:00Z' },
    { url: 'new', first_seen_at: '2026-12-01T00:00:00Z' },
  ], now);
  assert.deepEqual(out.map((a) => a.url), ['new']);
});

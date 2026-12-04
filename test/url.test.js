import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeUrl } from '../src/url.js';

test('odstraní #fragment a sledovací parametry', () => {
  assert.equal(
    normalizeUrl('https://ex.com/a?utm_source=x&id=5&fbclid=1&gclid=2&mc_cid=3&mc_eid=4#top'),
    'https://ex.com/a?id=5',
  );
});

test('ponechá obyčejnou adresu beze změny', () => {
  assert.equal(normalizeUrl('https://ex.com/clanek'), 'https://ex.com/clanek');
});

test('UTM parametry bez ohledu na velikost písmen', () => {
  assert.equal(normalizeUrl('https://ex.com/a?UTM_Medium=rss'), 'https://ex.com/a');
});

test('prázdná hodnota vrátí prázdný řetězec', () => {
  assert.equal(normalizeUrl(undefined), '');
});

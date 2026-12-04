import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeBatches, buildUserMessage } from '../src/batches.js';

const make = (n, language) => Array.from({ length: n }, (_, i) => ({
  url: `https://ex.com/${language}/${i}`, title: `T${i}`, snippet: 's', language, section: 'veda',
}));

test('angličtina po 20, španělština po 7', () => {
  const batches = makeBatches([...make(45, 'en'), ...make(15, 'es')]);
  assert.deepEqual(batches.map((b) => [b.language, b.articles.length]), [
    ['es', 7], ['es', 7], ['es', 1], ['en', 20], ['en', 20], ['en', 5],
  ]);
});

test('neznámý jazyk jde do angličtiny', () => {
  const batches = makeBatches(make(2, 'de'));
  assert.equal(batches.length, 1);
  assert.equal(batches[0].language, 'en');
});

test('zpráva obsahuje hlavičku dvakrát a články s id a1..', () => {
  const msg = buildUserMessage({ language: 'cs', articles: make(2, 'cs') });
  assert.ok(msg.startsWith('ALL articles below are in CZECH.'));
  assert.ok(msg.includes('\n\nReminder: ALL articles below are in CZECH.'));
  const json = JSON.parse(msg.split('Articles to judge (JSON array):\n')[1].split('\n\nReminder:')[0]);
  assert.deepEqual(json.map((a) => a.id), ['a1', 'a2']);
  assert.deepEqual(Object.keys(json[0]), ['id', 'language', 'section', 'title', 'snippet']);
});

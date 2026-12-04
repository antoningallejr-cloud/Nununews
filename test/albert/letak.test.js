import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findLetaky, pagesTodo, weekFinished, makeChunks, buildPrompt, parseAnswer, pruneOlderThan } from '../../src/albert/letak.js';

test('najde supermarketové letáky, nejnovější první (i přes přelom roku)', () => {
  const html = 'x https://letaky.albert.cz/49sm_akcni_letak/ y https://letaky.albert.cz/48sm_akcni_letak/ https://letaky.albert.cz/49sm_akcni_letak/ https://letaky.albert.cz/49hm_akcni_letak/';
  assert.deepEqual(findLetaky(html).map((l) => l.slug), ['49sm_akcni_letak', '48sm_akcni_letak']);
  const wrap = 'https://letaky.albert.cz/52sm_akcni_letak/ https://letaky.albert.cz/1sm_akcni_letak/';
  assert.deepEqual(findLetaky(wrap).map((l) => l.slug), ['1sm_akcni_letak', '52sm_akcni_letak']);
  assert.throws(() => findLetaky('<html></html>'), /nenašel supermarketový leták/);
});

const spreads = JSON.stringify([
  { pages: [{ images: { at1600: '/publitas/3577866/p1.jpg' } }] },
  { pages: [{ images: { at1200: '/publitas/3577866/p2.jpg' } }, { images: {} }, { images: { at2000: '/publitas/3577866/p4.jpg' } }] },
]);
const letaky = [{ slug: '49sm_akcni_letak', tyden: 49 }];

test('vybere nezpracované strany s adresou obrázku', () => {
  const todo = pagesTodo(letaky, [spreads], new Set(['3577866#1']));
  assert.deepEqual(todo.map((t) => [t.letak_id, t.strana, t.url]), [
    ['3577866', 2, 'https://view.publitas.com/publitas/3577866/p2.jpg'],
    ['3577866', 4, 'https://view.publitas.com/publitas/3577866/p4.jpg'],
  ]);
  assert.throws(() => pagesTodo(letaky, ['neni json'], new Set()), /Nepodařilo se přečíst strany/);
});

test('týden je hotový, když z nejnovějšího letáku nezbývá nic', () => {
  assert.equal(weekFinished(letaky, [], 49), true);
  assert.equal(weekFinished(letaky, [{ slug: '49sm_akcni_letak' }], 49), false);
  assert.equal(weekFinished(letaky, [], 50), false);
});

test('max 10 stran, po 2 ze stejného letáku', () => {
  const todo = [
    ...Array.from({ length: 3 }, (_, i) => ({ letak_id: 'A', slug: 'a', tyden: 49, strana: i + 1, url: 'u' })),
    ...Array.from({ length: 10 }, (_, i) => ({ letak_id: 'B', slug: 'b', tyden: 48, strana: i + 1, url: 'u' })),
  ];
  const chunks = makeChunks(todo);
  assert.deepEqual(chunks.map((c) => `${c.letak_id}:${c.strany.join('+')}`), ['A:1+2', 'A:3', 'B:1+2', 'B:3+4', 'B:5+6', 'B:7']);
});

test('prompt obsahuje čísla stran a datum', () => {
  const p = buildPrompt([3, 4], '2026-12-04');
  assert.ok(p.startsWith('The attached images are pages 3, 4 (in this order)'));
  assert.ok(p.includes('Today is 2026-12-04.'));
  assert.ok(p.includes('"strana":3,'));
});

test('odpověď AI: ceny, kategorie, chybějící strana se neoznačí', () => {
  const req = { letak_id: '3577866', slug: '49sm_akcni_letak', tyden: 49, strany: [3, 4] };
  const text = 'Tady: {"platnost_od":"2026-12-02","platnost_do":"špatně","pages":[{"strana":3,"items":[' +
    '{"nazev":"Máslo","cena":"24,90","cena_aplikace":"19,9 Kč","puvodni_cena":null,"kategorie":"OSTATNI"},' +
    '{"nazev":"Krkovice","cena":74.9,"kategorie":"maso"},' +
    '{"nazev":"Bez ceny","cena":0},{"nazev":"Zmrzka","cena":10,"kategorie":"nesmysl"}]}]}';
  const out = parseAnswer(req, text, 'T');
  assert.deepEqual(out.akce.map((a) => [a.nazev, a.cena, a.cena_aplikace, a.kategorie]), [
    ['Máslo', 24.9, 19.9, 'ostatni'], ['Krkovice', 74.9, null, 'maso'], ['Zmrzka', 10, null, 'ostatni'],
  ]);
  assert.equal(out.akce[0].platnost_od, '2026-12-02');
  assert.equal(out.akce[0].platnost_do, '');
  assert.deepEqual(out.strany.map((s) => [s.strana, s.polozek]), [[3, 3]]);
  assert.equal(parseAnswer(req, 'žádný json', 'T'), null);
});

test('mazání akcí starších 21 dní', () => {
  const now = new Date('2026-12-04T12:00:00Z');
  const rows = [{ zpracovano_at: '2026-11-01T00:00:00Z' }, { zpracovano_at: '2026-11-20T00:00:00Z' }];
  assert.equal(pruneOlderThan(rows, now).length, 1);
});

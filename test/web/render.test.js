import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderPage, groupEditions, editionName, editionFile, pickLetak } from '../../src/web/render.js';
import { findDeals, searchWords, kc, pct, esc, agoText, searchResultHtml } from '../../src/web/shared.js';

const now = new Date('2026-12-04T11:40:00Z');
const row = (o) => ({ edition_id: 'E2', edition_at: '2026-12-04T12:00:00.000+01:00', slot: 'polední', section: 'veda', rank: 1, url: 'https://ex.com/a', title: 'Titulek', source_name: 'Zdroj', language: 'en', summary: 'Shrnutí', is_new: true, ...o });

test('prázdná data: stránka „První vydání se připravuje“', () => {
  const html = renderPage({ now });
  assert.ok(html.includes('První vydání se připravuje'));
  assert.ok(html.includes('Připravujeme'));
  assert.ok(html.includes('Akce z letáku se připravují'));
});

test('vydání: hlavička, sekce, štítky a escapování', () => {
  const html = renderPage({ now, editionRows: [
    row({ title: '<b>Pozor</b>' }),
    row({ url: 'https://ex.com/es', language: 'es', b1_level: 'B2', simplified: true, summary_cs: 'Překlad', section: 'vareni' }),
  ] });
  assert.ok(html.includes('Polední vydání · pátek 4. 12. 2026 · 12:00'));
  assert.ok(html.includes('&lt;b&gt;Pozor&lt;/b&gt;'));
  assert.ok(html.includes('<span class="lvl">B2</span><span class="aiS">zjednodušeno AI</span>'));
  assert.ok(html.includes('Český překlad'));
  assert.ok(html.includes('<strong>V tomto vydání:</strong> 2 článků · EN 1 · CS 0 · ES 1'));
});

test('archiv: odkazy na soubory vydání a upozornění v archivním vydání', () => {
  const E1 = '2026-12-03T18:00:00.000+01:00';
  const rows = [row({}), row({ edition_id: E1, edition_at: E1, slot: 'večerní' })];
  const latest = renderPage({ now, editionRows: rows });
  assert.ok(latest.includes('href="vydani-2026-12-03-1800.html"'));
  assert.ok(latest.includes('>včera<'));
  const old = renderPage({ now, editionRows: rows, currentId: E1 });
  assert.ok(old.includes('Prohlížíte <strong>archivní vydání</strong>'));
  assert.ok(old.includes('href="index.html"'));
});

test('seskupení vydání a jejich názvy', () => {
  const list = groupEditions([row({}), row({ edition_id: 'E1', edition_at: '2026-12-03T18:00:00.000+01:00', slot: '' })]);
  assert.deepEqual(list.map((e) => e.id), ['E2', 'E1']);
  assert.equal(editionName(list[1]), 'Večerní vydání');
  assert.equal(editionFile('2026-12-04T06:00:12.000+01:00'), 'vydani-2026-12-04-0600.html');
});

const deal = (o) => ({ letak_id: 'L1', slug: '49sm_akcni_letak', strana: 1, nazev: 'Máslo', cena: 24.9, platnost_od: '2026-12-02', platnost_do: '2026-12-08', kategorie: 'ostatni', klicova_slova: 'máslo, pečení', ...o });

test('Albert: aktuální leták podle platnosti a bez duplicit', () => {
  const { akt, deals } = pickLetak([
    deal({}), deal({ strana: 2 }), deal({ nazev: 'Chléb', cena: 30 }),
    deal({ letak_id: 'L0', slug: '48sm_akcni_letak', platnost_od: '2026-11-25', platnost_do: '2026-12-01' }),
  ], '2026-12-04');
  assert.equal(akt.id, 'L1');
  assert.deepEqual(deals.map((d) => d.nazev), ['Máslo', 'Chléb']);
});

test('hledání: bez diakritiky a se zkrácenými koncovkami', () => {
  const deals = [deal({ nazev: 'Žitný chléb', klicova_slova: 'chléb, pečivo' }), deal({ nazev: 'Mléko', klicova_slova: 'mléko' })];
  assert.deepEqual(searchWords('Chleba žitný'), ['chleb', 'zitn']);
  assert.deepEqual(findDeals(deals, 'chleba').map((d) => d.nazev), ['Žitný chléb']);
  assert.deepEqual(findDeals(deals, 'mleka').map((d) => d.nazev), ['Mléko']);
  assert.deepEqual(findDeals(deals, '   '), []);
  assert.ok(searchResultHtml(deals, 'pivo', true, 's', 'u').includes('„pivo“ teď v Albertu v akci není.'));
  assert.ok(searchResultHtml(deals, 'mléko', true, 's', 'u').includes('1 položka'));
});

test('ceny, slevy, relativní čas', () => {
  assert.equal(kc(24.9), '24,90 Kč');
  assert.equal(kc(0), '');
  assert.equal(pct('-43 %'), 43);
  assert.equal(esc(`<a href="x">'`), '&lt;a href=&quot;x&quot;&gt;&#39;');
  const t = now.getTime();
  assert.equal(agoText(t - 5 * 60000, t, 4, 12), 'před 5 min');
  assert.equal(agoText(t - 3 * 3600000, t, 4, 12), 'před 3 h');
  assert.equal(agoText(t - 72 * 3600000, t, 1, 12), '1. 12.');
});

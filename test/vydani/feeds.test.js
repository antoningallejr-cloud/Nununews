import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseComic, comicRecord } from '../../src/vydani/comics.js';
import { latestPosts, feedUrlFor, shorten } from '../../src/vydani/creators.js';

const XKCD = `<feed><entry><title>Snow Day</title><link href="https://xkcd.com/3100/" rel="alternate"></link>
<updated>2026-12-03T00:00:00Z</updated><summary type="html">&lt;img src="https://imgs.xkcd.com/comics/snow.png" title="It's cold" alt="Snow" /&gt;</summary></entry></feed>`;

const SMBC = `<rss><channel><item><title>Saturday Morning Breakfast Cereal - Atoms</title><link>https://www.smbc-comics.com/comic/atoms</link>
<pubDate>Wed, 03 Dec 2026 12:00:00 +0000</pubDate><description>&lt;p&gt;&lt;img src="https://www.smbc-comics.com/comics/atoms.png" /&gt;&lt;br /&gt;Hovertext:&lt;br/&gt;Tiny &lt;b&gt;joke&lt;/b&gt;&lt;/p&gt;</description></item></channel></rss>`;

const AVIAN = `<rss><channel>
<item><title>Other</title><link>https://p.com/other</link><description>&lt;img src="https://p.com/o.jpg"&gt; Other-Series</description></item>
<item><title>Bird</title><link>https://p.com/bird</link><pubDate>Mon, 01 Dec 2026 10:00:00 +0000</pubDate><description>&lt;img src="https://p.com/b.jpg"&gt; Avian-Intelligence</description></item>
</channel></rss>`;

test('XKCD: název, odkaz, obrázek a popisek', () => {
  assert.deepEqual(parseComic('xkcd', XKCD), {
    nazev: 'Snow Day', odkaz: 'https://xkcd.com/3100/', obrazek_url: 'https://imgs.xkcd.com/comics/snow.png',
    popisek: "It's cold", vydano: '2026-12-03T00:00:00.000Z',
  });
});

test('SMBC: bez předpony v názvu, hovertext jako popisek', () => {
  const c = parseComic('smbc', SMBC);
  assert.equal(c.nazev, 'Atoms');
  assert.equal(c.popisek, 'Tiny joke');
  assert.equal(c.obrazek_url, 'https://www.smbc-comics.com/comics/atoms.png');
});

test('Avian: jen díly série Avian-Intelligence', () => {
  assert.equal(parseComic('avian', AVIAN).odkaz, 'https://p.com/bird');
});

test('neplatný feed = null (zůstane poslední uložený díl)', () => {
  assert.equal(comicRecord({ klic: 'xkcd' }, '<feed></feed>', 'now'), null);
  assert.equal(comicRecord({ klic: 'xkcd' }, '', 'now'), null);
});

const RSS = `<rss><channel>
<item><title>Pluralistic: Old one (01 Dec 2026)</title><link>https://pluralistic.net/1</link><pubDate>Mon, 01 Dec 2026 10:00:00 +0000</pubDate><description>Today's links Some text</description></item>
<item><title>Newest</title><link>https://pluralistic.net/3</link><pubDate>Wed, 03 Dec 2026 10:00:00 +0000</pubDate><description>&lt;p&gt;Newest: body&lt;/p&gt;</description></item>
<item><title>Middle</title><link>https://pluralistic.net/2</link><pubDate>Tue, 02 Dec 2026 10:00:00 +0000</pubDate><description>x</description></item>
<item><title>Oldest</title><link>https://pluralistic.net/0</link><pubDate>Sun, 30 Nov 2026 10:00:00 +0000</pubDate><description>x</description></item>
</channel></rss>`;

test('autoři: 3 nejnovější, očištěný název a perex', () => {
  const posts = latestPosts(RSS);
  assert.deepEqual(posts.map((p) => p.nazev), ['Newest', 'Middle', 'Old one']);
  assert.equal(posts[0].perex, 'body');
  assert.equal(posts[2].perex, 'Some text');
});

test('autoři: odpověď rss2json', () => {
  const body = JSON.stringify({ status: 'ok', items: [{ title: 'Hi', link: 'https://a.substack.com/p/hi', pubDate: '2026-12-03 08:00:00', description: '<p>Hello there</p>' }] });
  assert.deepEqual(latestPosts(body), [{ nazev: 'Hi', odkaz: 'https://a.substack.com/p/hi', vydano: '2026-12-03T08:00:00.000Z', perex: 'Hello there' }]);
});

test('Substack jde přes rss2json, ostatní přímo', () => {
  assert.ok(feedUrlFor('https://x.substack.com/feed').startsWith('https://api.rss2json.com/v1/api.json?rss_url=https%3A'));
  assert.equal(feedUrlFor('https://kechlibar.net/feed/'), 'https://kechlibar.net/feed/');
});

test('zkrácení perexu na celé slovo', () => {
  assert.equal(shorten('aaa bbb ccc ddd', 9), 'aaa bbb…');
});

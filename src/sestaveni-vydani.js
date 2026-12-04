// Hlavní program: sestaví nové vydání, obnoví komiksy a příspěvky autorů, smaže stará data.
// Spuštění: npm run sestaveni-vydani   (nepotřebuje žádný klíč)
import { readFile } from 'node:fs/promises';
import { parseCsv } from './csv.js';
import { readJson, writeJson } from './jsonfile.js';
import { loadArticles, saveArticles, pruneOld } from './store.js';
import { buildEdition, latestEditionAt, pruneEditions } from './vydani/edition.js';
import { comicRecord } from './vydani/comics.js';
import { feedUrlFor, latestPosts } from './vydani/creators.js';
import { fetchText } from './vydani/fetch.js';

const EDITIONS_FILE = 'data/editions.json';
const COMICS_FILE = 'data/komiksy.json';
const AUTHORS_FILE = 'data/autori.json';

async function updateComics(checkedAt) {
  const sources = parseCsv(await readFile('data/comics.csv', 'utf8'));
  const stored = await readJson(COMICS_FILE, []);
  const byKey = new Map(stored.map((c) => [c.klic, c]));
  await Promise.all(sources.map(async (src) => {
    try {
      const rec = comicRecord(src, await fetchText(src.feed_url), checkedAt);
      if (rec) byKey.set(src.klic, rec);
      else console.warn(`Komiks ${src.klic}: nejnovější díl nenalezen, nechávám poslední uložený.`);
    } catch (err) {
      console.warn(`Komiks ${src.klic}: ${err.message}, nechávám poslední uložený.`);
    }
  }));
  const out = [...byKey.values()].sort((a, b) => (a.poradi || 99) - (b.poradi || 99));
  await writeJson(COMICS_FILE, out);
  return out.length;
}

async function updateAuthors(checkedAt) {
  const creators = parseCsv(await readFile('data/creators.csv', 'utf8'))
    .filter((c) => String(c.active).toLowerCase() === 'true' && c.feed_url);
  const stored = await readJson(AUTHORS_FILE, []);
  const byKey = new Map(stored.map((a) => [String(a.poradi), a]));
  await Promise.all(creators.map(async (c) => {
    try {
      const posts = latestPosts(await fetchText(feedUrlFor(c.feed_url)));
      if (!posts.length) { console.warn(`Autor ${c.name}: žádné příspěvky, nechávám poslední stav.`); return; }
      byKey.set(String(c.poradi), { poradi: Number(c.poradi), name: c.name, prispevky: posts, zkontrolovano_at: checkedAt });
    } catch (err) {
      console.warn(`Autor ${c.name}: ${err.message}, nechávám poslední stav.`);
    }
  }));
  const out = [...byKey.values()].sort((a, b) => a.poradi - b.poradi);
  await writeJson(AUTHORS_FILE, out);
  return out.length;
}

async function main() {
  const now = new Date();
  const checkedAt = now.toISOString();

  // 1) Úklid: vydání starší 7 dní, články starší 14 dní.
  let editions = pruneEditions(await readJson(EDITIONS_FILE, []), now, 7);
  const articles = pruneOld(await loadArticles(), now, 14);

  // 2) Nové vydání.
  const rows = buildEdition(articles, latestEditionAt(editions), now);
  editions = editions.concat(rows);
  await writeJson(EDITIONS_FILE, editions);
  await saveArticles(articles);
  const counts = {};
  for (const r of rows) counts[r.section] = (counts[r.section] || 0) + 1;
  console.log(`Vydání ${rows[0]?.slot ?? '-'}: ${rows.length} článků`, counts);

  // 3) Komiksy a autoři (výpadek zdroje nevadí, zůstane poslední stav).
  console.log(`Komiksů uloženo: ${await updateComics(checkedAt)}`);
  console.log(`Autorů s příspěvky: ${await updateAuthors(checkedAt)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

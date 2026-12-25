// Stažení feedů ze sítě. Chyba jednoho feedu nezastaví ostatní.
import Parser from 'rss-parser';
import { itemsToArticles } from './items.js';

const TIMEOUT_MS = 20000;
const HEADERS = {
  'User-Agent': 'NunuNews/1.0 (+RSS reader)',
  Accept: 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.8',
};

const parser = new Parser({
  customFields: {
    item: [
      ['media:content', 'media:content', { keepArray: true }],
      ['media:thumbnail', 'media:thumbnail'],
      'summary',
    ],
  },
});

// Feed stahujeme sami přes fetch s AbortSignal: parser.parseURL() při timeoutu
// jen vrátí chybu, ale spojení nechá otevřené, a pomalý server pak drží běh
// GitHub Actions ještě ~8 minut po skončení programu (zbytečně spálené minuty).
async function fetchFeed(url) {
  const res = await fetch(url, { headers: HEADERS, redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) {
    await res.body?.cancel();
    throw new Error(`Status code ${res.status}`);
  }
  return parser.parseString(await res.text());
}

export async function fetchAllFeeds(sources, now = new Date()) {
  const results = await Promise.allSettled(
    sources.map(async (s) => itemsToArticles((await fetchFeed(s.feed_url)).items ?? [], s, now)),
  );
  const articles = [];
  const errors = [];
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') articles.push(...r.value);
    else errors.push(`${sources[i].name}: ${r.reason?.message ?? r.reason}`);
  });
  return { articles, errors };
}

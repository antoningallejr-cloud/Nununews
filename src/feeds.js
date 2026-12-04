// Stažení feedů ze sítě. Chyba jednoho feedu nezastaví ostatní.
import Parser from 'rss-parser';
import { itemsToArticles } from './items.js';

const parser = new Parser({
  timeout: 20000,
  headers: { 'User-Agent': 'NunuNews/1.0 (+RSS reader)' },
  customFields: {
    item: [
      ['media:content', 'media:content', { keepArray: true }],
      ['media:thumbnail', 'media:thumbnail'],
      'summary',
    ],
  },
});

export async function fetchAllFeeds(sources, now = new Date()) {
  const results = await Promise.allSettled(
    sources.map(async (s) => itemsToArticles((await parser.parseURL(s.feed_url)).items ?? [], s, now)),
  );
  const articles = [];
  const errors = [];
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') articles.push(...r.value);
    else errors.push(`${sources[i].name}: ${r.reason?.message ?? r.reason}`);
  });
  return { articles, errors };
}

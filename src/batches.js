// Rozdělení článků do dávek podle jazyka a sestavení zprávy pro Clauda.
import { BATCH_SIZE, LANGUAGES } from './config.js';
import { BATCH_HEAD } from './prompt.js';
import { normalizeLanguage } from './items.js';

export function makeBatches(articles) {
  const batches = [];
  for (const lang of LANGUAGES) {
    const group = articles.filter((a) => normalizeLanguage(a.language) === lang);
    const size = BATCH_SIZE[lang];
    for (let i = 0; i < group.length; i += size) {
      batches.push({ language: lang, articles: group.slice(i, i + size) });
    }
  }
  return batches;
}

export function buildUserMessage(batch) {
  const head = BATCH_HEAD[batch.language];
  const items = batch.articles.map((a, i) => ({
    id: `a${i + 1}`,
    language: batch.language,
    section: a.section,
    title: a.title,
    snippet: a.snippet,
  }));
  return `${head}\n\nArticles to judge (JSON array):\n${JSON.stringify(items)}\n\nReminder: ${head}`;
}

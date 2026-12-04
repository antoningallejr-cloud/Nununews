// Úložiště posouzených článků: data/articles.json (pole záznamů).
import { readFile, writeFile } from 'node:fs/promises';
import { ARTICLES_FILE, KEEP_DAYS } from './config.js';

export async function loadArticles(file = ARTICLES_FILE) {
  try {
    const data = JSON.parse(await readFile(file, 'utf8'));
    return Array.isArray(data) ? data : [];
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

export async function saveArticles(articles, file = ARTICLES_FILE) {
  await writeFile(file, JSON.stringify(articles, null, 2) + '\n', 'utf8');
}

// Smaže záznamy starší než KEEP_DAYS dní podle first_seen_at.
export function pruneOld(articles, now = new Date(), days = KEEP_DAYS) {
  const limit = now.getTime() - days * 24 * 3600 * 1000;
  return articles.filter((a) => {
    const t = Date.parse(a.first_seen_at);
    return Number.isNaN(t) || t >= limit;
  });
}

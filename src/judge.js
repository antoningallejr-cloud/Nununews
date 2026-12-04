// Převod odpovědi Clauda na záznamy k uložení (čistá logika).
import { MIN_SCORE } from './config.js';
import { isWrongLanguage } from './language.js';

// Vrátí { records, skipped }: records jdou do data/articles.json,
// skipped jsou články se shrnutím ve špatném jazyce (posoudí se znovu příště).
export function applyResults(batch, results, now = new Date()) {
  const byId = new Map(results.map((r) => [String(r?.id), r]));
  const firstSeen = now.toISOString();
  const isEs = batch.language === 'es';
  const records = [];
  const skipped = [];

  batch.articles.forEach((a, i) => {
    const r = byId.get(`a${i + 1}`);
    const score = Number(r?.score);
    if (!r || r.keep !== true || !(score >= MIN_SCORE)) {
      records.push({ url: a.url, status: 'rejected', first_seen_at: firstSeen });
      return;
    }
    const summary = String(r.summary ?? '').trim();
    if (!summary || isWrongLanguage(summary, batch.language)) {
      skipped.push(a.url);
      return;
    }
    records.push({
      url: a.url,
      status: 'accepted',
      title: a.title,
      source_name: a.source_name,
      language: batch.language,
      section: a.section,
      first_seen_at: firstSeen,
      score,
      summary,
      summary_cs: isEs ? String(r.summary_cs ?? '') : '',
      b1_level: isEs ? String(r.b1_level ?? '') : '',
      simplified: isEs ? r.simplified === true : false,
      image_url: a.image_url,
      article_published_at: a.article_published_at,
    });
  });
  return { records, skipped };
}

// Selhala víc než polovina dávek? Pak má běh skončit chybou.
export function tooManyFailures(failed, total) {
  return total > 0 && failed > total / 2;
}

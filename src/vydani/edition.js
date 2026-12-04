// Výběr článků do vydání (přepis uzlu „Sestavit vydání“ z n8n).
import { pragueParts, pragueIso } from '../time.js';

export const TARGETS = { novinky: 25, veda: 25, ai: 20, cestovani: 15, vareni: 15 };
export const MAX_TOTAL = 120;
export const MIN_SCORE = 50;
export const LANG_CAP = { cs: 24, es: 6 };   // cca 75 % en, 20 % cs, 5 % es
export const MAX_PER_SOURCE = 4;
export const WINDOW_HOURS = 36;             // bere přijaté články za posledních 36 h

function ts(a) {
  const t = new Date(a.article_published_at || a.first_seen_at || 0).getTime();
  return Number.isNaN(t) ? 0 : t;
}

// Španělština: přednost originálům na úrovni A2/B1 před zjednodušenými.
export function prio(a) {
  let p = Number(a.score) || 0;
  if (a.language === 'es') {
    const easy = !a.simplified && (a.b1_level === 'A2' || a.b1_level === 'B1');
    p += easy ? 5 : -5;
  }
  return p;
}

// Název vydání podle pražské hodiny. GitHub Actions počítá čas v UTC, takže v létě
// běh naplánovaný na 6:00 zimního času proběhne v 7:00; proto bereme okno 3 hodin.
export function slotForHour(hour) {
  if (hour >= 6 && hour < 9) return 'ranní';
  if (hour >= 12 && hour < 15) return 'polední';
  if (hour >= 18 && hour < 21) return 'večerní';
  return 'mimořádné';
}

// Vrátí řádky nového vydání. `articles` = obsah data/articles.json,
// `prevEditionAt` = čas posledního vydání (nebo null), `now` = čas sestavení.
export function buildEdition(articles, prevEditionAt, now = new Date()) {
  const since = now.getTime() - WINDOW_HOURS * 3600 * 1000;
  const prevAt = prevEditionAt ? new Date(prevEditionAt).getTime() : null;

  const seen = new Set();
  const bySection = {};
  for (const a of articles) {
    if (!a || !a.url || a.status !== 'accepted' || !TARGETS[a.section]) continue;
    const firstSeen = new Date(a.first_seen_at || 0).getTime();
    if (!(firstSeen > since)) continue;
    if (!(Number(a.score) >= MIN_SCORE) || seen.has(a.url)) continue;
    seen.add(a.url);
    (bySection[a.section] ??= []).push(a);
  }

  const langCount = { en: 0, cs: 0, es: 0 };
  const editionId = pragueIso(now);
  const slot = slotForHour(pragueParts(now).hour);
  const out = [];
  for (const section of Object.keys(TARGETS)) {
    const list = (bySection[section] || []).slice().sort((x, y) => (prio(y) - prio(x)) || (ts(y) - ts(x)));
    const perSource = {};
    let rank = 0;
    for (const a of list) {
      if (rank >= TARGETS[section] || out.length >= MAX_TOTAL) break;
      const lang = a.language || 'en';
      if (LANG_CAP[lang] !== undefined && (langCount[lang] || 0) >= LANG_CAP[lang]) continue;
      const src = a.source_name || '';
      if ((perSource[src] || 0) >= MAX_PER_SOURCE) continue;
      perSource[src] = (perSource[src] || 0) + 1;
      langCount[lang] = (langCount[lang] || 0) + 1;
      rank += 1;
      const firstSeen = new Date(a.first_seen_at || 0).getTime();
      const row = {
        edition_id: editionId,
        edition_at: editionId,
        slot,
        section,
        rank,
        url: a.url,
        title: a.title || '',
        source_name: src,
        language: lang,
        summary: a.summary || '',
        summary_cs: a.summary_cs || '',
        b1_level: a.b1_level || '',
        simplified: a.simplified === true,
        image_url: a.image_url || '',
        is_new: prevAt === null || Number.isNaN(prevAt) ? true : firstSeen > prevAt,
      };
      if (a.article_published_at) row.article_published_at = a.article_published_at;
      out.push(row);
    }
  }
  return out;
}

// Čas posledního vydání z uložených řádků (nebo null).
export function latestEditionAt(rows) {
  let best = null;
  for (const r of rows) {
    const t = new Date(r.edition_at).getTime();
    if (!Number.isNaN(t) && (best === null || t > best.t)) best = { t, at: r.edition_at };
  }
  return best ? best.at : null;
}

// Smaže řádky vydání starší než `days` dní.
export function pruneEditions(rows, now = new Date(), days = 7) {
  const limit = now.getTime() - days * 24 * 3600 * 1000;
  return rows.filter((r) => {
    const t = new Date(r.edition_at).getTime();
    return Number.isNaN(t) || t >= limit;
  });
}

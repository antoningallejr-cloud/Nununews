// Převod položky z RSS/Atom feedu na článek a výběr čerstvých položek (čistá logika, bez sítě).
import { normalizeUrl, isHttpUrl } from './url.js';
import { MAX_AGE_HOURS, MAX_ITEMS_PER_FEED, SNIPPET_MAX_CHARS, DEFAULT_LANGUAGE, LANGUAGES } from './config.js';

export function cleanSnippet(text, max = SNIPPET_MAX_CHARS) {
  return String(text ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function attr(node, name) {
  if (!node) return undefined;
  const n = Array.isArray(node) ? node[0] : node;
  return n?.$?.[name] ?? n?.[name];
}

export function pickImageUrl(item) {
  const candidates = [];
  const media = item['media:content'];
  for (const m of Array.isArray(media) ? media : media ? [media] : []) {
    const medium = attr(m, 'medium');
    const type = attr(m, 'type');
    if (!medium || medium === 'image' || String(type ?? '').startsWith('image')) candidates.push(attr(m, 'url'));
  }
  candidates.push(attr(item['media:thumbnail'], 'url'));
  const enc = item.enclosure;
  if (enc && String(enc.type ?? '').startsWith('image')) candidates.push(enc.url);
  return candidates.find(isHttpUrl) ?? '';
}

export function parseDate(item) {
  const raw = item.isoDate ?? item.pubDate ?? item.published ?? item.updated;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function normalizeLanguage(lang) {
  const l = String(lang ?? '').toLowerCase().trim();
  return LANGUAGES.includes(l) ? l : DEFAULT_LANGUAGE;
}

// Z položek jednoho feedu vybere čerstvé (max 48 h, bez data ponechá) a vrátí max 15 nejnovějších článků.
export function itemsToArticles(items, source, now = new Date()) {
  const limit = now.getTime() - MAX_AGE_HOURS * 3600 * 1000;
  return items
    .map((item) => ({ item, date: parseDate(item) }))
    .filter(({ date }) => !date || date.getTime() >= limit)
    .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0))
    .slice(0, MAX_ITEMS_PER_FEED)
    .map(({ item, date }) => {
      const published = date ? date.toISOString() : '';
      return {
        url: normalizeUrl(item.link ?? item.guid),
        title: cleanSnippet(item.title, 500),
        snippet: cleanSnippet(item.contentSnippet ?? item.content ?? item.summary),
        source_name: source.name,
        language: normalizeLanguage(source.language),
        section: source.section,
        article_published_at: published,
        ts: published || now.toISOString(),
        image_url: pickImageUrl(item),
      };
    });
}

// Sjednotí podle url, vyřadí už posouzené, seřadí od nejnovějších a vezme max `max` kusů.
export function selectNewArticles(articles, knownUrls, max) {
  const seen = new Set();
  const out = [];
  for (const a of articles) {
    if (!a.url || !a.title || seen.has(a.url) || knownUrls.has(a.url)) continue;
    seen.add(a.url);
    out.push(a);
  }
  return out.sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, max);
}

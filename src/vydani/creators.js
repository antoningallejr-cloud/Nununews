// Příspěvky autorů: 3 nejnovější z každého feedu (přepis uzlu „Vybrat poslední příspěvky“).
import { dec, tag, iso, isHttp } from './xml.js';

export const LIMIT = 3;

function strip(h) {
  return dec(dec(String(h || '')).replace(/<[^>]+>/g, ' ')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function shorten(s, n) {
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), n - 30)).replace(/[,;:\s]+$/, '') + '…';
}

export function parseXmlPosts(xml) {
  const blocks = xml.match(/<item[ >][\s\S]*?<\/item>/g) || xml.match(/<entry[ >][\s\S]*?<\/entry>/g) || [];
  return blocks.map((b) => {
    let link = dec(tag(b, 'link'));
    if (!isHttp(link)) {
      const m = b.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/) || b.match(/<link[^>]*href="([^"]+)"/);
      link = m ? dec(m[1]) : '';
    }
    const title = strip(tag(b, 'title')).replace(/^Pluralistic:\s*/, '').replace(/\s*\(\d{1,2} [A-Z][a-z]{2} \d{4}\)$/, '');
    const body = tag(b, 'description') || tag(b, 'summary') || tag(b, 'content:encoded') || tag(b, 'content');
    let perex = strip(body).replace(/^Today's links\s*/, '').replace(/\s*Hey look at this:[\s\S]*$/, '');
    if (title && perex.startsWith(title)) perex = perex.slice(title.length).replace(/^[\s:–-]+/, '');
    return { nazev: title, odkaz: link, vydano: iso(dec(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date'))), perex: shorten(perex, 220) };
  }).filter((p) => p.nazev && isHttp(p.odkaz));
}

// Substack blokoval n8n Cloud, proto jeho feedy jdou přes službu rss2json, která vrací JSON.
export function parseRss2Json(txt) {
  const j = JSON.parse(txt);
  if (!j || j.status !== 'ok' || !Array.isArray(j.items)) return [];
  return j.items.map((it) => {
    const title = strip(it.title);
    let perex = strip(it.description || it.content || '');
    if (title && perex.startsWith(title)) perex = perex.slice(title.length).trim();
    const d = it.pubDate ? iso(String(it.pubDate).replace(' ', 'T') + 'Z') : null;
    return { nazev: title, odkaz: String(it.link || ''), vydano: d, perex: shorten(perex, 220) };
  }).filter((p) => p.nazev && isHttp(p.odkaz));
}

export function feedUrlFor(feedUrl) {
  return /substack\.com/i.test(feedUrl || '')
    ? 'https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(feedUrl)
    : feedUrl;
}

// Z odpovědi feedu vrátí nejvýš 3 nejnovější příspěvky (prázdné pole = ponechat starý stav).
export function latestPosts(body) {
  if (!body) return [];
  let posts = [];
  try { posts = body.trim().charAt(0) === '{' ? parseRss2Json(body) : parseXmlPosts(body); } catch { posts = []; }
  posts.sort((x, y) => String(y.vydano || '').localeCompare(String(x.vydano || '')));
  return posts.slice(0, LIMIT);
}

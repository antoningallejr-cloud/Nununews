// Komiksy: z každého feedu nejnovější díl (přepis uzlu „Najít nejnovější díly“).
import { dec, tag, attr, iso, isHttp } from './xml.js';

function strip(h) {
  return dec(String(h || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

export function parseComic(klic, xml) {
  if (klic === 'xkcd') {
    const e = (xml.match(/<entry>([\s\S]*?)<\/entry>/) || [])[1];
    if (!e) return null;
    const s = dec(tag(e, 'summary'));
    return { nazev: dec(tag(e, 'title')), odkaz: attr(e, 'link', 'href'), obrazek_url: attr(s, 'img', 'src'), popisek: attr(s, 'img', 'title') || attr(s, 'img', 'alt'), vydano: iso(tag(e, 'updated')) };
  }
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
  if (klic === 'smbc') {
    const it = items[0];
    if (!it) return null;
    const d = dec(tag(it, 'description'));
    const hv = (d.match(/Hovertext:<br\s*\/?>([\s\S]*?)<\/p>/i) || [])[1] || '';
    return { nazev: dec(tag(it, 'title')).replace(/^Saturday Morning Breakfast Cereal\s*-\s*/, ''), odkaz: dec(tag(it, 'link')), obrazek_url: attr(d, 'img', 'src'), popisek: strip(hv), vydano: iso(dec(tag(it, 'pubDate'))) };
  }
  if (klic === 'avian') {
    // Feed MiniFantasyTheater obsahuje víc sérií – bereme jen díly označené Avian-Intelligence.
    const it = items.find((i) => /Avian-Intelligence/i.test(dec(tag(i, 'description'))));
    if (!it) return null;
    const d = dec(tag(it, 'description'));
    return { nazev: dec(tag(it, 'title')), odkaz: dec(tag(it, 'link')), obrazek_url: attr(d, 'img', 'src'), popisek: '', vydano: iso(dec(tag(it, 'pubDate'))) };
  }
  return null;
}

// Z XML jednoho zdroje udělá záznam komiksu, nebo null (pak zůstane poslední uložený díl).
export function comicRecord(src, xml, checkedAt) {
  if (!src || !xml) return null;
  let c = null;
  try { c = parseComic(src.klic, xml); } catch { c = null; }
  if (!c || !isHttp(c.odkaz) || !isHttp(c.obrazek_url)) return null;
  return {
    klic: src.klic, poradi: Number(src.poradi), serie: src.serie, autor: src.autor, archiv_url: src.archiv_url,
    nazev: c.nazev || src.serie, odkaz: c.odkaz, obrazek_url: c.obrazek_url, popisek: c.popisek || '',
    vydano: c.vydano || checkedAt, zkontrolovano_at: checkedAt,
  };
}

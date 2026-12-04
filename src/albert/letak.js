// Čistá logika čtení letáku Albert (přepis uzlů z n8n workflow „ŇuňuNews – Albert leták“).

export const MAX_PAGES = 10;   // za jeden běh nejvýš 10 stran
export const CHUNK = 2;        // po 2 stranách na jeden dotaz na AI
export const KEEP_DAYS = 21;   // akce a strany starší 21 dní se mažou
const KATS = ['maso', 'pecivo', 'drogerie', 'zmrzlina', 'ostatni'];

// Najde na albert.cz/aktualni-letaky supermarketové letáky (např. 49sm_akcni_letak), nejnovější první.
export function findLetaky(html) {
  const re = /letaky[.]albert[.]cz\/([0-9]{1,2})sm_akcni_letak\//gi;
  const found = {};
  let m;
  while ((m = re.exec(String(html || ''))) !== null) found[m[1] + 'sm_akcni_letak'] = Number(m[1]);
  const list = Object.keys(found).map((slug) => ({ slug, tyden: found[slug] }));
  if (!list.length) {
    throw new Error('Na albert.cz/aktualni-letaky jsem nenašel supermarketový leták (…sm_akcni_letak). Stránka Albertu se možná změnila.');
  }
  const weeks = list.map((x) => x.tyden);
  const wrap = weeks.some((w) => w >= 45) && weeks.some((w) => w <= 8);
  return list
    .map((x) => ({ slug: x.slug, tyden: x.tyden, poradi: wrap && x.tyden <= 8 ? x.tyden + 100 : x.tyden }))
    .sort((a, b) => b.poradi - a.poradi);
}

// Ze spreads.json všech letáků vybere dosud nezpracované strany.
// `spreadsList[i]` je text spreads.json pro `letaky[i]`, `done` je Set „letak_id#strana“.
export function pagesTodo(letaky, spreadsList, done) {
  const todo = [];
  letaky.forEach((l, idx) => {
    let spreads;
    try {
      spreads = JSON.parse(spreadsList[idx]);
    } catch {
      throw new Error('Nepodařilo se přečíst strany letáku ' + l.slug);
    }
    const pages = [];
    for (const s of spreads || []) for (const p of (s.pages || [])) pages.push(p);
    pages.forEach((p, n) => {
      const img = p && p.images ? (p.images.at1600 || p.images.at1200 || p.images.at2000) : '';
      if (!img) return;
      const letakId = String(img).split('/')[2] || l.slug;
      const strana = n + 1;
      if (done.has(letakId + '#' + strana)) return;
      todo.push({ letak_id: letakId, slug: l.slug, tyden: l.tyden, strana, url: 'https://view.publitas.com' + img });
    });
  });
  return todo;
}

// Nový leták pro tento týden je celý přečtený → do konce týdne už nespouštět.
export function weekFinished(letaky, todo, currentWeek) {
  const newest = letaky[0];
  return !!(newest && Number(newest.tyden) === currentWeek && !todo.some((t) => t.slug === newest.slug));
}

// Nejvýš MAX_PAGES stran, po CHUNK stranách ze stejného letáku.
export function makeChunks(todo) {
  const chunks = [];
  for (const p of todo.slice(0, MAX_PAGES)) {
    const last = chunks[chunks.length - 1];
    if (last && last.letak_id === p.letak_id && last.pages.length < CHUNK) last.pages.push(p);
    else chunks.push({ letak_id: p.letak_id, slug: p.slug, tyden: p.tyden, pages: [p] });
  }
  return chunks.map((c) => ({
    letak_id: c.letak_id, slug: c.slug, tyden: c.tyden,
    strany: c.pages.map((p) => p.strana), urls: c.pages.map((p) => p.url),
  }));
}

export function buildPrompt(nums, today) {
  return [
    'The attached images are pages ' + nums.join(', ') + ' (in this order) of the current weekly promotional leaflet of the Czech supermarket chain Albert. Today is ' + today + '.',
    'Extract EVERY promoted product shown on these pages. Ignore recipes, app advertisements, general slogans and anything without a price.',
    'Prices in the leaflet are often printed with small raised cents, e.g. "44 90" or "4490" means 44.90 CZK, "279,-" means 279 CZK.',
    'For each product return:',
    '- nazev: product name in Czech as printed, including brand (e.g. "Vepřová panenská svíčková", "Zmrzlina Magnum").',
    '- mnozstvi: pack size or unit as printed (e.g. "500 g", "1 kg", "4 x 90 ml"), or "".',
    '- cena: final promotional price in CZK as a number WITHOUT the Můj Albert app; if only an app price exists, use it here.',
    '- cena_aplikace: lower price with the Můj Albert app as a number, or null if there is none.',
    '- puvodni_cena: the regular or crossed-out price as a number, or null.',
    '- sleva: discount as printed, e.g. "-43 %", or "".',
    '- poznamka: short Czech note if important (e.g. "vybrané druhy", "při koupi 2 ks", "1 kg = 99,80 Kč"), or "".',
    '- kategorie: exactly one of: maso (fresh or chilled meat, poultry, minced meat, sausages, ham, salami, other meat products), pecivo (bread, rolls, baguettes, buns, croissants, sweet bakery goods, toast bread), drogerie (detergents, cleaning products, cosmetics, personal hygiene, toilet paper, tissues, diapers), zmrzlina (ice cream, ice lollies, frozen desserts), ostatni (everything else, including fish).',
    '- klicova_slova: 3 to 8 comma-separated lowercase Czech search words in basic (nominative) form, generic terms a shopper would type, e.g. "mouka, hladká mouka, pečení".',
    'Also return the leaflet validity if it is printed on these pages: platnost_od and platnost_do as YYYY-MM-DD, otherwise "".',
    'Reply ONLY with JSON, no prose, no code fences, in this shape:',
    '{"platnost_od":"","platnost_do":"","pages":[{"strana":' + nums[0] + ',"items":[{"nazev":"","mnozstvi":"","cena":0,"cena_aplikace":null,"puvodni_cena":null,"sleva":"","poznamka":"","kategorie":"ostatni","klicova_slova":""}]}]}',
    'Include one entry in "pages" for every page number listed above, with an empty items array if the page has no products.',
  ].join('\n');
}

function num(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(String(v).replace(',', '.').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}
function txt(v, max) {
  return String(v === null || v === undefined ? '' : v).trim().slice(0, max || 200);
}
function isoDate(v) {
  const s = txt(v, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : '';
}

// Převede odpověď AI na akce a značky zpracovaných stran. Vrátí null, když odpověď nejde přečíst.
// Stránka, kterou AI nevrátila, se neoznačí jako hotová (zkusí se příště).
export function parseAnswer(req, text, nowIso) {
  const raw = String(text || '').trim();
  const a = raw.indexOf('{');
  const b = raw.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  let data;
  try { data = JSON.parse(raw.slice(a, b + 1)); } catch { return null; }
  const od = isoDate(data.platnost_od);
  const doo = isoDate(data.platnost_do);
  const pages = Array.isArray(data.pages) ? data.pages : [];
  const akce = [];
  const strany = [];
  for (const strana of req.strany) {
    const pg = pages.find((p) => Number(p && p.strana) === strana);
    if (!pg) continue;
    const items = Array.isArray(pg.items) ? pg.items : [];
    let count = 0;
    for (const it of items) {
      const nazev = txt(it && it.nazev, 160);
      const cena = num(it && it.cena);
      if (!nazev || cena === null) continue;
      const kat = KATS.includes(String(it.kategorie || '').toLowerCase()) ? String(it.kategorie).toLowerCase() : 'ostatni';
      akce.push({
        letak_id: String(req.letak_id), slug: req.slug, tyden: Number(req.tyden) || 0, strana,
        nazev, mnozstvi: txt(it.mnozstvi, 60), cena, cena_aplikace: num(it.cena_aplikace),
        puvodni_cena: num(it.puvodni_cena), sleva: txt(it.sleva, 20), poznamka: txt(it.poznamka, 120),
        kategorie: kat, klicova_slova: txt(it.klicova_slova, 200).toLowerCase(),
        platnost_od: od, platnost_do: doo, zpracovano_at: nowIso,
      });
      count++;
    }
    strany.push({ letak_id: String(req.letak_id), slug: req.slug, strana, polozek: count, zpracovano_at: nowIso });
  }
  return { akce, strany };
}

// Smaže záznamy starší než KEEP_DAYS dní podle zpracovano_at.
export function pruneOlderThan(rows, now = new Date(), days = KEEP_DAYS) {
  const limit = now.getTime() - days * 24 * 3600 * 1000;
  return rows.filter((r) => {
    const t = Date.parse(r.zpracovano_at);
    return Number.isNaN(t) || t >= limit;
  });
}

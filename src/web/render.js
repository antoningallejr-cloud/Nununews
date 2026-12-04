// Vykreslení stránky ŇuňuNews (přepis uzlu „Vykreslit stránku“ z n8n).
// Rozdíl proti n8n: stránka je statická. Každé vydání má vlastní soubor
// a hledání v akcích Albertu běží v prohlížeči (JavaScript ve stránce).
import { pragueParts, pragueDate } from '../time.js';
import { sunflower, favicon } from './sunflower.js';
import { CSS } from './styles.js';
import * as shared from './shared.js';

const { esc, safeUrl, norm, kc, pct, sortDeals, dealCard, agoText } = shared;

const DAYS = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];
const SECTIONS = [
  { id: 'novinky', name: 'Novinky' },
  { id: 'cestovani', name: 'Cestování' },
  { id: 'vareni', name: 'Vaření a pečení' },
  { id: 'veda', name: 'Věda' },
  { id: 'ai', name: 'AI' },
];
const LANG = { en: 'EN', cs: 'CS', es: 'ES' };
const KATEG = [
  { id: 'maso', name: 'Maso' },
  { id: 'pecivo', name: 'Pečivo' },
  { id: 'drogerie', name: 'Drogerie' },
  { id: 'zmrzlina', name: 'Zmrzlina' },
];
const isTrue = (v) => v === true || v === 'true';

function toDate(v) {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}
function hm(p) { return p.hour + ':' + String(p.minute).padStart(2, '0'); }

// Název souboru pro vydání, např. vydani-2026-12-04-0600.html
export function editionFile(id) {
  const d = toDate(id);
  if (!d) return 'vydani-' + String(id).replace(/[^0-9A-Za-z]/g, '') + '.html';
  const p = pragueParts(d);
  return 'vydani-' + pragueDate(d) + '-' + String(p.hour).padStart(2, '0') + String(p.minute).padStart(2, '0') + '.html';
}

// Seskupí řádky z data/editions.json do vydání, od nejnovějšího.
export function groupEditions(rows) {
  const editions = {};
  for (const r of rows) {
    if (!r || !r.edition_id || !r.url) continue;
    if (!editions[r.edition_id]) editions[r.edition_id] = { id: r.edition_id, at: toDate(r.edition_at) || toDate(r.edition_id), slot: r.slot || '', items: [] };
    editions[r.edition_id].items.push(r);
  }
  return Object.values(editions).sort((a, b) => (b.at ? b.at.getTime() : 0) - (a.at ? a.at.getTime() : 0));
}

export function editionName(e) {
  const h = e.at ? pragueParts(e.at).hour : -1;
  const s = (e.slot || '').toLowerCase();
  if (s === 'ranní' || (h === 6 && !s)) return 'Ranní vydání';
  if (s === 'polední' || (h === 12 && !s)) return 'Polední vydání';
  if (s === 'večerní' || (h === 18 && !s)) return 'Večerní vydání';
  return 'Mimořádné vydání';
}

function dateLabel(d) {
  if (!d) return '';
  const p = pragueParts(d);
  return DAYS[p.weekday] + ' ' + p.day + '. ' + p.month + '. ' + p.year + ' · ' + hm(p);
}

function ago(v, now) {
  const d = toDate(v);
  if (!d) return '';
  const p = pragueParts(d);
  return '<span class="ago" data-ts="' + esc(d.toISOString()) + '" data-d="' + p.day + '" data-m="' + p.month + '">' + esc(agoText(d.getTime(), now.getTime(), p.day, p.month)) + '</span>';
}

function card(a, now) {
  const lang = String(a.language || '').toLowerCase();
  let tags = '<span class="lang">' + esc(LANG[lang] || lang.toUpperCase()) + '</span>';
  if (isTrue(a.is_new)) tags += '<span class="new">nové</span>';
  if (lang === 'es' && a.b1_level) tags += '<span class="lvl">' + esc(a.b1_level) + '</span>';
  if (lang === 'es' && isTrue(a.simplified)) tags += '<span class="aiS">zjednodušeno AI</span>';
  const href = safeUrl(a.url);
  const img = safeUrl(a.image_url);
  const when = ago(a.article_published_at, now);
  return '<article class="card">' +
    (img ? '<div class="thumb"><img src="' + esc(img) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></div>' : '') +
    '<div class="cb"><div class="tags">' + tags + '</div>' +
    '<h3>' + (href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + esc(a.title) + '</a>' : esc(a.title)) + '</h3>' +
    (a.summary ? '<p class="sum">' + esc(a.summary) + '</p>' : '') +
    (lang === 'es' && a.summary_cs ? '<details class="tr"><summary>Český překlad</summary><p>' + esc(a.summary_cs) + '</p></details>' : '') +
    '<div class="src">' + esc(a.source_name) + (when ? ' · ' + when : '') + '</div></div></article>';
}

function soon(text) {
  return '<div class="soon">' + sunflower(34) + '<p>' + text + '</p></div>';
}

function comicCard(c, now) {
  const href = safeUrl(c.odkaz) || safeUrl(c.archiv_url);
  const archiv = safeUrl(c.archiv_url);
  const d = toDate(c.vydano);
  const isNew = d && (now - d) / 3600000 < 48;
  const p = d ? pragueParts(d) : null;
  return '<article class="comic"><div class="tags ctags"><span class="lang">' + esc(c.serie) + '</span>' + (isNew ? '<span class="new">nové</span>' : '') + '</div>' +
    '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer"><img src="' + esc(safeUrl(c.obrazek_url)) + '" alt="' + esc(c.nazev) + '"' + (c.popisek ? ' title="' + esc(c.popisek) + '"' : '') + ' loading="lazy" referrerpolicy="no-referrer"></a>' +
    '<h3>' + esc(c.nazev) + '</h3><div class="by">' + esc(c.autor) + (p ? ' · vyšlo ' + p.day + '. ' + p.month + '.' : '') + '</div>' +
    (c.popisek ? '<p class="alt">' + esc(c.popisek) + '</p>' : '') +
    (archiv ? '<a class="older" href="' + esc(archiv) + '" target="_blank" rel="noopener noreferrer">Starší díly →</a>' : '') + '</article>';
}

function authorCard(a, now) {
  const posts = Array.isArray(a.prispevky) ? a.prispevky.filter((p) => p && p.nazev && safeUrl(p.odkaz)) : [];
  const site = safeUrl(a.site_url);
  const head = site ? '<a href="' + esc(site) + '" target="_blank" rel="noopener noreferrer">' + esc(a.name) + '</a>' : esc(a.name);
  const items = posts.map((p) => {
    const d = toDate(p.vydano);
    const isNew = d && (now - d) / 3600000 < 48;
    const pp = d ? pragueParts(d) : null;
    return '<li><a href="' + esc(safeUrl(p.odkaz)) + '" target="_blank" rel="noopener noreferrer">' + esc(p.nazev) + '</a>' +
      (isNew ? ' <span class="nw">nové</span>' : '') +
      (pp ? '<time>' + pp.day + '. ' + pp.month + '. ' + pp.year + '</time>' : '') +
      (p.perex ? '<p class="px">' + esc(p.perex) + '</p>' : '') + '</li>';
  }).join('');
  return '<div class="creator"><h3>' + head + '</h3>' +
    (items ? '<ul>' + items + '</ul>' : '<p class="dq">Nejnovější příspěvky se teď nepodařilo načíst.</p>') +
    (site ? '<a class="more-a" href="' + esc(site) + '" target="_blank" rel="noopener noreferrer">Další příspěvky →</a>' : '') + '</div>';
}

function dmy(iso) {
  const s = String(iso || '').slice(0, 10);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? Number(m[3]) + '. ' + Number(m[2]) + '.' : '';
}

// Vybere aktuální leták Albertu a jeho akce bez duplicit.
export function pickLetak(albertRows, todayIso) {
  const letakyA = {};
  for (const r of albertRows.filter((x) => x && x.letak_id && x.nazev)) {
    const k = String(r.letak_id);
    if (!letakyA[k]) letakyA[k] = { id: k, slug: r.slug || '', od: '', do: '', last: '', items: [] };
    const L = letakyA[k];
    L.items.push(r);
    if (!L.od && r.platnost_od) L.od = String(r.platnost_od).slice(0, 10);
    if (!L.do && r.platnost_do) L.do = String(r.platnost_do).slice(0, 10);
    const z = String(r.zpracovano_at || '');
    if (z > L.last) L.last = z;
  }
  const letakList = Object.values(letakyA);
  let akt = letakList.filter((L) => L.od && L.do && L.od <= todayIso && todayIso <= L.do).sort((a, b) => b.od.localeCompare(a.od))[0];
  if (!akt) akt = letakList.filter((L) => !L.od || L.od <= todayIso).sort((a, b) => b.last.localeCompare(a.last))[0];
  if (!akt) akt = letakList.sort((a, b) => a.od.localeCompare(b.od))[0] || null;
  const deals = [];
  if (akt) {
    const seen = {};
    for (const r of akt.items.slice().sort((a, b) => (Number(a.strana) || 0) - (Number(b.strana) || 0))) {
      const key = norm(r.nazev) + '|' + Number(r.cena);
      if (seen[key]) continue;
      seen[key] = true;
      deals.push(r);
    }
  }
  return { akt, deals };
}

// JavaScript, který běží v prohlížeči: přepočet „před X h“, dnes/včera v archivu a hledání v akcích.
function clientScript() {
  const fns = [shared.esc, shared.norm, shared.kc, shared.pct, shared.sortDeals, shared.dealCard, shared.searchWords, shared.findDeals, shared.searchResultHtml, shared.agoText]
    .map((f) => f.toString()).join('\n');
  return fns + `
(function () {
  var now = Date.now();
  document.querySelectorAll('.ago[data-ts]').forEach(function (el) {
    el.textContent = agoText(Date.parse(el.dataset.ts), now, el.dataset.d, el.dataset.m);
  });
  var fmt = function (d) { return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Prague' }).format(d); };
  var today = fmt(new Date(now)), yesterday = fmt(new Date(now - 864e5));
  document.querySelectorAll('.arch .dl[data-day]').forEach(function (el) {
    if (el.dataset.day === today) el.textContent = 'dnes';
    else if (el.dataset.day === yesterday) el.textContent = 'včera';
    else el.textContent = el.dataset.label;
  });
  var dataEl = document.getElementById('albert-data');
  var form = document.querySelector('form.search');
  var out = document.getElementById('hledani');
  if (!dataEl || !form || !out) return;
  var A = JSON.parse(dataEl.textContent);
  var input = form.querySelector('input[name=hledat]');
  function show(q) {
    q = String(q || '').trim().slice(0, 60);
    var url = new URL(location.href);
    if (q) url.searchParams.set('hledat', q); else url.searchParams.delete('hledat');
    history.replaceState(null, '', url.pathname + url.search + '#slevy');
    out.innerHTML = q ? searchResultHtml(A.deals, q, A.hasLetak, A.slug, A.letakUrl) : '';
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); show(input.value); });
  out.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-clear]');
    if (!a) return;
    e.preventDefault(); input.value = ''; show('');
  });
  var q0 = new URL(location.href).searchParams.get('hledat');
  if (q0) { input.value = q0; show(q0); }
})();`;
}

// Hlavní funkce: vrátí HTML stránky pro vydání `currentId` (nebo nejnovější).
export function renderPage({ editionRows = [], comics = [], authors = [], albertRows = [], now = new Date(), currentId = null }) {
  const list = groupEditions(editionRows);
  const latest = list[0] || null;
  const current = currentId ? list.find((e) => e.id === currentId) || latest : latest;
  const archived = !!(current && latest && current.id !== latest.id);

  let nav = '';
  let body = '';
  let stats = '';
  let headerLine = '';

  if (!current) {
    headerLine = 'Připravujeme';
    body += '<div class="empty">' + sunflower(110) + '<h2>První vydání se připravuje</h2><p>Brzy tu najdete první várku nejhezčích zpráv. Zkuste to v 6:00, 12:00 nebo 18:00.</p></div>';
  } else {
    headerLine = editionName(current) + ' · ' + dateLabel(current.at);
    if (archived) body += '<div class="notice">Prohlížíte <strong>archivní vydání</strong>. <a href="index.html">Přejít na nejnovější vydání</a></div>';
    const langCount = {};
    const secCount = {};
    for (const s of SECTIONS) {
      const items = current.items.filter((r) => r.section === s.id).sort((x, y) => (Number(x.rank) || 999) - (Number(y.rank) || 999));
      secCount[s.id] = items.length;
      for (const r of items) { const l = String(r.language || '').toLowerCase(); langCount[l] = (langCount[l] || 0) + 1; }
      nav += '<a href="#' + s.id + '">' + s.name + '</a>';
      body += '<section id="' + s.id + '" class="sec"><h2><span class="dot"></span>' + s.name + '</h2>' +
        (items.length ? '<div class="grid">' + items.map((a) => card(a, now)).join('') + '</div>' : soon('V tomto vydání tu nic není – dobré zprávy se zrovna chystají.')) + '</section>';
    }
    const total = SECTIONS.reduce((n, s) => n + secCount[s.id], 0);
    stats = '<strong>V tomto vydání:</strong> ' + total + ' článků · ' +
      ['en', 'cs', 'es'].map((l) => LANG[l] + ' ' + (langCount[l] || 0)).join(' · ') + ' &nbsp;|&nbsp; ' +
      SECTIONS.map((s) => s.name + ' ' + secCount[s.id]).join(' · ');
  }

  nav += '<a href="#komiksy">Komiksy</a><a class="alt" href="#slevy">Slevy v Albertu</a><a class="alt" href="#tvurci">Další autoři</a>';

  // --- Komiksy ---
  const comicRows = comics.filter((r) => r && r.klic && safeUrl(r.obrazek_url))
    .sort((a, b) => (Number(a.poradi) || 99) - (Number(b.poradi) || 99));
  body += '<section id="komiksy" class="sec"><h2><span class="dot"></span>Komiksy</h2>' +
    (comicRows.length ? '<div class="comics">' + comicRows.map((c) => comicCard(c, now)).join('') + '</div>' : soon('Komiksy se načtou s nejbližším vydáním v 6:00, 12:00 nebo 18:00.')) + '</section>';
  body += '<div class="divider">' + sunflower(46) + sunflower(60) + sunflower(46) + '</div>';

  // --- Slevy v Albertu ---
  const todayIso = pragueDate(now);
  const { akt, deals } = pickLetak(albertRows, todayIso);
  const letakUrl = akt && akt.slug ? 'https://letaky.albert.cz/' + akt.slug + '/' : 'https://www.albert.cz/aktualni-letaky';
  let slevy = '<section id="slevy" class="sec stale"><h2><span class="dot"></span>Slevy v Albertu</h2>';
  if (akt) {
    const platnost = akt.od && akt.do ? 'platí ' + dmy(akt.od) + ' – ' + dmy(akt.do) : '';
    const budouci = akt.od && akt.od > todayIso;
    slevy += '<p class="lead">Leták Albert supermarket' + (platnost ? ' · ' + esc(platnost) : '') + (budouci ? ' (zatím neplatí)' : '') + '</p>';
  }
  slevy += '<form class="search" action="#slevy">' +
    '<input type="search" name="hledat" maxlength="60" placeholder="Co chceš koupit?" aria-label="Hledat v akcích">' +
    '<button type="submit">Hledat</button></form><div id="hledani"></div>';
  if (akt) {
    for (const k of KATEG) {
      const items = sortDeals(deals.filter((r) => r.kategorie === k.id));
      slevy += '<h3 class="kat">' + k.name + ' <span>' + items.length + '</span></h3>';
      if (!items.length) { slevy += '<p class="dq">Tento týden nic v akci.</p>'; continue; }
      slevy += '<div class="deals">' + items.slice(0, 12).map((r) => dealCard(r, akt.slug, letakUrl)).join('') + '</div>';
      if (items.length > 12) slevy += '<details class="more"><summary>Zobrazit další (' + (items.length - 12) + ')</summary><div class="deals">' + items.slice(12).map((r) => dealCard(r, akt.slug, letakUrl)).join('') + '</div></details>';
    }
  } else {
    slevy += soon('Akce z letáku se připravují – načítají se v úterý a ve středu.');
  }
  slevy += '<a class="btn" href="' + esc(letakUrl) + '" target="_blank" rel="noopener noreferrer">Celý leták Albert</a></section>';
  body += slevy;

  // --- Další autoři ---
  const sorted = authors.filter((r) => r && r.name).sort((a, b) => (Number(a.poradi) || 99) - (Number(b.poradi) || 99));
  const activeAuthors = sorted.filter((a) => isTrue(a.active));
  const quietAuthors = sorted.filter((a) => !isTrue(a.active) && safeUrl(a.site_url));
  let tvurci = '<section id="tvurci" class="sec stale blue"><h2><span class="dot"></span>Další autoři</h2>';
  tvurci += activeAuthors.length ? '<div class="creators">' + activeAuthors.map((a) => authorCard(a, now)).join('') + '</div>' : soon('Příspěvky autorů se načtou s nejbližším vydáním.');
  if (quietAuthors.length) {
    tvurci += '<div class="quiet"><strong>Už nepřidávají nic nového, ale stále stojí za návštěvu:</strong> ' +
      quietAuthors.map((a) => '<a href="' + esc(safeUrl(a.site_url)) + '" target="_blank" rel="noopener noreferrer">' + esc(a.name) + '</a>').join('') + '</div>';
  }
  body += tvurci + '</section>';

  // --- Archiv po dnech ---
  let arch = '';
  if (list.length) {
    const byDay = {};
    const dayOrder = [];
    for (const e of list) {
      const key = e.at ? pragueDate(e.at) : '?';
      if (!byDay[key]) { byDay[key] = []; dayOrder.push(key); }
      byDay[key].push(e);
    }
    const today = pragueDate(now);
    const yesterday = pragueDate(new Date(now.getTime() - 864e5));
    arch = '<div class="arch"><strong>Vydání za poslední týden:</strong>' + dayOrder.map((k) => {
      const d = byDay[k][0].at;
      const p = d ? pragueParts(d) : null;
      const full = p ? DAYS[p.weekday] + ' ' + p.day + '. ' + p.month + '.' : k;
      const label = k === today ? 'dnes' : k === yesterday ? 'včera' : full;
      return '<div class="day"><span class="dl" data-day="' + esc(k) + '" data-label="' + esc(full) + '">' + esc(label) + '</span>' + byDay[k].map((e) =>
        '<a class="' + (current && e.id === current.id ? 'cur' : '') + '" href="' + (latest && e.id === latest.id ? 'index.html' : esc(editionFile(e.id))) + '">' +
        esc((e.at ? hm(pragueParts(e.at)) : '') + ' ' + editionName(e).replace(' vydání', '').toLowerCase()) + '</a>').join('') + '</div>';
    }).join('') + '</div>';
  }
  body += '<div class="stats">' + (stats || 'Zatím žádné vydání.') + arch + '</div>';

  const albertData = JSON.stringify({ deals, hasLetak: !!akt, slug: akt ? akt.slug : '', letakUrl }).replace(/</g, '\\u003c');

  return '<!DOCTYPE html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>ŇuňuNews</title><link rel="icon" type="image/svg+xml" href="' + favicon + '">' +
    '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
    '<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Quicksand:wght@600;700&display=swap" rel="stylesheet">' +
    '<style>' + CSS + '</style></head><body>' +
    '<header class="top"><div class="brand">' + sunflower(78) + '<div><h1>ŇuňuNews</h1><p class="tag">nejvíc megacute zprávy z celého internetu</p></div></div>' +
    '<div class="edition">' + esc(headerLine) + (archived ? ' · archivní vydání' : '') + '</div></header>' +
    '<nav class="nav">' + nav + '</nav><main>' + body + '</main>' +
    '<footer>' + sunflower(40) + '<div>Zprávy pro dva dobré lidi. Nás dva</div></footer>' +
    '<script type="application/json" id="albert-data">' + albertData + '</script>' +
    '<script>' + clientScript() + '</script></body></html>';
}

export { pct, kc };

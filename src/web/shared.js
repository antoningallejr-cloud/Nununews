// Funkce, které se používají při sestavení stránky i v prohlížeči (hledání v akcích Albertu).
// Musí zůstat samostatné (bez importů), protože se jejich zdrojový kód vkládá do stránky.

export function esc(s) {
  return String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function safeUrl(u) {
  const s = String(u || '').trim();
  return /^https?:\/\//i.test(s) ? s : '';
}

export function norm(s) {
  const combining = new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']', 'g');
  return String(s || '').toLowerCase().normalize('NFD').replace(combining, '');
}

export function kc(n) {
  const v = Number(n);
  if (!isFinite(v) || v <= 0) return '';
  return (Math.round(v * 100) / 100).toFixed(2).replace('.', ',') + ' Kč';
}

export function pct(s) {
  const m = String(s || '').match(/[0-9]+/);
  return m ? Number(m[0]) : 0;
}

export function sortDeals(list) {
  return list.slice().sort((a, b) => pct(b.sleva) - pct(a.sleva) || String(a.nazev).localeCompare(String(b.nazev), 'cs'));
}

export function dealCard(r, slug, letakUrl) {
  const page = Number(r.strana) || 0;
  const href = slug && page ? 'https://letaky.albert.cz/' + slug + '/page/' + page : letakUrl;
  const disc = pct(r.sleva);
  return '<div class="deal">' +
    (disc ? '<span class="disc">-' + disc + ' %</span>' : '') +
    '<div class="dn">' + esc(r.nazev) + '</div>' +
    (r.mnozstvi ? '<div class="dq">' + esc(r.mnozstvi) + '</div>' : '') +
    '<div><span class="price">' + esc(kc(r.cena)) + '</span>' + (kc(r.puvodni_cena) ? '<span class="old">' + esc(kc(r.puvodni_cena)) + '</span>' : '') + '</div>' +
    (kc(r.cena_aplikace) ? '<div class="app">s aplikací ' + esc(kc(r.cena_aplikace)) + '</div>' : '') +
    (r.poznamka ? '<div class="dq">' + esc(r.poznamka) + '</div>' : '') +
    '<a class="pg" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">leták, str. ' + (page || '?') + '</a></div>';
}

// Hledaná slova: bez diakritiky, delší slova zkrácená o koncovku (mouka → mouk, mléka → mlek).
export function searchWords(hledat) {
  return norm(hledat).split(' ').map((w) => w.trim()).filter(Boolean)
    .map((w) => (w.length >= 7 ? w.slice(0, -2) : w.length >= 5 ? w.slice(0, -1) : w));
}

export function findDeals(deals, hledat) {
  const words = searchWords(hledat);
  if (!words.length) return [];
  return deals.filter((r) => {
    const hay = norm(r.nazev + ' ' + (r.klicova_slova || ''));
    return words.every((w) => hay.includes(w));
  });
}

// Výsledek hledání jako HTML (stejné texty jako dřív na serveru v n8n).
export function searchResultHtml(deals, hledat, hasLetak, slug, letakUrl) {
  const clear = '<a href="#slevy" data-clear="1">';
  if (!hasLetak) {
    return '<div class="notice">Akce z letáku zatím nemám načtené, takže hledání teď nejde. ' + clear + 'Zrušit hledání</a></div>';
  }
  const found = findDeals(deals, hledat);
  if (found.length) {
    return '<div class="result"><strong>„' + esc(hledat) + '“ v akci:</strong> ' + found.length +
      (found.length === 1 ? ' položka' : found.length < 5 ? ' položky' : ' položek') + ' · ' + clear + 'zrušit hledání</a></div>' +
      '<div class="deals">' + sortDeals(found).slice(0, 40).map((r) => dealCard(r, slug, letakUrl)).join('') + '</div>';
  }
  return '<div class="result none">„' + esc(hledat) + '“ teď v Albertu v akci není. ' + clear + 'Zrušit hledání</a></div>';
}

// Relativní čas („před 3 h“) – v prohlížeči se přepočítá při otevření stránky.
export function agoText(ms, nowMs, day, month) {
  const mins = Math.round((nowMs - ms) / 60000);
  if (mins < 60) return 'před ' + Math.max(mins, 1) + ' min';
  const h = Math.round(mins / 60);
  if (h < 48) return 'před ' + h + ' h';
  return day + '. ' + month + '.';
}

// Pomocné funkce pro čtení RSS/Atom jako text (převzato z n8n uzlů pro komiksy a autory).

export function dec(s) {
  return String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;|&#039;/g, "'")
    .replace(/&#(\d+);/g, (m, n) => String.fromCharCode(Number(n))).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
}

export function tag(b, t) {
  const m = b.match(new RegExp('<' + t + '(?:[ \\t\\r\\n][^>]*)?>([^]*?)</' + t + '>'));
  return m ? m[1].trim() : '';
}

export function attr(h, t, a) {
  const m = h.match(new RegExp('<' + t + '[^>]*[ \\t\\r\\n]' + a + '="([^"]*)"'));
  return m ? dec(m[1]) : '';
}

export function iso(v) {
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export const isHttp = (s) => /^https?:/i.test(s || '');

// Práce s pražským časem bez dalších knihoven.
export const ZONE = 'Europe/Prague';

// Rozloží okamžik na části v pražském čase (rok, měsíc, den, hodina, minuta, den v týdnu 0=neděle).
export function pragueParts(date) {
  const f = new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONE, year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric', weekday: 'short', hourCycle: 'h23',
  });
  const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]));
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  return {
    year: Number(p.year), month: Number(p.month), day: Number(p.day),
    hour: Number(p.hour), minute: Number(p.minute), second: Number(p.second), weekday,
  };
}

// Posun pražského času proti UTC v minutách (60 v zimě, 120 v létě).
export function pragueOffsetMinutes(date) {
  const p = pragueParts(date);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60000);
}

const pad = (n, w = 2) => String(n).padStart(w, '0');

// ISO čas v pražské zóně, např. 2026-12-04T06:00:12.345+01:00 (stejný tvar jako v n8n).
export function pragueIso(date) {
  const p = pragueParts(date);
  const off = pragueOffsetMinutes(date);
  const sign = off >= 0 ? '+' : '-';
  const a = Math.abs(off);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}.${pad(date.getMilliseconds(), 3)}${sign}${pad(Math.floor(a / 60))}:${pad(a % 60)}`;
}

// Datum YYYY-MM-DD v pražském čase.
export function pragueDate(date) {
  const p = pragueParts(date);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

// ISO týden (rok podle týdne a číslo týdne) pro pražské datum.
export function isoWeek(date) {
  const p = pragueParts(date);
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return { weekYear: d.getUTCFullYear(), week };
}

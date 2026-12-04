// Slunečnice (SVG) – beze změny z n8n.
export function sunflower(h) {
  let p = '';
  for (let i = 0; i < 16; i++) {
    p += '<ellipse cx="100" cy="48" rx="12" ry="32" fill="#F9C23C" transform="rotate(' + (i * 22.5 + 11.25) + ' 100 100)"/>';
  }
  for (let i = 0; i < 16; i++) {
    p += '<ellipse cx="100" cy="52" rx="11" ry="29" fill="#FFD84D" stroke="#F2B825" stroke-width="1.2" transform="rotate(' + (i * 22.5) + ' 100 100)"/>';
  }
  let seeds = '';
  for (let k = 1; k < 70; k++) {
    const r = 2.5 * Math.sqrt(k);
    const a = k * 137.5 * Math.PI / 180;
    seeds += '<circle cx="' + (100 + r * Math.cos(a)).toFixed(1) + '" cy="' + (100 + r * Math.sin(a)).toFixed(1) + '" r="1.5" fill="#5C3A1B"/>';
  }
  return '<svg class="sf" viewBox="0 0 200 300" height="' + h + '" aria-hidden="true">' +
    '<path d="M100 130 C 96 190, 104 240, 100 295" stroke="#7CB46B" stroke-width="9" fill="none" stroke-linecap="round"/>' +
    '<path d="M100 210 C 70 180, 40 190, 28 205 C 50 225, 80 228, 100 210 Z" fill="#9CCB86"/>' +
    '<path d="M101 245 C 130 215, 160 222, 172 236 C 150 258, 120 262, 101 245 Z" fill="#8CC07A"/>' +
    p + '<circle cx="100" cy="100" r="30" fill="#8B5A2B"/>' + seeds +
    '</svg>';
}

const favSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
  '<rect width="64" height="64" rx="16" fill="#2F5DA8"/>' +
  '<path d="M18 56V31" stroke="#FFD34D" stroke-width="10" stroke-linecap="round" fill="none"/>' +
  '<path d="M18 36c0-7 5-11 12-11s12 4 12 11v20" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
  '<path d="M21 7l9 8 9-8" stroke="#FFD34D" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
  '<circle cx="50" cy="14" r="5" fill="#FFD34D"/></svg>';
export const favicon = 'data:image/svg+xml,' + encodeURIComponent(favSvg);

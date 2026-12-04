// Načtení aktivních zdrojů z data/sources.csv.
import { readFile } from 'node:fs/promises';
import { parseCsv } from './csv.js';
import { SOURCES_FILE } from './config.js';

export function activeSources(rows) {
  return rows
    .filter((r) => String(r.active).toLowerCase() === 'true' && r.feed_url)
    .map((r) => ({
      name: r.name,
      feed_url: r.feed_url,
      language: r.language,
      section: r.section,
    }));
}

export async function loadSources(file = SOURCES_FILE) {
  return activeSources(parseCsv(await readFile(file, 'utf8')));
}

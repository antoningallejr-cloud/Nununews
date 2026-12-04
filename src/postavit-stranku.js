// Sestaví statickou stránku do složky dist/: index.html (nejnovější vydání)
// a vydani-*.html (archivní vydání za poslední týden).
// Spuštění: npm run stranka
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { parseCsv } from './csv.js';
import { readJson } from './jsonfile.js';
import { renderPage, groupEditions, editionFile } from './web/render.js';

export async function loadPageData(dir = 'data') {
  const creators = parseCsv(await readFile(`${dir}/creators.csv`, 'utf8'));
  const posts = await readJson(`${dir}/autori.json`, []);
  const byKey = new Map(posts.map((p) => [String(p.poradi), p]));
  return {
    editionRows: await readJson(`${dir}/editions.json`, []),
    comics: await readJson(`${dir}/komiksy.json`, []),
    authors: creators.map((c) => ({
      poradi: Number(c.poradi), name: c.name, site_url: c.site_url, active: c.active,
      prispevky: byKey.get(String(c.poradi))?.prispevky ?? [],
    })),
    albertRows: await readJson(`${dir}/albert-akce.json`, []),
  };
}

export async function buildSite({ dataDir = 'data', outDir = 'dist', now = new Date() } = {}) {
  const data = await loadPageData(dataDir);
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  const editions = groupEditions(data.editionRows);
  await writeFile(`${outDir}/index.html`, renderPage({ ...data, now }), 'utf8');
  for (const e of editions.slice(1)) {
    await writeFile(`${outDir}/${editionFile(e.id)}`, renderPage({ ...data, now, currentId: e.id }), 'utf8');
  }
  return editions.length;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  buildSite()
    .then((n) => console.log(`Stránka sestavena do dist/ (vydání: ${n}).`))
    .catch((err) => { console.error(err); process.exit(1); });
}

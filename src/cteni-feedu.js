// Hlavní program: stáhne feedy, nechá články posoudit Claudem a uloží výsledek.
// Spuštění: npm run cteni-feedu   (potřebuje proměnnou ANTHROPIC_API_KEY)
import { MAX_ARTICLES_PER_RUN } from './config.js';
import { loadSources } from './sources.js';
import { fetchAllFeeds } from './feeds.js';
import { selectNewArticles } from './items.js';
import { makeBatches } from './batches.js';
import { judgeBatch } from './ai.js';
import { applyResults, tooManyFailures } from './judge.js';
import { loadArticles, saveArticles, pruneOld } from './store.js';

async function main() {
  const now = new Date();
  const sources = await loadSources();
  console.log(`Aktivních zdrojů: ${sources.length}`);

  const { articles, errors } = await fetchAllFeeds(sources, now);
  for (const e of errors) console.warn(`Feed přeskočen – ${e}`);
  console.log(`Staženo položek: ${articles.length} (chybných feedů: ${errors.length})`);

  let stored = await loadArticles();
  const known = new Set(stored.map((a) => a.url));
  const fresh = selectNewArticles(articles, known, MAX_ARTICLES_PER_RUN);
  const batches = makeBatches(fresh);
  console.log(`Nových článků k posouzení: ${fresh.length} v ${batches.length} dávkách`);

  let failed = 0;
  let accepted = 0;
  let rejected = 0;
  let skipped = 0;
  for (const [i, batch] of batches.entries()) {
    try {
      const results = await judgeBatch(batch);
      const out = applyResults(batch, results, new Date());
      stored.push(...out.records);
      accepted += out.records.filter((r) => r.status === 'accepted').length;
      rejected += out.records.filter((r) => r.status === 'rejected').length;
      skipped += out.skipped.length;
    } catch (err) {
      failed += 1;
      console.error(`Dávka ${i + 1}/${batches.length} (${batch.language}) selhala: ${err.message}`);
    }
  }

  stored = pruneOld(stored, now);
  await saveArticles(stored);
  console.log(`Přijato ${accepted}, odmítnuto ${rejected}, špatný jazyk (příště znovu) ${skipped}. Uloženo celkem ${stored.length}.`);

  if (tooManyFailures(failed, batches.length)) {
    console.error(`selhalo ${failed} z ${batches.length} AI dávek (kredity, klíč nebo výpadek)`);
    process.exit(1);
  }
}

// Skončit hned, i kdyby nějaké síťové spojení zůstalo viset (každá minuta běhu se počítá).
main().then(() => process.exit(0), (err) => {
  console.error(err);
  process.exit(1);
});

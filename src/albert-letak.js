// Hlavní program: přečte nový leták Albert pomocí Clauda a uloží akce.
// Spuštění: npm run albert-letak   (potřebuje proměnnou ANTHROPIC_API_KEY)
import Anthropic from '@anthropic-ai/sdk';
import { readJson, writeJson } from './jsonfile.js';
import { isoWeek, pragueDate } from './time.js';
import { MODEL, MAX_TOKENS } from './config.js';
import {
  findLetaky, pagesTodo, weekFinished, makeChunks, buildPrompt, parseAnswer, pruneOlderThan,
} from './albert/letak.js';

const AKCE_FILE = 'data/albert-akce.json';
const STRANY_FILE = 'data/albert-strany.json';
const STAV_FILE = 'data/albert-stav.json';   // { "hotovyTyden": "2026-49" } místo static data v n8n
const UA = { 'User-Agent': 'Mozilla/5.0 (osobni zpravodaj NununNews)' };

async function getText(url) {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
}

async function readPages(client, chunk, today) {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    messages: [{
      role: 'user',
      content: [
        ...chunk.urls.map((url) => ({ type: 'image', source: { type: 'url', url } })),
        { type: 'text', text: buildPrompt(chunk.strany, today) },
      ],
    }],
  });
  if (response.stop_reason === 'refusal') throw new Error('model odmítl dávku (refusal)');
  return response.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
}

async function main() {
  const now = new Date();
  const { weekYear, week } = isoWeek(now);
  const klic = `${weekYear}-${week}`;
  const stav = await readJson(STAV_FILE, {});
  if (stav.hotovyTyden === klic) {
    console.log(`Leták pro týden ${klic} už je celý přečtený, končím.`);
    return;
  }

  let akce = pruneOlderThan(await readJson(AKCE_FILE, []), now);
  let strany = pruneOlderThan(await readJson(STRANY_FILE, []), now);

  const letaky = findLetaky(await getText('https://www.albert.cz/aktualni-letaky'));
  console.log('Nalezené letáky:', letaky.map((l) => l.slug).join(', '));
  const spreads = await Promise.all(letaky.map((l) => getText(`https://letaky.albert.cz/${l.slug}/spreads.json`)));
  const done = new Set(strany.map((r) => String(r.letak_id) + '#' + Number(r.strana)));
  const todo = pagesTodo(letaky, spreads, done);
  if (weekFinished(letaky, todo, week)) {
    stav.hotovyTyden = klic;
    console.log(`Leták pro týden ${klic} je celý přečtený.`);
  }

  const chunks = makeChunks(todo);
  console.log(`Nezpracovaných stran: ${todo.length}, v tomto běhu ${chunks.length} dotazů na AI.`);
  const client = chunks.length ? new Anthropic() : null;
  const today = pragueDate(now);
  const nowIso = now.toISOString();
  let failed = 0;
  for (const chunk of chunks) {
    try {
      const out = parseAnswer(chunk, await readPages(client, chunk, today), nowIso);
      if (!out) throw new Error('odpověď nejde přečíst jako JSON');
      akce = akce.concat(out.akce);
      strany = strany.concat(out.strany);
      console.log(`Strany ${chunk.strany.join(', ')}: ${out.akce.length} akcí.`);
    } catch (err) {
      failed++;
      console.error(`Strany ${chunk.strany.join(', ')} letáku ${chunk.slug} selhaly: ${err.message}`);
    }
  }

  await writeJson(AKCE_FILE, akce);
  await writeJson(STRANY_FILE, strany);
  await writeJson(STAV_FILE, stav);

  if (chunks.length && failed === chunks.length) {
    console.error(`AI nepřečetla žádnou ze ${chunks.length} dávek stran letáku Albert. Zkusí se to znovu při dalším běhu.`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

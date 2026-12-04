# ŇuňuNews

Osobní zpravodaj pro dva lidi. Každý den posbírá články z vybraných zdrojů (RSS),
nechá je posoudit umělou inteligencí (Claude) a vybrané zobrazí na jednoduché
webové stránce.

## Proč nový repozitář

Dosud ŇuňuNews běží v n8n. Teď se přesouvá na samostatný projekt, který nepotřebuje
vlastní server:

| Co | Čím |
| --- | --- |
| Plánované spouštění (např. každé ráno) | GitHub Actions |
| Webová stránka se zprávami | Cloudflare Pages (statická stránka) |
| Seznam zdrojů a nastavení | soubory ve složce `data/` v tomto repozitáři |
| Posuzování článků | Claude API |

## Obsah složky `data/`

Export z n8n (prosinec 2026):

- `sources.csv` – zdroje zpráv (78 feedů v sekcích novinky, věda, AI, cestování, vaření)
- `creators.csv` – oblíbení autoři a jejich blogy / newslettery
- `comics.csv` – komiksy (XKCD, SMBC, …)
- `articles.json` – posouzené články (přijaté i odmítnuté), plní ho čtení feedů
- `editions.json` – vydání za poslední týden (každý řádek = jeden článek ve vydání)
- `komiksy.json` – nejnovější díl každého komiksu
- `albert-akce.json` – akce z letáku Albert, `albert-strany.json` – už přečtené strany,
  `albert-stav.json` – týden, pro který je leták celý přečtený
- `autori.json` – 3 nejnovější příspěvky každého aktivního autora

Proč JSON a ne databáze SQLite: soubor je čitelný, na GitHubu je vidět, co přesně
se při každém běhu změnilo, a jde snadno uložit z GitHub Actions. Článků je málo
(úklid po 14 dnech), takže výkon databáze není potřeba.

## Čtení feedů (`src/`)

Přepis n8n workflow „ŇuňuNews – čtení feedů“:

1. načte aktivní zdroje z `data/sources.csv`,
2. stáhne feedy (max 15 položek z feedu, ne starší 48 h),
3. vyřadí duplicity a články, které už jsou v `data/articles.json`,
4. pošle je po dávkách (podle jazyka) Claudovi k posouzení,
5. přijaté uloží se shrnutím, odmítnuté jen jako adresu, ať se neposuzují znovu,
6. smaže záznamy starší než 14 dní.

Spuštění na počítači (potřebuje Node.js 20+ a klíč k Claude API):

```bash
npm install
npm test                                  # kontrolní testy
ANTHROPIC_API_KEY=... npm run cteni-feedu
```

Na GitHubu běží přes workflow `.github/workflows/cteni-feedu.yml` (záložka Actions →
„Čtení feedů“ → Run workflow). Automatické spouštění každé 3 hodiny je zatím vypnuté.

## Sestavení vydání (`src/vydani/`)

Přepis n8n workflow „ŇuňuNews – sestavení vydání“ (v n8n běží v 6, 12 a 18 h):

1. smaže vydání starší 7 dní a články starší 14 dní,
2. z přijatých článků za posledních 36 h vybere nejlepší do sekcí
   (novinky 25, věda 25, AI 20, cestování 15, vaření 15; skóre aspoň 50;
   nejvýš 4 články z jednoho zdroje; nejvýš 24 českých a 6 španělských),
3. najde nejnovější díl XKCD, SMBC a Avian Intelligence (`data/comics.csv`),
4. stáhne 3 nejnovější příspěvky aktivních autorů (`data/creators.csv`).

Když některý komiks nebo autor zrovna nejde stáhnout, zůstane poslední uložený stav.

```bash
npm run sestaveni-vydani
```

Na GitHubu: Actions → „Sestavení vydání“ → Run workflow.

## Albert leták (`src/albert/`)

Přepis n8n workflow „ŇuňuNews – Albert leták“ (v n8n běží v úterý a ve středu každou hodinu):

1. když je leták pro tento týden už celý přečtený (`data/albert-stav.json`), skončí,
2. smaže akce a strany starší 21 dní,
3. najde na albert.cz supermarketový leták a vybere nejvýš 10 nepřečtených stran,
4. pošle obrázky stran po dvou Claudovi, který vypíše zboží, ceny a kategorie,
5. uloží akce; stránky, které se nepovedly, zkusí při dalším běhu.

```bash
ANTHROPIC_API_KEY=... npm run albert-letak
```

## Webová stránka (`src/web/`)

Přepis n8n workflow „ŇuňuNews – webová stránka“. Vzhled a texty jsou beze změny,
liší se jen způsob doručení: místo serveru vznikne statická stránka ve složce `dist/`.

- `dist/index.html` – nejnovější vydání,
- `dist/vydani-RRRR-MM-DD-HHMM.html` – archivní vydání za poslední týden,
- hledání v akcích Albertu běží přímo v prohlížeči (adresa `?hledat=…` funguje dál),
- „před 3 h“ a „dnes / včera“ se přepočítá při otevření stránky.

```bash
npm run stranka     # pak otevřete dist/index.html v prohlížeči
```

### Nasazení na Cloudflare Pages

Workflow „Webová stránka“ se spustí sám po každém čtení feedů, sestavení vydání
a čtení letáku. Sestaví stránku a nahraje ji na https://nununews.pages.dev.
Potřebuje GitHub secrety `CLOUDFLARE_API_TOKEN` (token s oprávněním
*Account → Cloudflare Pages → Edit*) a `CLOUDFLARE_ACCOUNT_ID`. Bez nich stránku
jen sestaví a přiloží ke stažení.

### Klíč k Claude API

Workflow čte klíč z GitHub secretu `ANTHROPIC_API_KEY`
(Settings → Secrets and variables → Actions → New repository secret).

## Plán migrace

1. ✅ Založit repozitář a uložit export dat z n8n.
2. ✅ Napsat skript, který stáhne články ze zdrojů v `data/`.
3. ✅ Přidat posouzení článků přes Claude API.
4. ✅ Sestavit vydání, komiksy a příspěvky autorů.
5. ✅ Vygenerovat statickou stránku.
6. ✅ Nasadit stránku na Cloudflare Pages.
7. Nastavit GitHub Actions, aby vše běželo automaticky podle plánu.
8. Chvíli provozovat souběžně s n8n, porovnat výsledky a pak n8n workflow vypnout.

Workflow v n8n zůstává beze změny, dokud nová verze nebude ověřená.

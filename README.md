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

### Klíč k Claude API

Workflow čte klíč z GitHub secretu `ANTHROPIC_API_KEY`
(Settings → Secrets and variables → Actions → New repository secret).

## Plán migrace

1. ✅ Založit repozitář a uložit export dat z n8n.
2. ✅ Napsat skript, který stáhne články ze zdrojů v `data/`.
3. ✅ Přidat posouzení článků přes Claude API.
4. Vygenerovat statickou stránku a nasadit ji na Cloudflare Pages.
5. Nastavit GitHub Actions, aby vše běželo automaticky podle plánu.
6. Chvíli provozovat souběžně s n8n, porovnat výsledky a pak n8n workflow vypnout.

Workflow v n8n zůstává beze změny, dokud nová verze nebude ověřená.

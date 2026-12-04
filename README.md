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

## Plán migrace

1. ✅ Založit repozitář a uložit export dat z n8n.
2. Napsat skript, který stáhne články ze zdrojů v `data/`.
3. Přidat posouzení článků přes Claude API.
4. Vygenerovat statickou stránku a nasadit ji na Cloudflare Pages.
5. Nastavit GitHub Actions, aby vše běželo automaticky podle plánu.
6. Chvíli provozovat souběžně s n8n, porovnat výsledky a pak n8n workflow vypnout.

Workflow v n8n zůstává beze změny, dokud nová verze nebude ověřená.

// Nastavení čtení feedů. Hodnoty odpovídají původnímu workflow v n8n.

export const SOURCES_FILE = 'data/sources.csv';
export const ARTICLES_FILE = 'data/articles.json';

export const MAX_AGE_HOURS = 48;        // starší položky z feedu zahodit
export const MAX_ITEMS_PER_FEED = 15;   // z každého feedu max 15 nejnovějších
export const SNIPPET_MAX_CHARS = 400;
export const MAX_ARTICLES_PER_RUN = 200;  // čte se 4× denně, takže víc článků na jeden běh
export const KEEP_DAYS = 14;            // úklid: články starší než 14 dní smazat
export const MIN_SCORE = 40;            // pod tímto skóre se článek odmítne

export const LANGUAGES = ['cs', 'es', 'en'];
export const DEFAULT_LANGUAGE = 'en';
export const BATCH_SIZE = { cs: 20, en: 20, es: 7 };

export const MODEL = 'claude-haiku-5-5';
export const MAX_TOKENS = 16000;

// Hrubý odhad jazyka shrnutí podle běžných slov a typických znaků.
// Slouží jen k odhalení zjevné chyby (např. shrnutí česky u anglického článku).

const STOPWORDS = {
  cs: ['a', 'je', 'se', 'na', 'v', 've', 'že', 'to', 'pro', 's', 'z', 'do', 'jako', 'jsou', 'byl', 'byla', 'které', 'který', 'což', 'také', 'po', 'od', 'k', 'o', 'jeho', 'své', 'nový', 'nová', 'mezi', 'podle'],
  en: ['the', 'and', 'of', 'to', 'in', 'is', 'a', 'for', 'that', 'with', 'on', 'are', 'by', 'its', 'from', 'this', 'has', 'was', 'an', 'at', 'it', 'new', 'their', 'can', 'be', 'will', 'have'],
  es: ['el', 'la', 'de', 'que', 'y', 'en', 'los', 'las', 'del', 'un', 'una', 'por', 'con', 'para', 'es', 'se', 'su', 'al', 'lo', 'como', 'más', 'sus', 'este', 'esta', 'son', 'ha'],
};

export function languageScores(text) {
  const lower = String(text ?? '').toLowerCase();
  const words = lower.match(/\p{L}+/gu) ?? [];
  const scores = { cs: 0, en: 0, es: 0 };
  for (const w of words) {
    for (const lang of Object.keys(STOPWORDS)) if (STOPWORDS[lang].includes(w)) scores[lang] += 1;
  }
  scores.cs += 2 * (lower.match(/[ěščřžůďťň]/g) ?? []).length;
  scores.es += 3 * (lower.match(/[ñ¿¡]/g) ?? []).length;
  return scores;
}

export function detectLanguage(text) {
  const scores = languageScores(text);
  const [best, bestScore] = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  return bestScore >= 2 ? best : null; // null = nelze určit
}

// true, pokud je shrnutí zjevně v jiném jazyce, než je jazyk článku.
export function isWrongLanguage(summary, expected) {
  const scores = languageScores(summary);
  const detected = detectLanguage(summary);
  if (!detected || detected === expected) return false;
  return scores[detected] >= 2 * Math.max(1, scores[expected]);
}

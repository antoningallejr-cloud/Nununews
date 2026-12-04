// Volání Claude API pro jednu dávku a čtení odpovědi.
import Anthropic from '@anthropic-ai/sdk';
import { MODEL, MAX_TOKENS } from './config.js';
import { SYSTEM_PROMPT } from './prompt.js';
import { buildUserMessage } from './batches.js';

// Vezme text mezi prvním '[' a posledním ']' a přečte ho jako JSON pole.
// Při neúspěchu vrátí null (dávka se pak neukládá a zkusí se příště).
export function parseAiResponse(text) {
  const s = String(text ?? '');
  const start = s.indexOf('[');
  const end = s.lastIndexOf(']');
  if (start === -1 || end <= start) return null;
  try {
    const data = JSON.parse(s.slice(start, end + 1));
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

let client;
function getClient() {
  client ??= new Anthropic(); // klíč čte z proměnné ANTHROPIC_API_KEY
  return client;
}

export async function judgeBatch(batch) {
  const response = await getClient().messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: buildUserMessage(batch) }],
  });
  if (response.stop_reason === 'refusal') throw new Error('model odmítl dávku (refusal)');
  const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  const results = parseAiResponse(text);
  if (!results) throw new Error(`nepodařilo se přečíst JSON odpověď (stop_reason: ${response.stop_reason})`);
  return results;
}

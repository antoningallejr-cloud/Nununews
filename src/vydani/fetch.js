// Stažení textu z adresy se 3 pokusy (jako v n8n: 3 pokusy, 5 s mezi nimi, timeout 20 s).
export async function fetchText(url, { tries = 3, wait = 5000, timeout = 20000 } = {}) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'NunuNews/1.0 (private reader)' },
        signal: AbortSignal.timeout(timeout),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      lastErr = err;
      if (i < tries - 1) await new Promise((r) => setTimeout(r, wait));
    }
  }
  throw lastErr;
}

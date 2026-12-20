// Peticiones a Wikimedia con User-Agent descriptivo, pausa entre llamadas y reintentos.
export const USER_AGENT = 'geografia-historia-script/1.0 (proyecto personal sin ánimo de lucro)';

let last = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function getJson(url, { minGapMs = 300, retries = 3, headers = {} } = {}) {
  for (let attempt = 0; ; attempt++) {
    const wait = last + minGapMs - Date.now();
    if (wait > 0) await sleep(wait);
    last = Date.now();
    let res;
    try {
      res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', ...headers },
        signal: AbortSignal.timeout(60_000),
      });
    } catch (e) {
      if (attempt < retries) { await sleep(5000); continue; }
      throw e;
    }
    if (res.ok) return res.json();
    // 429/5xx: esperar y reintentar; el resto es un error real.
    if ((res.status === 429 || res.status >= 500) && attempt < retries) {
      const retryAfter = Math.min(Number(res.headers.get('retry-after')) || 5 * (attempt + 1), 60);
      await sleep(retryAfter * 1000);
      continue;
    }
    throw new Error(`HTTP ${res.status} en ${url.slice(0, 120)}`);
  }
}

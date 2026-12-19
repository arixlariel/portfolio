import { createHmac } from 'node:crypto';

const windowMs = 15 * 60 * 1000;
const maxRequests = 3;
const hits = new Map<string, number[]>();
let nextCleanup = 0;

function localLimit(ip: string, now: number): boolean {
  if (now >= nextCleanup) {
    for (const [key, timestamps] of hits) {
      if (now - timestamps[timestamps.length - 1] >= windowMs) hits.delete(key);
    }
    nextCleanup = now + 60_000;
  }
  if (hits.size >= 4096 && !hits.has(ip)) return true;
  const recent = (hits.get(ip) ?? []).filter(time => now - time < windowMs);
  if (recent.length >= maxRequests) return true;
  hits.set(ip, [...recent, now]);
  return false;
}

export async function isRateLimited(ip: string, now: number): Promise<boolean> {
  if (localLimit(ip, now)) return true;
  const [url, token] = [
    [process.env.CONTACT_REDIS_REST_URL, process.env.CONTACT_REDIS_REST_TOKEN],
    [process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN],
    [process.env.KV_REST_API_URL, process.env.KV_REST_API_TOKEN],
  ].find(([endpoint, credential]) => endpoint || credential) ?? [];
  if (!url?.startsWith('https://') || !token) return false;

  const id = createHmac('sha256', token).update(ip).digest('hex');
  const key = 'portfolio:contact:' + id;
  try {
    const response = await fetch(new URL('/multi-exec', url), {
      method: 'POST',
      redirect: 'error',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify([['INCR', key], ['PEXPIRE', key, windowMs, 'NX']]),
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) return false;
    const [count] = await response.json() as { result?: number }[];
    return typeof count?.result === 'number' && count.result > maxRequests;
  } catch {
    return false;
  }
}

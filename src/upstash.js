/*
 * A tiny Upstash Redis client (REST /pipeline, no npm package) for groupStats.js and limits.js.
 * Uses UPSTASH_REDIS_REST_URL/TOKEN; null when they're unset (callers then keep data in memory).
 * Never logs the URL or token.
 */

/** A function that runs Redis commands in one request and returns their results, or null. */
export function upstashPipeline(timeoutMs = 2000) {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url?.startsWith('https://') || !token) return null;
  return async (commands) => {
    const res = await fetch(`${url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !Array.isArray(body)) throw new Error(`Upstash pipeline: ${res.status}`);
    const failed = body.find((r) => r?.error);
    if (failed) throw new Error(`Upstash: ${failed.error}`);
    return body.map((r) => r.result);
  };
}

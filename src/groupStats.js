/*
 * /top: who shared the most links in a group this week. No Telegram imports.
 *
 * Store: Upstash Redis (the same UPSTASH_REDIS_REST_URL/TOKEN as the file_id cache) when set,
 * else memory (lost when the instance sleeps). Per group and week (Monday 00:00 UTC):
 *   top:v1:<chat id>:<YYYY-MM-DD>  sorted set, user id → links delivered
 *   topn:v1:<chat id>              hash, user id → display name (refreshed on every count)
 * Both expire 15 days after the last write. Errors are logged and ignored: counting must never
 * break a download.
 */

const TTL_SECONDS = 15 * 24 * 3600;

/** Monday (UTC) of the current week, as YYYY-MM-DD. */
export function weekStart(now = new Date()) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

const keys = (chatId) => ({ scores: `top:v1:${chatId}:${weekStart()}`, names: `topn:v1:${chatId}` });

function upstash() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url?.startsWith('https://') || !token) return null;
  return async (commands) => {
    const res = await fetch(`${url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(2000),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !Array.isArray(body)) throw new Error(`Upstash pipeline: ${res.status}`);
    const failed = body.find((r) => r?.error);
    if (failed) throw new Error(`Upstash: ${failed.error}`);
    return body.map((r) => r.result);
  };
}

const memory = new Map(); // scores key -> Map(userId -> count); names key -> Map(userId -> name)
const mapOf = (key) => memory.get(key) ?? memory.set(key, new Map()).get(key);

let lastErrorLog = 0;
function failed(what, err) {
  if (Date.now() - lastErrorLog < 60_000) return;
  lastErrorLog = Date.now();
  console.warn(`group stats: ${what} failed (${err?.message ?? err})`);
}

/** Counts one delivered link for `user` ({ id, first_name, last_name, username }) in a group. */
export async function countShare(chatId, user) {
  if (!user?.id) return;
  const { scores, names } = keys(chatId);
  const name = [user.first_name, user.last_name].filter(Boolean).join(' ') || (user.username ? `@${user.username}` : String(user.id));
  const id = String(user.id);
  try {
    const redis = upstash();
    if (redis) {
      await redis([
        ['ZINCRBY', scores, '1', id],
        ['EXPIRE', scores, String(TTL_SECONDS)],
        ['HSET', names, id, name.slice(0, 64)],
        ['EXPIRE', names, String(TTL_SECONDS)],
      ]);
    } else {
      const m = mapOf(scores);
      m.set(id, (m.get(id) ?? 0) + 1);
      mapOf(names).set(id, name.slice(0, 64));
    }
  } catch (err) {
    failed('count', err);
  }
}

/** This week's top `limit` sharers in a group: { week, rows: [{ name, count }], total }, or null on error. */
export async function topSharers(chatId, limit = 10) {
  const { scores, names } = keys(chatId);
  try {
    const redis = upstash();
    let pairs; // [[id, count]], highest first
    let nameOf;
    if (redis) {
      const [flat, hash] = await redis([
        ['ZRANGE', scores, '0', '-1', 'REV', 'WITHSCORES'],
        ['HGETALL', names],
      ]);
      pairs = [];
      for (let i = 0; i + 1 < (flat?.length ?? 0); i += 2) pairs.push([flat[i], Number(flat[i + 1])]);
      const map = new Map();
      for (let i = 0; i + 1 < (hash?.length ?? 0); i += 2) map.set(hash[i], hash[i + 1]);
      nameOf = (id) => map.get(id);
    } else {
      pairs = [...mapOf(scores)].sort((a, b) => b[1] - a[1]);
      nameOf = (id) => mapOf(names).get(id);
    }
    const total = pairs.reduce((sum, [, n]) => sum + n, 0);
    const rows = pairs.slice(0, limit).map(([id, count]) => ({ name: nameOf(id) ?? id, count }));
    return { week: weekStart(), rows, total, persistent: Boolean(redis) };
  } catch (err) {
    failed('read', err);
    return null;
  }
}

/*
 * The file_id cache and saved posts (⭐). No Telegram imports, so it can be tested on its own.
 *
 * file_id cache: download key → the Telegram file_ids the bot already uploaded for it. A file_id
 * never expires and resending one costs no download or upload, so a repeated link (or an inline
 * query) is answered at once with no bandwidth. Cache-aside: the bot checks it, and on a miss
 * downloads, sends and stores the result.
 *
 * Store: Upstash Redis over its REST API when UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN
 * are set (survives Render's sleep and redeploys), else an in-memory Map (lost on sleep).
 * FILE_CACHE=off disables the cache (saved posts still work). Any store error or malformed value
 * counts as a miss and is never thrown: without the cache, the bot works as before.
 *
 * Entry (`fid:v1:<bot id>:<key>`, TTL FILE_CACHE_TTL_HOURS, default 72):
 *   { v: 1, count, meta: { username, author, uploaderId, subreddit, title },
 *     items: [{ n, kind: 'photo'|'video', fileId, width, height, duration }] }
 * Only display names and file_ids: no post text, no Telegram user or chat ids. The caption is
 * rebuilt from `meta` (buildCaption), so caption changes apply to cached posts too.
 *
 * Saved posts (`saved:v1:<bot id>:<user id>`, no TTL): a Redis list of JSON { key, label }, newest
 * first, at most SAVED_MAX. Never logged.
 */

/** Keys whose content doesn't change. Not stories (u-, s-, scu-, scn-) or highlights (h-, sch-). */
export const CACHEABLE = /^(p|f|fp|fph|r|x|th|scs)-/;
const FILE_ID = /^[\w-]{10,255}$/;
const SAVED_MAX = 100;

const TTL_SECONDS = Math.max(1, Number(process.env.FILE_CACHE_TTL_HOURS) || 72) * 3600;
const DISABLED = /^(off|0|false|no)$/i.test(process.env.FILE_CACHE ?? '');

let botId = 'bot';
let store = null;
const stats = { hits: 0, misses: 0, stale: 0, errors: 0 };

// ---------- stores ----------

/** In-memory store: TTL + LRU through Map's insertion order (oldest first). Lists for saved posts. */
function memoryStore({ maxEntries = 5000, now = Date.now } = {}) {
  const map = new Map(); // key -> { value, expiresAt }
  const lists = new Map(); // key -> string[]
  return {
    name: 'memory',
    async get(key) {
      const entry = map.get(key);
      if (!entry) return null;
      map.delete(key);
      if (entry.expiresAt <= now()) return null;
      map.set(key, entry);
      return entry.value;
    },
    async set(key, value, ttlSeconds) {
      map.delete(key);
      map.set(key, { value, expiresAt: now() + ttlSeconds * 1000 });
      while (map.size > maxEntries) map.delete(map.keys().next().value);
    },
    async del(key) {
      map.delete(key);
      lists.delete(key);
    },
    async listGet(key) {
      return [...(lists.get(key) ?? [])];
    },
    async listSet(key, values) {
      if (values.length) lists.set(key, [...values]);
      else lists.delete(key);
    },
  };
}

/** Upstash Redis over HTTPS (no npm package): POST a JSON command, read { result } or { error }. */
function upstashStore({ url, token, timeoutMs = 1500 }) {
  const command = async (...args) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.error) throw new Error(`Upstash ${args[0]}: ${res.status} ${body.error ?? ''}`.trim());
    return body.result;
  };
  const pipeline = async (commands) => {
    const res = await fetch(`${url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const body = await res.json().catch(() => null);
    const failed = Array.isArray(body) ? body.find((r) => r?.error) : { error: 'bad answer' };
    if (!res.ok || failed) throw new Error(`Upstash pipeline: ${res.status} ${failed?.error ?? ''}`.trim());
  };
  return {
    name: 'upstash',
    async get(key) {
      const text = await command('GET', key);
      if (typeof text !== 'string') return null;
      try {
        return JSON.parse(text);
      } catch {
        return null;
      }
    },
    set: (key, value, ttlSeconds) => command('SET', key, JSON.stringify(value), 'EX', String(ttlSeconds)),
    del: (key) => command('DEL', key),
    async listGet(key) {
      const values = await command('LRANGE', key, '0', String(SAVED_MAX - 1));
      return Array.isArray(values) ? values : [];
    },
    // Replace the whole list in one round trip (it's small): DEL, then RPUSH in order.
    listSet: (key, values) => pipeline([['DEL', key], ...(values.length ? [['RPUSH', key, ...values]] : [])]),
  };
}

/**
 * Picks the store; call once at startup with the bot's id (file_ids only work for the bot that
 * uploaded them, so keys include it). Returns a word for the startup log. Never logs the URL or token.
 */
export function initFileIds(id) {
  botId = String(id);
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (url && token && url.startsWith('https://')) store = upstashStore({ url: url.replace(/\/+$/, ''), token });
  else {
    if (url || token) console.warn('file_id cache: UPSTASH_REDIS_REST_URL/TOKEN incomplete or not https, using memory');
    store = memoryStore();
  }
  return DISABLED ? `off (saved posts: ${store.name})` : store.name;
}

let lastErrorLog = 0;
function storeFailed(what, err) {
  stats.errors++;
  if (Date.now() - lastErrorLog < 60_000) return; // log at most once a minute
  lastErrorLog = Date.now();
  console.warn(`file_id cache: ${what} failed (${err?.message ?? err}); carrying on without it`);
}

// ---------- file_id cache ----------

const cacheKey = (key) => `fid:v1:${botId}:${key}`;

/** A cached entry is outside input (Redis): accept only the expected shape. */
function valid(entry) {
  return (
    entry?.v === 1 &&
    Number.isInteger(entry.count) &&
    Array.isArray(entry.items) &&
    entry.items.every(
      (item) => Number.isInteger(item?.n) && item.n >= 1 && (item.kind === 'photo' || item.kind === 'video') && FILE_ID.test(item.fileId ?? ''),
    )
  );
}

/** The cached entry for a key, or null (not cacheable, off, missing, malformed or the store failed). */
export async function getFileIds(key) {
  if (DISABLED || !store || !CACHEABLE.test(key)) return null;
  try {
    const entry = await store.get(cacheKey(key));
    return valid(entry) ? entry : null;
  } catch (err) {
    storeFailed('get', err);
    return null;
  }
}

/** True when the entry holds every item of the post, so the post can be sent from it alone. */
export const isComplete = (entry) =>
  Boolean(entry) && entry.items.length === entry.count && entry.items.every((item, i) => item.n === i + 1);

/**
 * Merges `items` into the entry for `key` (by item number) and stores it. `count` is how many items
 * the post has; `media` gives the display names for the caption. Never throws.
 */
export async function setFileIds(key, { items, count, media }) {
  if (DISABLED || !store || !CACHEABLE.test(key)) return;
  try {
    const old = await getFileIds(key);
    const byN = new Map((old?.items ?? []).map((item) => [item.n, item]));
    for (const item of items) if (item && FILE_ID.test(item.fileId ?? '')) byN.set(item.n, item);
    if (!byN.size) return;
    const pick = (m) => m && { username: m.username, author: m.author, uploaderId: m.uploaderId, subreddit: m.subreddit, title: m.title };
    const entry = {
      v: 1,
      count: count ?? old?.count ?? byN.size,
      meta: pick(media) ?? old?.meta ?? {},
      items: [...byN.values()].sort((a, b) => a.n - b.n),
    };
    await store.set(cacheKey(key), entry, TTL_SECONDS);
  } catch (err) {
    storeFailed('set', err);
  }
}

/** Forgets a key whose file_ids Telegram rejected. */
export async function dropFileIds(key) {
  stats.stale++;
  try {
    await store?.del(cacheKey(key));
  } catch (err) {
    storeFailed('delete', err);
  }
}

export function countLookup(hit) {
  if (hit) stats.hits++;
  else stats.misses++;
}

export const cacheStats = () => ({ ...stats, store: DISABLED ? 'off' : (store?.name ?? 'none') });

/** The Telegram file_id of a sent photo or video message, with its size details. */
export function fileIdOf(message, n) {
  const video = message?.video ?? message?.animation;
  if (video) {
    const { file_id: fileId, width, height, duration } = video;
    return { n, kind: 'video', fileId, width, height, duration };
  }
  const photo = message?.photo?.at(-1);
  return photo ? { n, kind: 'photo', fileId: photo.file_id, width: photo.width, height: photo.height } : null;
}

// ---------- saved posts (⭐) ----------

const savedKey = (userId) => `saved:v1:${botId}:${userId}`;

/** The user's saved posts, newest first: [{ key, label }]. Throws if the store fails. */
export async function listSaved(userId) {
  const values = await store.listGet(savedKey(userId));
  return values
    .map((text) => {
      try {
        const item = JSON.parse(text);
        return typeof item?.key === 'string' && /^[\w.-]{1,60}$/.test(item.key) ? { key: item.key, label: String(item.label ?? '').slice(0, 60) } : null;
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

/** Saves a post at the top (moving it there if already saved). Returns false if the list is full. */
export async function addSaved(userId, key, label) {
  const saved = (await listSaved(userId)).filter((item) => item.key !== key);
  if (saved.length >= SAVED_MAX) return false;
  saved.unshift({ key, label });
  await store.listSet(savedKey(userId), saved.map((item) => JSON.stringify(item)));
  return true;
}

export async function removeSaved(userId, key) {
  const saved = await listSaved(userId);
  const kept = saved.filter((item) => item.key !== key);
  if (kept.length !== saved.length) await store.listSet(savedKey(userId), kept.map((item) => JSON.stringify(item)));
}

export const savedStoreName = () => store?.name ?? 'none';
export { SAVED_MAX };

/*
 * Per-user daily download limit, to protect Render's 5 GB of monthly traffic. No Telegram imports.
 *
 * DAILY_LIMIT (default 30; 0 = off) new downloads per user per day (STATS_TIMEZONE). Only
 * downloads count: a link answered from the file_id cache costs no traffic and is free. Owners
 * are exempt (bot.js decides). Store: Upstash `lim:v1:<user id>:<YYYY-MM-DD>` (INCR, expires after
 * 2 days), else memory (lost on sleep). A store error lets the download through.
 */
import { upstashPipeline } from './upstash.js';

export const DAILY_LIMIT = Math.max(0, Number(process.env.DAILY_LIMIT ?? 30) || 0);
const TIMEZONE = process.env.STATS_TIMEZONE?.trim() || 'UTC';

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: TIMEZONE }); // YYYY-MM-DD
const keyOf = (userId) => `lim:v1:${userId}:${today()}`;
const memory = new Map(); // key -> count (only today's keys are ever read)

let lastErrorLog = 0;
function failed(what, err) {
  if (Date.now() - lastErrorLog < 60_000) return;
  lastErrorLog = Date.now();
  console.warn(`daily limit: ${what} failed (${err?.message ?? err}); not limiting`);
}

/** How many downloads the user has had today (0 on error). */
export async function usedToday(userId) {
  if (!DAILY_LIMIT || !userId) return 0;
  const key = keyOf(userId);
  try {
    const redis = upstashPipeline(1500);
    if (!redis) return memory.get(key) ?? 0;
    const [value] = await redis([['GET', key]]);
    return Number(value) || 0;
  } catch (err) {
    failed('read', err);
    return 0;
  }
}

export const overLimit = async (userId) => Boolean(DAILY_LIMIT) && (await usedToday(userId)) >= DAILY_LIMIT;

/** Counts one download for the user today. Never throws. */
export async function countUse(userId) {
  if (!DAILY_LIMIT || !userId) return;
  const key = keyOf(userId);
  try {
    const redis = upstashPipeline(1500);
    if (!redis) {
      if (memory.size > 10_000) memory.clear();
      memory.set(key, (memory.get(key) ?? 0) + 1);
      return;
    }
    await redis([['INCR', key], ['EXPIRE', key, String(2 * 24 * 3600)]]);
  } catch (err) {
    failed('count', err);
  }
}

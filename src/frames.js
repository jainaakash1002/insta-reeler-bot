import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';
const FFPROBE = process.env.FFPROBE_PATH || 'ffprobe';

/*
 * Memory. Each ffmpeg decoding a 1080p video takes tens of MB, more with many threads. On a
 * small host (Render's free plan: 512 MB) running all the screenshot ffmpegs at once got the
 * bot killed for using too much memory, with no error. So the container's memory limit is
 * read (cgroup v2, then v1, then the machine's RAM); under 1 GB, ffmpeg runs one job at a
 * time on one thread. FFMPEG_JOBS overrides the number of parallel jobs.
 */
function memoryLimit() {
  for (const file of ['/sys/fs/cgroup/memory.max', '/sys/fs/cgroup/memory/memory.limit_in_bytes']) {
    try {
      const bytes = Number(readFileSync(file, 'utf8').trim()); // "max" (no limit) gives NaN
      if (bytes > 0 && bytes < os.totalmem()) return bytes;
    } catch {
      // not Linux, or no cgroup limit
    }
  }
  return os.totalmem();
}
export const LOW_MEMORY = memoryLimit() < 1024 ** 3;
const JOBS = Math.max(1, Number(process.env.FFMPEG_JOBS) || (LOW_MEMORY ? 1 : 4));
const THREADS = LOW_MEMORY ? ['-threads', '1'] : [];
export const ffmpegMode = `ffmpeg: ${JOBS} job(s) at a time${LOW_MEMORY ? ', 1 thread (low memory)' : ''}`;

/** Like Promise.all(items.map(fn)), but at most JOBS calls run at once. */
async function mapLimited(items, fn) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(JOBS, items.length) }, worker));
  return results;
}

async function probeDuration(videoPath) {
  const { stdout } = await run(FFPROBE, [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'csv=p=0',
    videoPath,
  ]);
  return Number.parseFloat(stdout);
}

/** Saves the first frame at or after `time` as a JPEG. Returns false if ffmpeg found none there. */
async function grabFrame(videoPath, file, time) {
  await run(FFMPEG, [
    '-y',
    '-loglevel', 'error',
    '-threads', '1', // one frame needs no decoding threads, and each one costs memory
    '-ss', time.toFixed(3),
    '-i', videoPath,
    '-frames:v', '1',
    // Videos are usually limited-range ("tv") color; JPEG is full range, and recent
    // ffmpeg's JPEG encoder refuses limited-range frames. Convert them, and let the
    // encoder accept the odd frame the conversion misses (seen near the end of some
    // Instagram videos) instead of failing the whole screenshot set.
    '-vf', 'scale=out_range=full',
    '-strict', 'unofficial',
    '-update', '1', // one image, not an image sequence
    '-q:v', '2',
    file,
  ]);
  // ffmpeg exits 0 without writing anything when no frame starts after `time`.
  return fs.stat(file).then((stat) => stat.size > 0, () => false);
}

/**
 * Saves the frame at `time` (seconds, exact: ffmpeg decodes from the keyframe before it) as a
 * full-resolution JPEG. Near the very end, where no frame starts after `time`, takes the last
 * one before it. Returns false if there is none. Errors carry `source: 'ffmpeg'`.
 */
export async function grabFrameAt(videoPath, file, time) {
  try {
    for (const at of [time, Math.max(0, time - 0.5), Math.max(0, time - 1)]) {
      if (await grabFrame(videoPath, file, at)) return true;
    }
    return false;
  } catch (err) {
    throw Object.assign(err, { source: 'ffmpeg' });
  }
}

/**
 * Saves up to `count` evenly spaced frames from the video as full-resolution JPEGs in `outDir`.
 * Each frame is taken from the middle of its slice, so you never get the black first/last frame.
 * Pass `duration` (seconds) if you already know it; otherwise ffprobe reads it.
 * Returns the frames that could be grabbed; throws (with `source: 'ffmpeg'`) if none could.
 */
export async function extractFrames(videoPath, outDir, count, duration) {
  try {
    return await grabFrames(videoPath, outDir, count, duration);
  } catch (err) {
    throw Object.assign(err, { source: 'ffmpeg' }); // so the bot doesn't blame Instagram
  }
}

/** How many keyframes the video has (reads packet flags only, no decoding), or Infinity on error. */
async function keyframeCount(videoPath) {
  try {
    const { stdout } = await run(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=flags', '-of', 'csv=p=0', videoPath], {
      maxBuffer: 16 * 1024 * 1024,
    });
    return stdout.split('\n').filter((flags) => flags.startsWith('K')).length;
  } catch {
    return Infinity;
  }
}

/*
 * One pass for videos with few keyframes (Snapchat's often have one, at 0 s). Seeking decodes from
 * the keyframe before the time, so grabbing 9 frames separately decoded such a video from the start
 * 9 times (minutes on Render's 0.1 CPU). Here ffmpeg decodes it once from the first slice's middle
 * and the fps filter keeps one frame per slice. Returns the frames written, or [] on failure.
 */
async function grabFramesOnePass(videoPath, outDir, count, slice) {
  try {
    await run(FFMPEG, [
      '-y',
      '-loglevel', 'error',
      ...THREADS,
      '-ss', (slice / 2).toFixed(3),
      '-i', videoPath,
      '-vf', `fps=${(1 / slice).toFixed(6)}:round=down:eof_action=pass,scale=out_range=full`, // see grabFrame for the color range
      '-strict', 'unofficial',
      '-frames:v', String(count),
      '-q:v', '2',
      path.join(outDir, 'frame_%02d.jpg'),
    ]);
  } catch {
    return [];
  }
  const frames = [];
  for (let i = 0; i < count; i++) {
    const file = path.join(outDir, `frame_${String(i + 1).padStart(2, '0')}.jpg`);
    if (await fs.stat(file).then((stat) => stat.size > 0, () => false)) frames.push({ file, time: (i + 0.5) * slice });
  }
  return frames;
}

async function grabFrames(videoPath, outDir, count, duration) {
  const total = duration > 0 ? duration : await probeDuration(videoPath);
  if (!(total > 0)) throw new Error(`Could not read the duration of ${videoPath}`);
  const slice = total / count;

  if (count > 1 && (await keyframeCount(videoPath)) < count) {
    const frames = await grabFramesOnePass(videoPath, outDir, count, slice);
    if (frames.length) return frames;
  }

  const frames = await mapLimited(
    Array.from({ length: count }, (_, i) => i),
    async (i) => {
      const file = path.join(outDir, `frame_${String(i + 1).padStart(2, '0')}.jpg`);
      // The middle of the slice, or its start if there's no frame after the middle
      // (low-frame-rate videos, like slideshows Instagram makes from photo stories).
      for (const time of [(i + 0.5) * slice, i * slice]) {
        if (await grabFrame(videoPath, file, time)) return { file, time };
      }
      return null;
    },
  );

  const grabbed = frames.filter(Boolean);
  if (grabbed.length === 0) throw new Error(`ffmpeg found no frames in ${videoPath}`);
  return grabbed;
}

// Two frames count as the same picture when their 32x32 grayscale versions differ by less
// than this on average (0-255 scale). Measured on real Instagram videos: a photo story with
// music gives 0.0 between frames, a nearly still clip under 1.5, ordinary videos 4.7 and up.
const SIGNATURE_SIZE = 32;
const SAME_PICTURE_BELOW = 2;

async function signature(file) {
  const { stdout } = await run(
    FFMPEG,
    ['-loglevel', 'error', '-i', file, '-vf', `scale=${SIGNATURE_SIZE}:${SIGNATURE_SIZE},format=gray`, '-f', 'rawvideo', 'pipe:1'],
    { encoding: 'buffer' },
  );
  return stdout;
}

function difference(a, b) {
  if (a.length !== b.length || a.length === 0) return Infinity;
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum / a.length;
}

/**
 * Drops frames that look the same as the previous frame kept, so a still picture with
 * music comes back as a single frame. If the comparison fails, returns all frames.
 */
export async function dropRepeats(frames) {
  if (frames.length < 2) return frames;
  try {
    const signatures = await mapLimited(frames, (frame) => signature(frame.file));
    const kept = [];
    let last;
    frames.forEach((frame, i) => {
      if (last && difference(signatures[i], last) < SAME_PICTURE_BELOW) return;
      kept.push(frame);
      last = signatures[i];
    });
    return kept;
  } catch (err) {
    console.warn('Could not compare screenshots; sending them all:', err?.stderr || err);
    return frames;
  }
}

const TRANSCODE_TIMEOUT_MS = 10 * 60 * 1000;

async function videoCodec(videoPath) {
  const { stdout } = await run(FFPROBE, [
    '-v', 'error',
    '-select_streams', 'v:0',
    '-show_entries', 'stream=codec_name',
    '-of', 'csv=p=0',
    videoPath,
  ]);
  return stdout.trim();
}

/**
 * Re-encodes a video to H.264 in place unless it already is. Facebook often serves only
 * VP9, which Telegram's iPhone app can't play inline. On failure the original is kept
 * (a warning is logged), since an odd codec is better than no video.
 */
export async function ensureH264(videoPath, { fast = false } = {}) {
  const temp = `${videoPath}.h264.mp4`;
  try {
    if ((await videoCodec(videoPath)) === 'h264') return;
    await run(
      FFMPEG,
      [
        '-y',
        '-loglevel', 'error',
        '-i', videoPath,
        '-map', '0:v:0',
        '-map', '0:a:0?', // the audio, if there is any
        '-c:v', 'libx264',
        ...THREADS,
        '-preset', fast ? 'ultrafast' : 'veryfast', // ultrafast: ~3x quicker, bigger file
        '-crf', fast ? '26' : '23',
        '-pix_fmt', 'yuv420p', // the most widely playable H.264
        '-c:a', 'copy',
        '-movflags', '+faststart', // lets Telegram start playing before the whole file arrives
        temp,
      ],
      { timeout: TRANSCODE_TIMEOUT_MS },
    );
    await fs.rename(temp, videoPath);
  } catch (err) {
    console.warn(`Could not convert ${videoPath} to H.264; sending it as it is:`, err?.stderr || err?.message || err);
    await fs.rm(temp, { force: true });
  }
}

/** The video's length in seconds (ffprobe), with `source: 'ffmpeg'` on failure. */
export async function videoDuration(videoPath) {
  try {
    return await probeDuration(videoPath);
  } catch (err) {
    throw Object.assign(err, { source: 'ffmpeg' });
  }
}

// Clips are re-encoded, which is the heaviest thing the bot does: one at a time on a small host.
let clipQueue = Promise.resolve();

/**
 * Writes seconds `start` to `end` of the video to `outFile` as H.264/AAC MP4, cut to the
 * frame: re-encoded, because a copy (-c copy) can only start at a keyframe (often 1–2 s off).
 * Errors carry `source: 'ffmpeg'`.
 */
export function cutClip(videoPath, outFile, start, end, { gif = false } = {}) {
  const job = clipQueue.then(() =>
    run(
      FFMPEG,
      [
        '-y',
        '-loglevel', 'error',
        '-ss', start.toFixed(3), // before -i: fast seek, and still frame-exact when re-encoding
        '-i', videoPath,
        '-t', (end - start).toFixed(3),
        '-map', '0:v:0',
        // A GIF (Telegram animation) is a silent MP4: no audio, at most 720 px wide.
        ...(gif ? ['-an', '-vf', "scale='min(720,iw)':-2"] : ['-map', '0:a:0?']), // the audio, if there is any
        '-c:v', 'libx264',
        ...THREADS,
        '-preset', 'veryfast',
        '-crf', '23',
        '-pix_fmt', 'yuv420p',
        ...(gif ? [] : ['-c:a', 'aac', '-b:a', '128k']),
        '-movflags', '+faststart',
        outFile,
      ],
      { timeout: TRANSCODE_TIMEOUT_MS },
    ).catch((err) => {
      throw Object.assign(err, { source: 'ffmpeg', clip: true });
    }),
  );
  clipQueue = job.catch(() => {});
  return job;
}

const STICKER_SIZE = 512; // Telegram: one side exactly 512 px, the other at most 512
const STICKER_MAX_BYTES = 512 * 1024;

/**
 * Turns an image into a Telegram sticker: WEBP, longest side 512 px, at most 512 KB,
 * transparency kept (e.g. a PNG sent as a file). ffmpeg scales to PNG first; the WEBP is
 * encoded by ffmpeg's libwebp, or by `cwebp` when this ffmpeg has no libwebp (Homebrew's).
 * Lowers the quality until it fits. Errors carry `source: 'ffmpeg'`.
 */
export async function makeSticker(imagePath, outFile) {
  const png = `${outFile}.png`;
  try {
    await run(FFMPEG, [
      '-y',
      '-loglevel', 'error',
      '-i', imagePath,
      '-frames:v', '1',
      '-vf', `scale=${STICKER_SIZE}:${STICKER_SIZE}:force_original_aspect_ratio=decrease:flags=lanczos,format=rgba`,
      '-update', '1',
      png,
    ]);
    for (const quality of [90, 75, 60, 40, 20]) {
      await encodeWebp(png, outFile, quality);
      if ((await fs.stat(outFile)).size <= STICKER_MAX_BYTES) return outFile;
    }
    throw new Error('Sticker is still over 512 KB at the lowest quality');
  } catch (err) {
    throw Object.assign(err, { source: 'ffmpeg', sticker: true });
  } finally {
    await fs.rm(png, { force: true });
  }
}

let ffmpegHasWebp; // checked once
async function encodeWebp(png, outFile, quality) {
  if (ffmpegHasWebp !== false) {
    try {
      await run(FFMPEG, ['-y', '-loglevel', 'error', '-i', png, '-c:v', 'libwebp', '-quality', String(quality), outFile]);
      ffmpegHasWebp = true;
      return;
    } catch (err) {
      if (ffmpegHasWebp === true) throw err;
      ffmpegHasWebp = false; // no libwebp in this ffmpeg: use cwebp from now on
    }
  }
  await run(process.env.CWEBP_PATH || 'cwebp', ['-quiet', '-q', String(quality), '-alpha_q', '100', png, '-o', outFile]);
}

/**
 * Joins 2+ images into one grid (collage) JPEG: square cells, each image scaled to fill its cell
 * and center-cropped, on white. Columns: 2 for up to 4 images, 3 for up to 9, else 4; about
 * 1440 px wide. Errors carry `source: 'ffmpeg'`.
 */
export async function makeGrid(imagePaths, outFile) {
  const n = imagePaths.length;
  const cols = n <= 2 ? n : n <= 4 ? 2 : n <= 9 ? 3 : 4;
  const cell = Math.min(720, Math.floor(1440 / cols / 2) * 2);
  const gap = 6;
  const step = cell + gap;
  const scaled = imagePaths
    .map((_, i) => `[${i}:v]scale=${cell}:${cell}:force_original_aspect_ratio=increase,crop=${cell}:${cell},setsar=1,format=yuvj420p[t${i}]`)
    .join(';');
  const layout = imagePaths.map((_, i) => `${(i % cols) * step}_${Math.floor(i / cols) * step}`).join('|');
  const tiles = imagePaths.map((_, i) => `[t${i}]`).join('');
  try {
    await run(FFMPEG, [
      '-y',
      '-loglevel', 'error',
      ...imagePaths.flatMap((file) => ['-i', file]),
      '-filter_complex', `${scaled};${tiles}xstack=inputs=${n}:layout=${layout}:fill=white`,
      '-frames:v', '1',
      '-q:v', '2',
      '-update', '1',
      outFile,
    ]);
    return outFile;
  } catch (err) {
    throw Object.assign(err, { source: 'ffmpeg' });
  }
}

/**
 * Converts any image ffmpeg can read (PNG, WEBP, CMYK JPEG, …) to an RGB JPEG for /pdf, with
 * transparent areas made white. Errors carry `source: 'ffmpeg'`.
 */
export async function toJpeg(imagePath, outFile) {
  try {
    await run(FFMPEG, [
      '-y',
      '-loglevel', 'error',
      '-i', imagePath,
      '-f', 'lavfi', '-i', 'color=white',
      '-filter_complex', '[1][0]scale2ref[bg][img];[bg][img]overlay=shortest=1,format=yuvj420p',
      '-frames:v', '1',
      '-q:v', '2',
      '-update', '1',
      outFile,
    ]);
    return outFile;
  } catch (err) {
    throw Object.assign(err, { source: 'ffmpeg' });
  }
}

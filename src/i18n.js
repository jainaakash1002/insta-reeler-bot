/*
 * The bot's language (/lang). No Telegram imports.
 *
 * Messages are written in English in bot.js; an API transformer there passes outgoing text,
 * captions and button labels through `translate(text, lang)`. Each rule below replaces an English
 * phrase (a string, or a regex with $1… for numbers and names) wherever it appears, so emoji, HTML
 * tags and line layout stay as they are. Text with no rule stays English (owner-only and
 * configuration messages on purpose). When changing an English message in bot.js, change its
 * rule here too, or that message falls back to English.
 *
 * The choice is per chat (a private chat is one user; a group shares one) and is kept in Upstash
 * `lang:v1:<chat id>` (no TTL) or memory. `loadLang` reads it once per chat per instance lifetime.
 */
import { upstashPipeline } from './upstash.js';

export const LANGUAGES = { en: 'English', hi: 'हिन्दी' };

/** English → Hindi. Longer phrases first where one contains another. */
const HI = [
  // ---- help (/start, /help) ----
  ['👋 Send me a link and I’ll send the photos and videos back here.', '👋 मुझे लिंक भेजिए, मैं उसकी फ़ोटो और वीडियो यहीं भेज दूँगा।'],
  ['✅ Reels, videos, photo posts, carousels', '✅ रील, वीडियो, फ़ोटो पोस्ट, कैरोसेल'],
  ['⏸ Stories and highlights (paused for now)', '⏸ स्टोरी और हाइलाइट (अभी बंद हैं)'],
  ['❌ Profiles, audio pages, private accounts', '❌ प्रोफ़ाइल, ऑडियो पेज, प्राइवेट अकाउंट'],
  ['✅ Public videos, reels, posts, photos', '✅ पब्लिक वीडियो, रील, पोस्ट, फ़ोटो'],
  ['❌ Private posts, groups, profiles', '❌ प्राइवेट पोस्ट, ग्रुप, प्रोफ़ाइल'],
  ['✅ Spotlight videos, public stories, story snaps, highlights', '✅ स्पॉटलाइट वीडियो, पब्लिक स्टोरी, स्टोरी स्नैप, हाइलाइट'],
  ['❌ Spotlights that only open in the app, private snaps, friends’ stories', '❌ सिर्फ़ ऐप में खुलने वाले स्पॉटलाइट, प्राइवेट स्नैप, दोस्तों की स्टोरी'],
  ['✅ Photos, videos and GIFs from public posts, and profile pictures (send a profile link)', '✅ पब्लिक पोस्ट की फ़ोटो, वीडियो और GIF, और प्रोफ़ाइल फ़ोटो (प्रोफ़ाइल का लिंक भेजें)'],
  ['✅ Photos, videos and GIFs from public posts', '✅ पब्लिक पोस्ट की फ़ोटो, वीडियो और GIF'],
  ['❌ Protected accounts, sensitive posts', '❌ प्रोटेक्टेड अकाउंट, सेंसिटिव पोस्ट'],
  ['✅ Photos, videos and carousels from public posts', '✅ पब्लिक पोस्ट की फ़ोटो, वीडियो और कैरोसेल'],
  ['❌ Private accounts, profiles, text-only posts', '❌ प्राइवेट अकाउंट, प्रोफ़ाइल, सिर्फ़ टेक्स्ट वाली पोस्ट'],
  ['✅ Videos (with sound), images, GIFs, galleries', '✅ वीडियो (आवाज़ के साथ), इमेज, GIF, गैलरी'],
  ['❌ Text posts, links to other sites (YouTube, …)', '❌ टेक्स्ट पोस्ट, दूसरी साइटों के लिंक (YouTube, …)'],
  ['🔒 Only for the bot’s owner', '🔒 सिर्फ़ बॉट के मालिक के लिए'],
  ['🛠 <b>Extras</b>', '🛠 <b>और भी</b>'],
  [/• “📸 Get (\d+) screenshots” button under every video/g, '• हर वीडियो के नीचे “📸 $1 स्क्रीनशॉट” बटन'],
  ['• ✂️ Reply to a video with /clip 0:05-0:15 (or /c) to get just that part', '• ✂️ वीडियो पर /clip 0:05-0:15 (या /c) से रिप्लाई करें, सिर्फ़ वह हिस्सा मिलेगा'],
  ['• Send or forward me a photo or video: it comes back without caption or “Forwarded from”', '• कोई फ़ोटो या वीडियो भेजें या फ़ॉरवर्ड करें: वह बिना कैप्शन और “Forwarded from” के वापस आएगा'],
  [
    '• 🖼 Reply to a video with /frame (or /f) for screenshots across it, or /frame 0:12 for the picture at that exact moment (several times work too; add “file” for full quality)',
    '• 🖼 वीडियो पर /frame (या /f) से रिप्लाई करें तो पूरे वीडियो के स्क्रीनशॉट, या /frame 0:12 से ठीक उसी पल की तस्वीर (कई समय भी चलेंगे; पूरी क्वालिटी के लिए आख़िर में “file” लिखें)',
  ],
  ['• 📎 Reply to a photo, video or album I sent with /file to get the originals as files (full quality)', '• 📎 मेरी भेजी फ़ोटो, वीडियो या एल्बम पर /file से रिप्लाई करें, ओरिजिनल फ़ाइलें मिलेंगी (पूरी क्वालिटी)'],
  ['• 📄 Reply to a photo or album with /pdf to get it as one PDF (A4 pages), or send an album with /pdf as its caption', '• 📄 फ़ोटो या एल्बम पर /pdf से रिप्लाई करें, एक PDF (A4 पेज) मिलेगी, या एल्बम के कैप्शन में /pdf लिखकर भेजें'],
  ['• 🧩 Reply to an album with /grid to join its photos into one collage image', '• 🧩 एल्बम पर /grid से रिप्लाई करें, उसकी सारी फ़ोटो एक कोलाज में मिलेंगी'],
  ['• 🎨 Reply to a photo with /sticker (or /sticker 😂) to make it a sticker, then ➕ to add it to your own pack', '• 🎨 फ़ोटो पर /sticker (या /sticker 😂) से रिप्लाई करें, स्टिकर बन जाएगा, फिर ➕ से अपने पैक में जोड़ें'],
  ['• 🎞 Reply to a video with /gif (or /gif 0:05-0:12) for a silent looping GIF, up to 15 seconds', '• 🎞 वीडियो पर /gif (या /gif 0:05-0:12) से रिप्लाई करें, 15 सेकंड तक का बिना आवाज़ वाला GIF मिलेगा'],
  ['• 🖼 Reply to a video with /cover for its cover image (add “file” for full quality)', '• 🖼 वीडियो पर /cover से रिप्लाई करें, उसकी कवर इमेज मिलेगी (पूरी क्वालिटी के लिए “file” लिखें)'],
  ['• 🌐 /lang hi or /lang en changes my language', '• 🌐 /lang hi या /lang en से मेरी भाषा बदलें'],
  ['👥 In a group, make me an admin so I can see the links people send. /top shows who shared the most this week.', '👥 ग्रुप में मुझे एडमिन बनाइए ताकि मैं लोगों के भेजे लिंक देख सकूँ। /top बताता है कि इस हफ़्ते सबसे ज़्यादा किसने शेयर किया।'],
  ['⚠️ Videos up to 50 MB, photos up to 10 MB (Telegram’s limit for bots).', '⚠️ वीडियो 50 MB तक, फ़ोटो 10 MB तक (बॉट के लिए Telegram की सीमा)।'],
  [/ Up to (\d+) downloads a day each\./g, ' हर व्यक्ति के लिए रोज़ $1 डाउनलोड तक।'],
  [' After a quiet spell, the first reply can take up to a minute while I wake up.', ' कुछ देर कोई मैसेज न आए तो मैं सो जाता हूँ, तब पहला जवाब आने में एक मिनट तक लग सकता है।'],
  ['Your Telegram user ID:', 'आपकी Telegram यूज़र ID:'],

  // ---- loaders and progress ----
  [/Downloading from ([^…\n]+)…/g, '$1 से डाउनलोड हो रहा है…'],
  ['Opening the link…', 'लिंक खोल रहा हूँ…'],
  [/Sending (\d+) items…/g, '$1 आइटम भेज रहा हूँ…'],
  [/Sending (\d+) screenshots…/g, '$1 स्क्रीनशॉट भेज रहा हूँ…'],
  [/Sending (\d+) frames…/g, '$1 फ़्रेम भेज रहा हूँ…'],
  [/Sending (\d+) files…/g, '$1 फ़ाइलें भेज रहा हूँ…'],
  ['Sending the video…', 'वीडियो भेज रहा हूँ…'],
  ['Sending the photo…', 'फ़ोटो भेज रहा हूँ…'],
  ['Sending the item…', 'आइटम भेज रहा हूँ…'],
  ['Sending the screenshot…', 'स्क्रीनशॉट भेज रहा हूँ…'],
  ['Sending the clip…', 'क्लिप भेज रहा हूँ…'],
  ['Sending the frame…', 'फ़्रेम भेज रहा हूँ…'],
  ['Sending the file…', 'फ़ाइल भेज रहा हूँ…'],
  ['Sending the PDF…', 'PDF भेज रहा हूँ…'],
  [/Taking (\d+) screenshots…/g, '$1 स्क्रीनशॉट ले रहा हूँ…'],
  ['Taking a screenshot…', 'स्क्रीनशॉट ले रहा हूँ…'],
  [/Grabbing (\d+) frames…/g, '$1 फ़्रेम निकाल रहा हूँ…'],
  [/Grabbing ([\d:.]+)…/g, '$1 का फ़्रेम निकाल रहा हूँ…'],
  [/Cutting ([^…\n]+)…/g, '$1 काट रहा हूँ…'],
  [/Joining (\d+) photos…/g, '$1 फ़ोटो जोड़ रहा हूँ…'],
  ['Sending the grid…', 'कोलाज भेज रहा हूँ…'],
  ['Making the GIF…', 'GIF बना रहा हूँ…'],
  ['Sending the GIF…', 'GIF भेज रहा हूँ…'],
  ['Getting the profile picture…', 'प्रोफ़ाइल फ़ोटो ला रहा हूँ…'],
  ['Sending the profile picture…', 'प्रोफ़ाइल फ़ोटो भेज रहा हूँ…'],
  ['That X account doesn’t exist, or it’s suspended.', 'वह X अकाउंट मौजूद नहीं है, या सस्पेंड है।'],
  ["Couldn't get that profile picture. Try again in a minute.", 'वह प्रोफ़ाइल फ़ोटो नहीं मिल पाई। एक मिनट बाद फिर कोशिश करें।'],
  ['Getting the cover…', 'कवर ला रहा हूँ…'],
  ['Sending the cover…', 'कवर भेज रहा हूँ…'],
  ['Getting the original files…', 'ओरिजिनल फ़ाइलें ला रहा हूँ…'],
  [/Making the PDF \((\d+) pages?\)…/g, 'PDF बना रहा हूँ ($1 पेज)…'],

  // ---- buttons ----
  [/📸 Get (\d+) screenshots/g, '📸 $1 स्क्रीनशॉट'],
  [/(📸 #\d+:) (\d+) screenshots/g, '$1 $2 स्क्रीनशॉट'],
  [/(📸(?: #\d+:)?) 1 screenshot/g, '$1 1 स्क्रीनशॉट'],
  [/(📸(?: #\d+:)?) all (\d+)/g, '$1 सभी $2'],
  ['✖️ Cancel', '✖️ रद्द करें'],
  ['📋 Copy link', '📋 लिंक कॉपी करें'],
  ['➕ Add to my pack', '➕ मेरे पैक में जोड़ें'],

  // ---- captions ----
  [/>Open on ([^<]+)</g, '>$1 पर खोलें<'],

  // ---- errors and notes ----
  ['🔇 Instagram sent this video without sound', '🔇 Instagram ने यह वीडियो बिना आवाज़ के भेजा'],
  [/You’ve reached today’s limit of (\d+) downloads\. It resets at midnight; links someone already downloaded still work\./g, 'आज की $1 डाउनलोड की सीमा पूरी हो गई। यह आधी रात को रीसेट होगी; जो लिंक पहले कोई डाउनलोड कर चुका है, वे अब भी चलेंगे।'],
  ['⏸ Stories and highlights are turned off for now. Reels, posts and carousels still work, so send one of those.', '⏸ स्टोरी और हाइलाइट अभी बंद हैं। रील, पोस्ट और कैरोसेल चल रहे हैं, उनमें से कुछ भेजिए।'],
  ['This command is only for the bot’s owner.', 'यह कमांड सिर्फ़ बॉट के मालिक के लिए है।'],
  ['Reddit downloads are only available to the bot’s owner.', 'Reddit डाउनलोड सिर्फ़ बॉट के मालिक के लिए हैं।'],
  ['Screenshots are only for the bot’s owner.', 'स्क्रीनशॉट सिर्फ़ बॉट के मालिक के लिए हैं।'],
  [
    "Instagram didn't return this post. It may be private or deleted, the link may be wrong, or Instagram wants a login. If it opens fine in a logged-out browser, try again in a minute.",
    'Instagram ने यह पोस्ट नहीं दी। शायद यह प्राइवेट है या डिलीट हो चुकी है, लिंक ग़लत है, या Instagram लॉगिन माँग रहा है। अगर यह बिना लॉगिन के ब्राउज़र में खुलती है, तो एक मिनट बाद फिर कोशिश करें।',
  ],
  [
    'Instagram only shows this post to logged-in accounts (it’s age-restricted or marked sensitive), so I can’t download it.',
    'Instagram यह पोस्ट सिर्फ़ लॉगिन किए अकाउंट को दिखाता है (उम्र-प्रतिबंधित या सेंसिटिव है), इसलिए मैं इसे डाउनलोड नहीं कर सकता।',
  ],
  ["Couldn't get that. Check the link and try again.", 'यह नहीं मिल पाया। लिंक जाँचकर फिर कोशिश करें।'],
  ['Something went wrong on my side. Try again in a bit.', 'मेरी तरफ़ से कुछ गड़बड़ हो गई। थोड़ी देर बाद फिर कोशिश करें।'],
  [/(\S+) took too long to respond\. Try again in a bit\./g, '$1 ने जवाब देने में बहुत देर लगाई। थोड़ी देर बाद फिर कोशिश करें।'],
  ["Couldn't grab screenshots from that video. Try again, or try another video.", 'उस वीडियो से स्क्रीनशॉट नहीं निकल पाए। फिर कोशिश करें, या कोई दूसरा वीडियो आज़माएँ।'],
  ['That post has nothing to download.', 'उस पोस्ट में डाउनलोड करने लायक कुछ नहीं है।'],
  ["That story isn't there anymore. Stories disappear after 24 hours.", 'वह स्टोरी अब नहीं है। स्टोरी 24 घंटे बाद हट जाती हैं।'],
  ["I couldn't open that share link. Open it in a browser and send me the instagram.com link it lands on.", 'वह शेयर लिंक नहीं खुला। उसे ब्राउज़र में खोलें और जो instagram.com लिंक खुले, वह मुझे भेजें।'],
  [
    "Facebook didn't return this. It may be private, deleted or only visible to logged-in users, or Facebook changed something. If it opens in a logged-out browser, try again in a minute.",
    'Facebook ने यह नहीं दिया। शायद यह प्राइवेट है, डिलीट हो चुका है या सिर्फ़ लॉगिन वालों को दिखता है, या Facebook ने कुछ बदला है। अगर यह बिना लॉगिन के ब्राउज़र में खुलता है, तो एक मिनट बाद फिर कोशिश करें।',
  ],
  ["I couldn't find a video behind that Facebook link. Open it in a browser and send me the link of the video it shows.", 'उस Facebook लिंक में मुझे वीडियो नहीं मिला। उसे ब्राउज़र में खोलें और जो वीडियो दिखे, उसका लिंक मुझे भेजें।'],
  ['That X post doesn’t exist anymore, or its account is protected (private).', 'वह X पोस्ट अब नहीं है, या उसका अकाउंट प्रोटेक्टेड (प्राइवेट) है।'],
  ['X hides that post from logged-out visitors (it’s marked as sensitive or age-restricted), so I can’t download it.', 'X यह पोस्ट बिना लॉगिन वालों से छिपाता है (सेंसिटिव या उम्र-प्रतिबंधित है), इसलिए मैं इसे डाउनलोड नहीं कर सकता।'],
  ['X is limiting requests right now. Try again in a few minutes.', 'X अभी रिक्वेस्ट सीमित कर रहा है। कुछ मिनट बाद फिर कोशिश करें।'],
  ['That X post has no photos, GIFs or videos.', 'उस X पोस्ट में कोई फ़ोटो, GIF या वीडियो नहीं है।'],
  ["X didn't return this post. It may be deleted or private, or X changed something. Try again in a minute.", 'X ने यह पोस्ट नहीं दी। शायद यह डिलीट या प्राइवेट है, या X ने कुछ बदला है। एक मिनट बाद फिर कोशिश करें।'],
  ['That Threads post doesn’t exist anymore, or its account is private.', 'वह Threads पोस्ट अब नहीं है, या उसका अकाउंट प्राइवेट है।'],
  ['Threads is limiting requests right now. Try again in a few minutes.', 'Threads अभी रिक्वेस्ट सीमित कर रहा है। कुछ मिनट बाद फिर कोशिश करें।'],
  ['That Threads post has no photos or videos.', 'उस Threads पोस्ट में कोई फ़ोटो या वीडियो नहीं है।'],
  ["Threads didn't return this post. It may be deleted or private. Try again in a minute.", 'Threads ने यह पोस्ट नहीं दी। शायद यह डिलीट या प्राइवेट है। एक मिनट बाद फिर कोशिश करें।'],
  ['That snap isn’t in their story anymore (stories disappear after 24 hours). Send their profile link for what’s there now.', 'वह स्नैप अब उनकी स्टोरी में नहीं है (स्टोरी 24 घंटे बाद हट जाती हैं)। अभी जो है उसके लिए उनकी प्रोफ़ाइल का लिंक भेजें।'],
  ['This Spotlight video is only available inside the Snapchat app (it doesn’t open on the web), so I can’t download it.', 'यह स्पॉटलाइट वीडियो सिर्फ़ Snapchat ऐप में खुलता है (वेब पर नहीं), इसलिए मैं इसे डाउनलोड नहीं कर सकता।'],
  ['That Snapchat account has no public story right now. Stories disappear after 24 hours.', 'उस Snapchat अकाउंट की अभी कोई पब्लिक स्टोरी नहीं है। स्टोरी 24 घंटे बाद हट जाती हैं।'],
  ['That Reddit post has no photo, GIF or video (or it was deleted).', 'उस Reddit पोस्ट में कोई फ़ोटो, GIF या वीडियो नहीं है (या वह डिलीट हो चुकी है)।'],
  ['Sorry, this bot is private.', 'माफ़ कीजिए, यह बॉट प्राइवेट है।'],

  // ---- /top ----
  [/🏆 <b>Top sharers this week<\/b> \(since Mon ([^)]+)\)/g, '🏆 <b>इस हफ़्ते सबसे ज़्यादा शेयर करने वाले</b> (सोमवार $1 से)'],
  [/: (\d+) links?$/gm, ': $1 लिंक'],
  ['No links shared yet this week.', 'इस हफ़्ते अभी तक कोई लिंक शेयर नहीं हुआ।'],
  [/^Total: (\d+)$/gm, 'कुल: $1'],
  ['<i>Counts reset when I go to sleep.</i>', '<i>मेरे सोने पर गिनती रीसेट हो जाती है।</i>'],
  ['🏆 /top works in groups: it shows who shared the most links there this week.', '🏆 /top ग्रुप में चलता है: बताता है कि वहाँ इस हफ़्ते सबसे ज़्यादा लिंक किसने शेयर किए।'],
  ['Couldn’t read this week’s numbers right now. Try again in a minute.', 'अभी इस हफ़्ते की गिनती नहीं पढ़ पाया। एक मिनट बाद फिर कोशिश करें।'],

  // ---- /lang ----
  ['🌐 Choose my language for this chat:', '🌐 इस चैट के लिए मेरी भाषा चुनें:'],
];

const TABLES = { hi: HI };

/** `text` in `lang` (rules applied in order); unchanged for English or unknown languages. */
export function translate(text, lang) {
  const rules = TABLES[lang];
  if (!rules || typeof text !== 'string' || !text) return text;
  let out = text;
  for (const [from, to] of rules) out = typeof from === 'string' ? out.split(from).join(to) : out.replace(from, to);
  return out;
}

// ---------- per-chat choice ----------

const chosen = new Map(); // chat id -> language code ('en' is stored too, so it isn't reread)
const loading = new Map(); // chat id -> Promise

/** The chat's language, if loaded (sync, for the API transformer). */
export const langOf = (chatId) => chosen.get(String(chatId)) ?? 'en';

/** Loads the chat's language from the store once per instance lifetime. Never throws. */
export function loadLang(chatId) {
  const id = String(chatId);
  if (chosen.has(id)) return Promise.resolve();
  if (!loading.has(id)) {
    const redis = upstashPipeline(1500);
    loading.set(
      id,
      (redis ? redis([['GET', `lang:v1:${id}`]]).then(([value]) => value) : Promise.resolve(null))
        .then((value) => chosen.set(id, value in LANGUAGES ? value : 'en'))
        .catch((err) => console.warn(`language: read failed (${err?.message ?? err})`))
        .finally(() => loading.delete(id)),
    );
  }
  return loading.get(id);
}

/** Sets and stores the chat's language. Never throws. */
export async function setLang(chatId, lang) {
  const id = String(chatId);
  chosen.set(id, lang);
  try {
    const redis = upstashPipeline(1500);
    if (redis) await redis([lang === 'en' ? ['DEL', `lang:v1:${id}`] : ['SET', `lang:v1:${id}`, lang]]);
  } catch (err) {
    console.warn(`language: save failed (${err?.message ?? err})`);
  }
}

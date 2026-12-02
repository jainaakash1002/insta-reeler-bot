# Graph Report - src + yt-dlp-plugins

## Corpus Check
- Corpus: 15 files · ~32,375 words. AST-free extraction, no token cost.

## Summary
- 458 nodes · 1331 edges · 31 communities detected
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 0 edges (avg confidence: 0)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Bot Config & Access Control|Bot Config & Access Control]]
- [[_COMMUNITY_Download Cache|Download Cache]]
- [[_COMMUNITY_Captions Loader & Album Sending|Captions, Loader & Album Sending]]
- [[_COMMUNITY_Error Messages|Error Messages]]
- [[_COMMUNITY_start help chatid|/start, /help, /chatid]]
- [[_COMMUNITY_clip & Finding a Videos Post|/clip & Finding a Video's Post]]
- [[_COMMUNITY_frame|/frame]]
- [[_COMMUNITY_Covers (cover)|Covers (/cover)]]
- [[_COMMUNITY_file|/file]]
- [[_COMMUNITY_sticker & Sticker Packs|/sticker & Sticker Packs]]
- [[_COMMUNITY_pdf (Photos to PDF)|/pdf (Photos to PDF)]]
- [[_COMMUNITY_stats (Bandwidth & Activity)|/stats (Bandwidth & Activity)]]
- [[_COMMUNITY_Re-sending Photos & Videos|Re-sending Photos & Videos]]
- [[_COMMUNITY_Links to Downloads (Request Flow)|Links to Downloads (Request Flow)]]
- [[_COMMUNITY_Inline Mode|Inline Mode]]
- [[_COMMUNITY_Screenshot Buttons|Screenshot Buttons]]
- [[_COMMUNITY_Startup & Webhook Server|Startup & Webhook Server]]
- [[_COMMUNITY_Facebook|Facebook]]
- [[_COMMUNITY_file_id Cache (Upstash)|file_id Cache (Upstash)]]
- [[_COMMUNITY_ffmpeg (Frames Clips Stickers)|ffmpeg (Frames, Clips, Stickers)]]
- [[_COMMUNITY_Group leaderboard (top)|Group leaderboard (/top)]]
- [[_COMMUNITY_Language (lang)|Language (/lang)]]
- [[_COMMUNITY_Instagram Keys & yt-dlp|Instagram, Keys & yt-dlp]]
- [[_COMMUNITY_Daily download limit|Daily download limit]]
- [[_COMMUNITY_PDF Writer|PDF Writer]]
- [[_COMMUNITY_Reddit|Reddit]]
- [[_COMMUNITY_Snapchat|Snapchat]]
- [[_COMMUNITY_Threads|Threads]]
- [[_COMMUNITY_Upstash REST client|Upstash REST client]]
- [[_COMMUNITY_X (Twitter)|X (Twitter)]]
- [[_COMMUNITY_yt-dlp Instagram Plugin|yt-dlp Instagram Plugin]]

## God Nodes (most connected - your core abstractions)
1. `bot` - 33 edges  (src/bot.js:L82)
2. `sendMedia()` - 30 edges  (src/bot.js:L1638)
3. `describeError()` - 21 edges  (src/bot.js:L453)
4. `parseFacebookLink()` - 21 edges  (src/facebook.js:L270)
5. `bot.on('inline_query')` - 19 edges  (src/bot.js:L1857)
6. `deliver()` - 16 edges  (src/bot.js:L1719)
7. `bot.on('message:text')` - 15 edges  (src/bot.js:L1578)
8. `makePdf()` - 15 edges  (src/bot.js:L1243)
9. `buildCaption()` - 14 edges  (src/bot.js:L296)
10. `sendCover()` - 14 edges  (src/bot.js:L947)
11. `sendFrames()` - 14 edges  (src/bot.js:L877)
12. `parseSnapchatLink()` - 14 edges  (src/snapchat.js:L219)

## Hub Files (most connected modules)
1. `src/bot.js` - 1217 edges
2. `src/frames.js` - 173 edges
3. `src/facebook.js` - 172 edges
4. `src/instagram.js` - 164 edges
5. `src/reddit.js` - 160 edges
6. `src/snapchat.js` - 154 edges
7. `src/threads.js` - 127 edges
8. `src/fileIds.js` - 126 edges
9. `src/x.js` - 109 edges
10. `src/limits.js` - 61 edges
11. `src/groupStats.js` - 49 edges
12. `src/i18n.js` - 47 edges

## Telegram Handlers (entry points)
- `bot.command(['start', 'help'])` (L642) -> `deleteCommand()`, `helpText()`
- `bot.command('chatid')` (L648) -> `deleteCommand()`, `escapeHtml()`, `isOwner()`, `topicOf()`
- `bot.command(['clip', 'c'])` (L799) -> `mayScreenshot()`, `parseTime()`, `sendClip()`, `videoIn()`
- `bot.command(['frame', 'f'])` (L861) -> `parseTime()`, `sendFrames()`, `videoIn()`
- `bot.command('cover')` (L926) -> `sendCover()`, `videoIn()`
- `bot.command('file')` (L986) -> `isReddit()`, `mayUseReddit`, `postOfMessage()`, `sendFiles()`, `videoIn()`
- `bot.command('sticker')` (L1070) -> `imageIn()`, `sendSticker()`, `stickerEmoji()`
- `bot.callbackQuery(STICKER_PACK_DATA)` (L1107) -> `packName()`
- `bot.command('pdf')` (L1180) -> `makePdf()`, `ownerOfPost()`, `pdfFileName()`, `pdfPageOf()`, `postOfMessage()`, `schedulePdfAlbum()`
- `bot.on('message:document')` (L1287) -> `takeForPdf()`
- `bot.command('lang')` (L1423) -> `deleteCommand()`, `langOf()`, `setLang()`
- `bot.callbackQuery(LANG_DATA)` (L1435) -> `setLang()`
- `bot.command('top')` (L1446) -> `deleteCommand()`, `escapeHtml()`, `topSharers()`
- `bot.command('stats')` (L1465) -> `bandwidthLines()`, `cacheSize()`, `cacheStats()`, `deleteCommand()`, `escapeHtml()`, `formatMb()`, `isOwner()`, `resourceLines()`
- `bot.on(['message:photo', 'message:video'])` (L1509) -> `resendMedia()`, `takeForPdf()`, `topicOf()`
- `bot.on('message:text')` (L1578) -> `isReddit()`, `mayUseReddit`, `needsLogin()`, `parseFacebookLink()`, `parseInstagramLink()`, `parseRedditLink()`, `parseSnapchatLink()`, `parseThreadsLink()`, `parseXLink()`, `replyUnsupportedSite()`, `sendMedia()`
- `bot.on('inline_query')` (L1857) -> `buildCaption()`, `countLookup()`, `countUse()`, `getFileIds()`, `inlineNote()`, `isOwner()`, `isReddit()`, `mayUseReddit`, `needsLogin()`, `overLimit()`, `parseLink()`, `prepareInline()`, `siteName()`
- `bot.on('chosen_inline_result')` (L1914) -> `requestFor()`, `sendInline()`
- `bot.callbackQuery(SCREENSHOT_DATA)` (L1975) -> `isReddit()`, `mayScreenshot()`, `mayUseReddit`, `requestFor()`, `sendScreenshots()`
- `bot.callbackQuery(DISMISS_DATA)` (L1990) -> `mayScreenshot()`
- `bot.callbackQuery(new)` (L1998) -> `applyButtonCleanup()`, `mayScreenshot()`, `planButtonCleanup()`
- `bot.callbackQuery(CLOSE_DATA)` (L2006) -> (inline)
- `bot.on('callback_query:data')` (L2012) -> (inline)
- `bot.catch()` (L2058) -> (inline)

## External Dependencies (most imported)
- `node:fs` - 6 import sites
- `node:fs/promises` - 6 import sites
- `node:path` - 6 import sites
- `node:stream` - 4 import sites
- `node:stream/promises` - 4 import sites
- `node:os` - 3 import sites
- `node:child_process` - 2 import sites
- `node:crypto` - 2 import sites
- `node:https` - 2 import sites
- `node:util` - 2 import sites
- `grammy` - 1 import site
- `json` - 1 import site

## Surprising Connections (you probably didn't know these)
- `bot.callbackQuery(SCREENSHOT_DATA)` --calls--> `requestFor()`  [EXTRACTED]
  src/bot.js → src/instagram.js
- `bot.command('stats')` --calls--> `cacheStats()`  [EXTRACTED]
  src/bot.js → src/fileIds.js
- `bot.command('top')` --calls--> `topSharers()`  [EXTRACTED]
  src/bot.js → src/groupStats.js
- `bot.on('message:text')` --calls--> `parseFacebookLink()`  [EXTRACTED]
  src/bot.js → src/facebook.js
- `bot.on('message:text')` --calls--> `parseRedditLink()`  [EXTRACTED]
  src/bot.js → src/reddit.js
- `bot.on('message:text')` --calls--> `parseSnapchatLink()`  [EXTRACTED]
  src/bot.js → src/snapchat.js
- `bot.on('message:text')` --calls--> `parseThreadsLink()`  [EXTRACTED]
  src/bot.js → src/threads.js
- `bot.on('message:text')` --calls--> `parseXLink()`  [EXTRACTED]
  src/bot.js → src/x.js

## Layer Boundary Crossings
Edges that cross a boundary the conventions in CLAUDE.md discourage (site modules, instagram.js, frames.js and pdf.js
have no Telegram dependency; site modules don't import each other; subprocesses only in instagram.js/frames.js):
- none

## Communities

### Community 0 - "Bot Config & Access Control"
Cohesion: 0.06
Nodes (40): bot.js, bot, mayUseReddit, isOwner(), mayScreenshot(), UPLOAD_LIMIT, node:fs, node:fs/promises (+32 more)

### Community 1 - "Download Cache"
Cohesion: 0.4
Nodes (5): getMedia(), loadOrDownload(), pruneCache(), inFlight, INSTAGRAM_CONVERT_MAX_SECONDS

### Community 2 - "Captions, Loader & Album Sending"
Cohesion: 0.08
Nodes (22): buildCaption(), startLoader(), isReddit(), escapeHtml(), sendAlbums(), siteName(), siteOf(), screenshotKeyboard() (+14 more)

### Community 3 - "Error Messages"
Cohesion: 0.0
Nodes (1): describeError()

### Community 4 - "/start, /help, /chatid"
Cohesion: 0.33
Nodes (3): bot.command('chatid'), helpText(), bot.command(['start', 'help'])

### Community 5 - "/clip & Finding a Video's Post"
Cohesion: 0.1
Nodes (21): postOfMessage(), videoSource(), deleteCommand(), sendClip(), bot.command(['clip', 'c']), clipError(), keyOfBotVideo(), downloadFromTelegram() (+13 more)

### Community 6 - "/frame"
Cohesion: 0.5
Nodes (5): sendFrames(), bot.command(['frame', 'f']), FRAME_USAGE, FRAME_MAX, FRAME_TIME

### Community 7 - "Covers (/cover)"
Cohesion: 0.4
Nodes (5): sendCover(), bot.command('cover'), downloadCover(), COVER_HOSTS, COVER_USAGE

### Community 8 - "/file"
Cohesion: 0.67
Nodes (3): sendFiles(), bot.command('file'), FILE_USAGE

### Community 9 - "/sticker & Sticker Packs"
Cohesion: 0.25
Nodes (9): bot.command('sticker'), sendSticker(), bot.callbackQuery(STICKER_PACK_DATA), imageIn(), packName(), STICKER_EMOJI, STICKER_PACK_DATA, stickerEmoji() (+1 more)

### Community 10 - "/pdf (Photos to PDF)"
Cohesion: 0.19
Nodes (14): makePdf(), bot.command('pdf'), rememberAlbum(), schedulePdfAlbum(), takeForPdf(), pdfPageOf(), pdfAlbums, bot.on('message:document') (+6 more)

### Community 11 - "/stats (Bandwidth & Activity)"
Cohesion: 0.12
Nodes (20): bandwidthLines(), bot.command('stats'), bot.callbackQuery(LANG_DATA), bot.command('lang'), bot.command('top'), countDownload(), resourceLines(), formatMb() (+12 more)

### Community 12 - "Re-sending Photos & Videos"
Cohesion: 0.5
Nodes (4): bot.on(['message:photo', 'message:video']), resendMedia(), COLLECT_MS, pendingMedia

### Community 13 - "Links to Downloads (Request Flow)"
Cohesion: 0.17
Nodes (12): sendMedia(), deliver(), bot.on('message:text'), alertFailure(), archiveCopy(), replyUnsupportedSite(), ALERT_EVERY_MS, cachedMedia() (+4 more)

### Community 14 - "Inline Mode"
Cohesion: 0.25
Nodes (9): bot.on('inline_query'), prepareInline(), parseLink(), sendInline(), SHARE_RESOLVERS, bot.on('chosen_inline_result'), inlinePrep, INLINE_RESULT (+1 more)

### Community 15 - "Screenshot Buttons"
Cohesion: 0.05
Nodes (7): bot.callbackQuery(SCREENSHOT_DATA), sendScreenshots(), bot.callbackQuery(new), bot.callbackQuery(DISMISS_DATA), bot.callbackQuery(CLOSE_DATA), bot.catch(), bot.on('callback_query:data')

### Community 16 - "Startup & Webhook Server"
Cohesion: 0.33
Nodes (3): logStarted(), startWebhook(), WEBHOOK_URL

### Community 17 - "Facebook"
Cohesion: 0.12
Nodes (37): facebook.js, parseFacebookLink(), downloadImage(), readFacebookPhoto(), readFacebookPost(), resolveFacebookShareLink(), digits(), fetchPage() (+29 more)

### Community 18 - "file_id Cache (Upstash)"
Cohesion: 0.22
Nodes (22): fileIds.js, setFileIds(), getFileIds(), initFileIds(), cacheStats(), dropFileIds(), store, storeFailed() (+14 more)

### Community 19 - "ffmpeg (Frames, Clips, Stickers)"
Cohesion: 0.14
Nodes (33): frames.js, run, dropRepeats(), FFMPEG, makeSticker(), cutClip(), ensureH264(), extractFrames() (+25 more)

### Community 20 - "Group leaderboard (/top)"
Cohesion: 0.44
Nodes (10): groupStats.js, countShare(), topSharers(), failed(), keys(), mapOf(), weekStart(), lastErrorLog (+2 more)

### Community 21 - "Language (/lang)"
Cohesion: 0.36
Nodes (10): i18n.js, loadLang(), setLang(), LANGUAGES, chosen, langOf(), TABLES, translate() (+2 more)

### Community 22 - "Instagram, Keys & yt-dlp"
Cohesion: 0.15
Nodes (28): instagram.js, requestFor(), downloadMedia(), parseInstagramLink(), runYtdlp(), needsLogin(), downloadPostItems(), resolveShareLink() (+20 more)

### Community 23 - "Daily download limit"
Cohesion: 0.42
Nodes (11): limits.js, countUse(), DAILY_LIMIT, usedToday(), overLimit(), failed(), keyOf(), memory (+3 more)

### Community 24 - "PDF Writer"
Cohesion: 0.6
Nodes (6): buildPdf(), pdf.js, embeddable(), jpegInfo(), A4, MARGIN

### Community 25 - "Reddit"
Cohesion: 0.17
Nodes (30): reddit.js, parseRedditLink(), downloadRedditFile(), getJson(), resolveRedditShareLink(), accessToken(), postItems(), readRedditPost() (+22 more)

### Community 26 - "Snapchat"
Cohesion: 0.15
Nodes (30): snapchat.js, parseSnapchatLink(), readSnapchat(), resolveSnapchatShareLink(), spotlightFromProfile(), downloadFile(), downloadSnapchat(), fetchPage() (+22 more)

### Community 27 - "Threads"
Cohesion: 0.19
Nodes (25): threads.js, queryPost(), downloadThreadsPost(), parseThreadsLink(), downloadFile(), resolveThreadsShareLink(), threadsError(), BROWSER_UA (+17 more)

### Community 28 - "Upstash REST client"
Cohesion: 1.0
Nodes (2): upstashPipeline(), upstash.js

### Community 29 - "X (Twitter)"
Cohesion: 0.2
Nodes (22): x.js, parseXLink(), downloadXPost(), downloadFile(), fetchPost(), resolveXShareLink(), pickUrl(), readPost() (+14 more)

### Community 30 - "yt-dlp Instagram Plugin"
Cohesion: 0.33
Nodes (9): instagram_photos.py, _add_photo_format(), _embedded_reels(), _InstagramStoryPhotosIE, _find_keys(), _InstagramPhotosIE, json, re (+1 more)

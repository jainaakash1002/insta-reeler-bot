# insta-reel-bot

A Telegram bot. Send it an Instagram link and it replies in the chat with what's in it, with a short caption: the account (tap it to open the profile) and an **Open on Instagram** link to the post or story:

| You send | You get |
| --- | --- |
| Reel or video post | The video, playable in Telegram |
| Photo post | The photo |
| Carousel | All of its photos and videos, as albums of up to 10 |
| Story (`instagram.com/stories/user/123…`) | That story |
| A user's stories (`instagram.com/stories/user/`) | All of their current stories |
| Highlight | The whole highlight, or just the item you shared |
| Share link (`instagram.com/share/…`) | Whatever it points to |
| Facebook video or reel (`facebook.com/watch/?v=…`, `/reel/…`, `/<page>/videos/…`) | The video (at most 720p, converted to H.264 if needed so it plays on iPhones) |
| Facebook post (`/<page>/posts/…`, `story.php?…`, including `pfbid…` links) | All its photos and videos, as albums |
| Facebook photo (`photo.php?fbid=…`) | The photo |
| Facebook short or share link (`fb.watch/…`, `facebook.com/share/…`) | The video it points to |
| Snapchat Spotlight (`snapchat.com/spotlight/…`, `/@user/spotlight/…`) | The video |
| Snapchat profile (`snapchat.com/@user`, `/add/user`) | That user's current public story, all snaps |
| Snapchat highlight (`snapchat.com/@user/highlight/…`) | The whole highlight |
| X (Twitter) post (`x.com/<user>/status/…`, `twitter.com/…`, `t.co/…` links) | Its photos (full size), video or GIF (as a video), as albums |
| Threads post (`threads.com/@<user>/post/…`, `threads.net/…`, `/t/…`, `/share/…` links) | Its photos and videos, as albums |
| Reddit post (`reddit.com/r/…/comments/…`, `redd.it/…`, `v.redd.it/…`, the app's `/s/…` share links) | Its video (with sound), image, GIF (as a video) or whole gallery |

Every video gets a **📸 Get N screenshots** button (N evenly spaced full-resolution frames as an album). Story and highlight videos also get **📸 1 screenshot** (one frame from the middle). Repeated frames are left out, so a "video" that is really a still picture, like a photo story with music, gives one screenshot. After **📸 1 screenshot** the message with the buttons is deleted; after the other button the buttons are removed.

Reply to any video with **`/clip 0:05-0:15`** (short: `/c 0:05-0:15`; also `5-15`, `1:05 1:20`) to get just that part, cut to the frame; at most 60 seconds. It works on videos the bot sent and on videos you send it (up to 20 MB, Telegram's download limit for bots). Same access as the screenshot buttons.

Reply to a video with **`/frame 0:12`** (short: `/f 0:12`) to get the picture at that exact moment, or several at once (`/frame 0:12 0:15 0:31`, up to 10). Add `file` (`/frame 0:12 file`) to get them as files, uncompressed by Telegram. Just `/frame` (with no time) sends `SCREENSHOT_COUNT` screenshots spread across the video instead. Open to everyone who may use the bot.

Reply to a photo, video or album the bot sent with **`/file`** to get the original files as documents, without Telegram's compression (`/file 3` for only item 3). Open to everyone who may use the bot.

**Photos → PDF:** reply to a photo or an album with **`/pdf`** (or `/pdf Notes` to name it `Notes.pdf`), or send an album with `/pdf` as its caption. You get one PDF with an A4 page per photo. Works on albums you sent the bot and on downloaded posts; a downloaded post's PDF is named after its account (e.g. `natgeo.pdf`) unless you give a name. Open to everyone who may use the bot.

**Faster repeats (file_id cache):** a post the bot already sent comes back instantly, with no download and no bandwidth, because Telegram reuses its own copy. With an [Upstash](https://upstash.com) Redis database (free plan), the cache survives restarts: create a database, then set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (from its REST API section) in the host's environment. Without them, it lives in memory. `FILE_CACHE=off` turns the cache off; `FILE_CACHE_TTL_HOURS` (default 72) sets how long entries live.

**Inline mode:** in any chat, type `@Aj_reeler_bot <link>` and tap the result. A “⏳ Downloading…” message is sent and turns into the video or photo a few seconds later (for a post with several items, the first one). Links the bot sent recently show up at once. Turn it on once in @BotFather: `/setinline` (any placeholder text, e.g. “Paste a link”) and `/setinlinefeedback` → 100%.

**Grids:** reply to an album the bot sent (e.g. a carousel) with **`/grid`** to get all its photos joined into one collage image (`/grid file` for full quality).

**GIFs:** reply to a video with **`/gif`** to get its first 15 seconds as a silent, looping GIF, or **`/gif 0:05-0:12`** for that part (up to 15 seconds). Easy to forward.

**Profile pictures:** send an X (Twitter) profile link, e.g. `x.com/NASA`, to get the account's full-size profile picture. Instagram and Threads hide profiles from logged-out visitors, so they aren't supported.

**Covers:** reply to a video with **`/cover`** to get its cover image at full size (`/cover file` sends it uncompressed). Instagram and Facebook posts give their real cover; for other videos it's the first frame.

**Language:** **`/lang hi`** switches the bot's messages, buttons and captions to Hindi in that chat (`/lang en` switches back; `/lang` alone shows buttons). In a group the choice applies to everyone there.

**Daily limit:** everyone except owners gets up to `DAILY_LIMIT` (default 30) new downloads a day, to stay within Render's 5 GB of monthly traffic. Links the bot already sent recently come from Telegram's copy and don't count. Set `DAILY_LIMIT=0` to turn it off.

**Group leaderboard:** in a group, **`/top`** shows who shared the most links there this week (since Monday, UTC), top 10. Counts are kept in Upstash when it's set up, else they reset when the bot sleeps.

After any command works (`/start`, `/help`, `/stats`, `/top`, `/lang`, `/chatid`, `/clip`, `/frame`, `/gif`, `/cover`, `/file`, `/sticker`, `/pdf`, `/grid`), the bot deletes your command message to keep the chat clean. Every text message from the bot has a ✖️ button that deletes it in one tap. If a download fails (e.g. an age-restricted post), the error has a 📋 Copy link button, so your link message is removed and you can still copy the link to open it elsewhere. When a post has several videos, each video's screenshot row has its own ✖️ (removes just that row), and the last ✖️ Cancel removes them all. Frames come without a caption, and clips without the times.

Reply to a photo with **`/sticker`** (or `/sticker 😂` to choose the emoji) to get it as a Telegram sticker; send a PNG with a transparent background as a file to keep the transparency. **➕ Add to my pack** under the sticker adds it to your own pack (created the first time, at `t.me/addstickers/u<your id>_by_<bot>`). Open to everyone who may use the bot.

Once everything from a link has been sent, the bot deletes your message with the link to keep the chat clean. If something went wrong, the link stays.

**Any photo or video you send or forward to the bot** comes back on its own: same file, no caption, no "Forwarded from" line. Several sent or forwarded together come back as one album (up to 10 per album). Once the copies are sent, the bot deletes the originals you sent or forwarded.

**Facebook:** public videos, reels, posts and photos, no login. Photos are read straight from Facebook's page, since yt-dlp only downloads videos. Logged out, Facebook shows only some photos of a big post, so the bot says when some are missing. The caption shows the page's name (tap it to open the page) and an **Open on Facebook** link.

**Snapchat:** public Spotlight videos, stories and highlights, no login. The bot reads snapchat.com's public pages (yt-dlp's Snapchat support is broken). Text and stickers drawn on a snap aren't included. Private snaps and friends' stories never appear on the web, so they can't be downloaded.

**X (Twitter):** public posts, no login. The bot reads X's public embed API, the one that shows posts embedded on other websites. For a video it picks the best quality that fits Telegram's 50 MB limit. A post with no media of its own gets its quoted post's media. The caption shows `Name (@user)` and an **Open on X** link.

**Threads:** public posts, no login. yt-dlp can't read Threads, so the bot asks Threads for the post the same way its website does (logged out). When Threads updates its site this can stop working until the bot is updated; Threads links then get *"Threads changed how its website loads posts"* and everything else keeps working. Text-only posts have nothing to download.

**Reddit** needs a logged-in Reddit account's cookies (see [Reddit](#reddit)). The caption shows `u/<author> in r/<subreddit>` and an **Open on Reddit** link.

**Stories and highlights need an Instagram login** (see [Stories and highlights](#stories-and-highlights)). Reels and posts work without one.

It's written in Node with [grammY](https://grammy.dev). [yt-dlp](https://github.com/yt-dlp/yt-dlp) downloads from Instagram, with a small plugin in `yt-dlp-plugins/` that adds photos (yt-dlp on its own only downloads videos) and works around Instagram's broken stories API. ffmpeg grabs the frames.

## Setup

1. **Install the tools** (once):
   ```sh
   brew install yt-dlp ffmpeg
   ```
   If yt-dlp is already installed, update it (`brew upgrade yt-dlp`): the bot needs a recent version.
2. **Create the bot in Telegram**: message [@BotFather](https://t.me/BotFather), send `/newbot`, choose a name and a username, and copy the token it gives you.
3. **Configure**:
   ```sh
   cp .env.example .env
   # paste the token after BOT_TOKEN=
   ```
4. **Run**:
   ```sh
   npm install
   npm start
   ```
5. In Telegram, open your bot, send `/start`, then paste an Instagram link.

### Make it private (recommended)

Out of the box, anyone who finds your bot can use it, and every download runs on your machine. To lock it down, send `/start` to the bot, copy the user ID it shows you, and put it in `.env`:

```
ALLOWED_USER_IDS=123456789
```

Separate several IDs with commas. Restart the bot after changing `.env`.

## Settings (`.env`)

| Variable | Default | What it does |
| --- | --- | --- |
| `BOT_TOKEN` | — | **Required.** Token from @BotFather. |
| `ALLOWED_USER_IDS` | empty (everyone) | Comma-separated Telegram user IDs allowed to use the bot. |
| `SCREENSHOT_COUNT` | `6` | Frames sent per screenshot request (1–10, the max for a Telegram album). |
| `IG_COOKIES_FROM_BROWSER` | — | `chrome`, `firefox`, `brave`, `edge` or `safari`. Uses that browser's Instagram login. Needed for stories and highlights. |
| `IG_COOKIES_FILE` | — | Path to a `cookies.txt` exported from a browser logged into Instagram. |
| `OWNER_USER_IDS` | empty (everyone) | Comma-separated Telegram user IDs of the bot's owner(s). Only they may download Reddit links (they go through your Reddit account; others get *"Reddit downloads are only available to the bot's owner."*) and use `/chatid`, and their downloads aren't copied to `ARCHIVE_CHAT_ID`. Old name: `REDDIT_USER_IDS`, still read when this isn't set. |
| `ARCHIVE_CHAT_ID` | empty (off) | A chat id (e.g. your private group: add the bot, send `/chatid@<bot username>` there) that gets a copy of everything other users download, after a line naming the user. Users in `OWNER_USER_IDS` aren’t copied. Failed downloads (other than deleted posts, expired stories and the like) are reported there too, as “⚠️ Download failed” with the error, at most once per site every 10 minutes. |
| `ARCHIVE_TOPIC_ID` | empty (General) | If the archive group has topics: the topic the copies go to. Send `/chatid@<bot username>` inside that topic; it shows the topic's id too. |
| `RENDER_API_KEY` | empty (off) | For **`/stats`** (owner only): this month's outbound bandwidth against Render's free 5 GB, the last 7 days and an end-of-month estimate, read from Render's metrics API. Render sets `RENDER_SERVICE_ID` itself. Optional: `BANDWIDTH_LIMIT_GB` (default 5), `STATS_TIMEZONE` (default UTC, e.g. `Asia/Kolkata`). |
| `SCREENSHOT_USER_IDS` | same as `OWNER_USER_IDS` | Comma-separated Telegram user IDs who get the screenshot buttons. Others get none, and their taps on someone else's are refused. `all`: everyone, even when Reddit is limited. |
| `REDDIT_COOKIES_FILE` | — | Path to a `cookies.txt` from a browser logged into Reddit. Needed for Reddit links (see [Reddit](#reddit)). |
| `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET` | — | An old Reddit API key, if you have one (Reddit no longer issues them). |
| `WEBHOOK_URL` | empty (polling) | The bot's public `https://` address on a host like Render. Telegram then sends messages to it. See [Hosting on Render](#hosting-on-render). |
| `FFMPEG_JOBS` | `4`, or `1` under 1 GB of memory | How many ffmpeg processes make screenshots at once. Small hosts (Render's free 512 MB) run one at a time, detected automatically. |
| `PORT` | `3000` | Port for webhook mode. Render sets it itself. |
| `YTDLP_PATH`, `FFMPEG_PATH`, `FFPROBE_PATH` | on `PATH` | Only if the tools are installed somewhere unusual. |

## Hosting on Render

The repo has a `Dockerfile` (Node 22, ffmpeg, the latest yt-dlp). Two ways to run it on [Render](https://render.com):

**Free: Web Service + webhook.** A free Web Service sleeps after 15 minutes without web traffic, so the bot runs in webhook mode: Telegram sends each message to the service, which wakes it. The first message after a quiet spell takes 30–60 s; Telegram retries until the service is up, so nothing is lost.
1. **New + → Web Service**, pick this repo, Language **Docker**, branch `main`, instance type **Free**.
2. Environment variables: `BOT_TOKEN`, `ALLOWED_USER_IDS` (recommended), and `WEBHOOK_URL` = the service's address shown at the top of its page, e.g. `https://insta-reel-bot.onrender.com` (no path). Set `WEBHOOK_URL` after the first deploy if the address isn't known yet; saving it redeploys.
3. **Health Check Path**: `/` (anything other than `/telegram` answers `ok`).
4. The log should say `@<bot> is running (webhook, port 10000)`.

Free instances have 0.1 CPU, so H.264 conversion and screenshots are slow, and the 750 free hours a month are shared by all free services in the workspace (webhook mode only uses them while the bot is awake).

**Always on: Background Worker** (Starter, $7/month). Same settings, but no `WEBHOOK_URL`: the bot polls and answers instantly.

Only one copy of the bot can run per token. Running `npm start` locally switches the bot to polling and removes the webhook; afterwards, restart the Render service (**Manual Deploy → Restart service**) to set it again. To update yt-dlp, use **Manual Deploy → Clear build cache & deploy**. Instagram rate-limits server IPs more than home connections, so Instagram links may fail there while the other sites work.

## Stories and highlights

Instagram only shows stories and highlights to logged-in users, so the bot needs an Instagram login for them. Until one is set up, it replies with instructions instead.

1. Log in to Instagram in a browser on the machine that runs the bot. Use a secondary account, because automated downloads can get an account flagged.
2. Put that browser in `.env`, for example `IG_COOKIES_FROM_BROWSER=chrome` (or `edge`, `"chrome:Profile 2"`, …), and restart the bot.

**Or give the bot its own login with a cookies file.** This lets you log in and out of the account anywhere else without breaking the bot, and it also works on a server:

1. Install the **Get cookies.txt LOCALLY** extension (by kairi003, from the Chrome Web Store; it works in Edge too) and allow it in Incognito/InPrivate windows.
2. In an Incognito/InPrivate window, log in to the account on instagram.com, click the extension and choose **Export** (Netscape format). Don't use *Export All Cookies*.
3. Close the window **without logging out**, move the file to `cookies.txt` in this folder (it's git-ignored), and set `IG_COOKIES_FILE=/full/path/to/cookies.txt` in `.env`.

The login lasts until it expires (about a year), you change the password, you log out of all sessions, or Instagram flags the account. Then export a new file.

Stories of private accounts only work if that account follows them. Stories disappear after 24 hours, so old story links stop working.

## Reddit

Reddit blocks anonymous requests for post data from most networks (HTTP 403), and it stopped handing out API keys in November 2026. So the bot reads Reddit **as a logged-in account**, using that account's cookies:

1. Log in to Reddit in a browser with a **spare account** (Reddit can ban accounts used for automated downloads).
2. With the **Get cookies.txt LOCALLY** extension, open reddit.com and choose **Export** (Netscape format, this site only).
3. Save the file as `cookies-reddit.txt` in this folder (git-ignored, like every `cookies*.txt`) and set `REDDIT_COOKIES_FILE=/full/path/to/cookies-reddit.txt` in `.env`. On Render, upload it under **Environment → Secret Files** as `cookies-reddit.txt` and set `REDDIT_COOKIES_FILE=/etc/secrets/cookies-reddit.txt`.

The bot only reads posts; it never posts, votes or comments. To keep other people's links off your account, set `OWNER_USER_IDS` to your Telegram user ID. The login lasts until the cookies expire or the account logs out of all sessions; Reddit links then get *"The bot's Reddit login has expired"*, and you export a new file (the bot rereads it without a restart). Links to other sites (YouTube, …) and text posts have nothing to download.

If you have an old API key (a "script" app), `REDDIT_CLIENT_ID` and `REDDIT_CLIENT_SECRET` still work and take precedence.

## When Instagram refuses downloads

Public reels usually download without logging in. Instagram rate-limits anonymous requests, though, so after heavy use (or from a server IP) you may see *"Instagram didn't return this post"*. In that case:

1. **Update yt-dlp first.** Instagram changes often and yt-dlp keeps up: `brew upgrade yt-dlp`
2. **Give it a login.** Set `IG_COOKIES_FROM_BROWSER=chrome` (or another browser) in `.env`. Use a secondary Instagram account, because automated downloads can get an account flagged. On macOS, Chrome asks for Keychain access the first time. Safari needs Full Disk Access for your terminal.

Private posts only work if the account whose cookies you use can see them.

## Limits

- **Profile links, audio pages and other Instagram pages aren't supported.** Send a link to a reel, post, story or highlight.
- **50 MB per video and 10 MB per photo**, the Bot API's upload limits. Reels are almost always well under them. If an item isn't, the bot says so, sends the rest and still offers screenshots.
- **Facebook: public content only.** Profiles, groups and private posts aren't supported. A big post may come back with a few photos missing, because Facebook hides them from logged-out visitors. `fb.watch/…` and `facebook.com/share/…` links depend on Facebook redirecting them to the video; if one fails, open it in a browser and send the link of the video it shows.
- **X: public posts only.** Protected accounts, deleted posts and posts X marks as sensitive (hidden from logged-out visitors) can't be downloaded. Heavy use can get rate-limited by X for a few minutes.
- **Reddit: only media hosted on Reddit** (v.redd.it, i.redd.it, galleries). Posts linking to YouTube, Imgur pages and other sites aren't supported, except GIFs Reddit has converted itself.
- **Share links (`/share/…`) depend on Instagram redirecting them.** If one fails, open it in a browser and send the `instagram.com/…` link it lands on.
- **Photos are the largest size Instagram offers** to whoever downloads them, which is sometimes smaller without a login.
- **It runs only while `npm start` is running.** To keep it up around the clock, run it on a server (any Linux box with Node 22+, yt-dlp and ffmpeg) or under `pm2`.
- Downloads are cached in your system temp folder for an hour, so the screenshot button doesn't download them again. (This also means a user's stories are an hour old at most when you ask again.)

Only download content you have the right to use.

## Files

```
src/bot.js        Telegram handlers, caching, captions, albums
src/instagram.js  Instagram link parsing, share links, yt-dlp download (all sites)
src/facebook.js   Facebook link parsing, post and photo pages
src/reddit.js     Reddit link parsing, API access, post media
src/snapchat.js   Snapchat link parsing, Spotlight/story/highlight pages
src/x.js          X (Twitter) link parsing, embed API, photo/video download
src/threads.js    Threads link parsing, the website's post query, photo/video download
src/frames.js     ffmpeg screenshot extraction, H.264 conversion
yt-dlp-plugins/   yt-dlp plugin: Instagram photos + stories fix
```

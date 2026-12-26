# Yinglish

Practice English listening with YouTube videos. Search or paste a link, set a goal of 1–200 phrases, then replay each clip and fill in a randomly hidden word. Each exercise samples across the video in chronological order. Punctuation and capitalization are ignored. You can retry or reveal a word without earning a point.

## Run locally

Use Node.js 24 and run `npm ci` followed by `npm start`. Open http://127.0.0.1:4173.

## Tests

Run `npx playwright install chromium` and `npm test`. Set the environment variable `LIVE=1` to include real YouTube search and caption requests. Set `BROWSER_CHANNEL=msedge` to use installed Microsoft Edge instead of Chromium.

## Hosting

Deploy the repository root to Vercel. Static files live in docs and the Node function in api/youtube.js serves search and captions. GitHub Pages alone cannot run the function.

Search terms and video IDs are sent to the server and YouTube. There is no account or database. Search and English caption retrieval use unofficial libraries and can fail when YouTube changes its responses or blocks hosting providers. Videos must allow embedded playback. If captions fail, paste the video link and a timestamped transcript using the transcript panel.

Example input

    0:03 Welcome to the show.
    0:06 What are we learning today?

[Open Yinglish](https://yinglish-rex4ie.vercel.app). The three featured US presidential speeches include saved timed captions. Captions may contain transcription errors. YouTube has rate-limited automatic caption requests on Vercel during testing. Local requests succeeded.

Vercel also runs api/captions.py using yt-dlp for English subtitles. It fetches timestamped JSON3 captions without downloading video or audio. The browser caches successful responses for one hour. The Node endpoint remains the fallback and handles local development.

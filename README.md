# yt-transcript

CLI tool that fetches YouTube video transcripts and saves them as clean, readable Markdown files.

## How it works

Given a YouTube URL or video ID, the tool:

1. Fetches the video's transcript using the `youtube-transcript` library
2. Pulls video metadata (title, channel) via YouTube's oEmbed API
3. Groups transcript segments into paragraphs based on 30-second gaps
4. Writes a formatted Markdown file to the `transcripts/` directory

## Usage

```bash
node yt-transcript.mjs <youtube-url-or-id>
```

Accepts any standard YouTube URL format or a bare 11-character video ID:

```bash
# Full URL
node yt-transcript.mjs "https://www.youtube.com/watch?v=dQw4w9WgXcQ"

# Short URL
node yt-transcript.mjs "https://youtu.be/dQw4w9WgXcQ"

# Video ID only
node yt-transcript.mjs dQw4w9WgXcQ
```

Output files are saved to `transcripts/<slugified-title>.md`.

## Output format

Each transcript file includes:

- Video title, channel name, and a link back to the video
- Timestamped paragraphs grouped by natural pauses in speech

## Setup

```bash
npm install
```

Requires Node.js 18+ (uses native `fetch`).

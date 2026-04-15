#!/usr/bin/env node

/**
 * YouTube Transcript to Markdown
 *
 * Usage:
 *   node yt-transcript.mjs <youtube-url-or-id>
 *
 * Outputs a clean .md file in the current directory named after the video title.
 */

import { fetchTranscript } from './node_modules/youtube-transcript/dist/youtube-transcript.esm.js';
import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTDIR = join(__dirname, 'transcripts');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function extractVideoId(input) {
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;
  const match = input.match(
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/i
  );
  if (match) return match[1];
  throw new Error(`Could not extract a video ID from: ${input}`);
}

async function fetchTitle(videoId) {
  const res = await fetch(
    `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`
  );
  if (!res.ok) throw new Error(`Failed to fetch video metadata (HTTP ${res.status})`);
  const data = await res.json();
  return { title: data.title, author: data.author_name };
}

function formatTimestamp(ms) {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/['']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function buildParagraphs(transcript, gapMs = 30000) {
  const paragraphs = [];
  let buf = [];
  let start = transcript[0]?.offset || 0;

  for (const entry of transcript) {
    if (entry.offset - start > gapMs && buf.length) {
      paragraphs.push({ timestamp: start, text: buf.join(' ') });
      buf = [];
      start = entry.offset;
    }
    buf.push(entry.text.trim());
  }
  if (buf.length) paragraphs.push({ timestamp: start, text: buf.join(' ') });
  return paragraphs;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const input = process.argv[2];
  if (!input) {
    console.error('Usage: node yt-transcript.mjs <youtube-url-or-id>');
    process.exit(1);
  }

  const videoId = extractVideoId(input);
  console.log(`Video ID: ${videoId}`);

  const [meta, transcript] = await Promise.all([
    fetchTitle(videoId),
    fetchTranscript(videoId),
  ]);

  console.log(`Title:    ${meta.title}`);
  console.log(`Author:   ${meta.author}`);
  console.log(`Segments: ${transcript.length}`);

  const paragraphs = buildParagraphs(transcript);

  let md = `# ${meta.title}\n\n`;
  md += `**Channel:** ${meta.author}\n`;
  md += `**Video:** [YouTube](https://www.youtube.com/watch?v=${videoId})\n\n`;
  md += `---\n\n`;
  md += `## Transcript\n\n`;

  for (const p of paragraphs) {
    md += `**[${formatTimestamp(p.timestamp)}]** ${p.text}\n\n`;
  }

  mkdirSync(OUTDIR, { recursive: true });
  const filename = `${slugify(meta.title)}.md`;
  const filepath = join(OUTDIR, filename);
  writeFileSync(filepath, md);
  console.log(`\n✔ Written to transcripts/${filename} (${paragraphs.length} paragraphs)`);
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});

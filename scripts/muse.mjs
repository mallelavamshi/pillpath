// Generates PillPath artwork with Meta's muse-image model. Needs META_API_KEY in the environment
// (or in the .env file named by MUSE_ENV_FILE). Output goes to scripts/out/<name>/<n>.png for review;
// the chosen images are copied into app/public by hand. Never logs the key.
import fs from 'node:fs/promises';
import path from 'node:path';

const envFile = process.env.MUSE_ENV_FILE;
if (!process.env.META_API_KEY && envFile) {
  const line = (await fs.readFile(envFile, 'utf8')).split(/\r?\n/).find((l) => l.startsWith('META_API_KEY='));
  if (line) process.env.META_API_KEY = line.slice('META_API_KEY='.length).trim().replace(/^["']|["']$/g, '');
}
const key = process.env.META_API_KEY;
if (!key) throw new Error('META_API_KEY missing');

const STYLE =
  'Flat editorial illustration, risograph print texture, limited palette: deep navy ink #1B2433 for line work, ' +
  'raspberry #E0457B, cobalt blue #2F7BD8, green #1FA37A, amber #F2A900 and violet #6B5BD2 as flat fills, on warm white paper. ' +
  'Simple confident shapes, gentle humour, no text, no letters, no logos.';
const JOBS = {
  hero: { size: '1792x1024', n: 3, prompt: `${STYLE} A woman in her forties and her 78-year-old father sit together at a small kitchen table in morning light. ` +
    'On the table: a seven-day pill organizer, a few pill bottles, a glass of grapefruit juice. She holds a phone and points at it; he leans in, curious and calm. Warm, respectful, not clinical.' },
  icon: { size: '1024x1024', n: 4, prompt: 'A mobile app icon, square, full-bleed, no border, no text. Flat vector style on a deep navy #1B2433 background. ' +
    'Subject: a single rounded capsule pill, half raspberry #E0457B and half warm white, lying diagonally, with a transit-map line in cobalt #2F7BD8 and amber #F2A900 ' +
    'running through it and ending in two round station dots. Bold, simple, readable at small size, centred in the middle 60 percent.' },
  empty: { size: '1024x1024', n: 2, prompt: `${STYLE} An empty seven-day pill organizer with its lids open, a small potted plant beside it, lots of calm empty space around.` },
};

const out = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), 'out');
const only = process.argv.slice(2);
await Promise.all(
  Object.entries(JOBS)
    .filter(([name]) => !only.length || only.includes(name))
    .map(async ([name, job]) => {
      const res = await fetch('https://api.meta.ai/v1/images/generations', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'muse-image-1.0', prompt: job.prompt, n: job.n, size: job.size, response_format: 'b64_json', output_format: 'png' }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(`${name}: ${res.status} ${json?.error?.message ?? ''}`);
      await fs.mkdir(path.join(out, name), { recursive: true });
      await Promise.all((json.data ?? []).map((d, i) => fs.writeFile(path.join(out, name, `${i + 1}.png`), Buffer.from(d.b64_json, 'base64'))));
      console.log(name, (json.data ?? []).length);
    }),
);

// Copies the JSON export of the committed graph (data/graph.json, made from data/pillpath.rl by the pipeline) into
// public/ and writes a version stamp. The browser builds its in-memory Relate store from this file; the .rl store
// itself is for the CLI and Python, and at 29 MB is over Cloudflare's per-file limit, so it is not shipped.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';

const root = new URL('../../data/', import.meta.url);
const pub = new URL('../public/', import.meta.url);
mkdirSync(pub, { recursive: true });
const json = readFileSync(new URL('graph.json', root));
copyFileSync(new URL('graph.json', root), new URL('graph.json', pub));
// An earlier build copied the store here too; it is a generated, git-ignored copy.
const stale = new URL('pillpath.rl', pub);
if (existsSync(stale)) unlinkSync(stale);
const version = createHash('sha256').update(json).digest('hex').slice(0, 12);
writeFileSync(new URL('graph-version.json', pub), JSON.stringify({ version }));
console.log('graph', version);

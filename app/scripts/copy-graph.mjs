// Copies the committed graph (data/pillpath.rl and its JSON export) into public/ and writes a version stamp,
// so the app re-loads its on-device store only when the graph changed.
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../../data/', import.meta.url);
const pub = new URL('../public/', import.meta.url);
mkdirSync(pub, { recursive: true });
const json = readFileSync(new URL('graph.json', root));
copyFileSync(new URL('graph.json', root), new URL('graph.json', pub));
copyFileSync(new URL('pillpath.rl', root), new URL('pillpath.rl', pub));
const version = createHash('sha256').update(json).digest('hex').slice(0, 12);
writeFileSync(new URL('graph-version.json', pub), JSON.stringify({ version }));
console.log('graph', version);

/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Plugin } from 'vite';

/** Writes dist/sw.js, a service worker that caches every built file, so the web app works offline after one visit. */
function offline(): Plugin {
  return {
    name: 'pillpath-offline',
    apply: 'build',
    closeBundle() {
      const dist = join(__dirname, 'dist');
      const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
      const files = walk(dist)
        .map((f) => relative(dist, f).split('\\').join('/'))
        .filter((f) => f !== 'sw.js' && f !== 'index.html')
        .sort();
      const hash = createHash('sha256');
      for (const f of files) hash.update(f).update(readFileSync(join(dist, f)));
      hash.update(readFileSync(join(dist, 'index.html')));
      const sw = readFileSync(join(__dirname, 'scripts/sw-template.js'), 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__FILES__', JSON.stringify(files));
      writeFileSync(join(dist, 'sw.js'), sw);
    },
  };
}

export default defineConfig({
  plugins: [react(), offline()],
  base: './',
  optimizeDeps: { exclude: ['@relate/relate-wasm'] },
  worker: { format: 'es' },
  server: { fs: { allow: ['..'] } },
  test: { environment: 'jsdom', setupFiles: ['./test/setup.ts'], include: ['test/**/*.test.{ts,tsx}'], css: false },
});

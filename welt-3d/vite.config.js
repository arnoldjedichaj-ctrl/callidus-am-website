// 3D-Fassung der Webseite. Baut nach dist/welt und wird mit der Astro-Seite zusammen veröffentlicht (npm run build).
import { defineConfig } from 'vite';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const hier = (p) => fileURLToPath(new URL(p, import.meta.url));
// Nur beim Entwickeln: Abzüge aus dist/welt/daten, das Spiel unter seiner Ordneradresse und die beiden Vollansichten von nebenan
const nebenbei = { name: 'welt-server', async configureServer(s) {
  const { weiche } = await import('./server-teile.mjs');
  s.middlewares.use(async (req, res, weiter) => { const n = /^\/daten\/([a-z0-9/_.-]+)$/i.exec(req.url.split('?')[0])?.[1]; if (n && !n.includes('..')) { try { const d = await readFile(hier(`../dist/welt/daten/${n}`)); res.setHeader('Content-Type', n.endsWith('.json') ? 'application/json' : 'image/webp'); return res.end(d); } catch { res.statusCode = 404; return res.end(); } } return weiche(req, res, weiter); });
} };
export default defineConfig(({ command }) => ({
  root: hier('.'), base: command === 'build' ? '/welt/' : '/',
  publicDir: hier('../public'),
  cacheDir: hier('../node_modules/.vite-welt'),
  envDir: hier('..'), envPrefix: 'PUBLIC_', // dieselben öffentlichen Firebase-Angaben wie die Webseite
  plugins: [nebenbei],
  server: { host: '127.0.0.1', port: 4395, strictPort: true, fs: { allow: [hier('..')] } },
  build: { outDir: hier('../dist/welt'), emptyOutDir: true, copyPublicDir: false, chunkSizeWarningLimit: 4000, rollupOptions: { input: [hier('./index.html'), hier('./sterne.html'), hier('./globus/index.html')] } },
}));

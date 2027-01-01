// Nur zu Hause beim Entwickeln: Vollansichten von Weltkugel und Körper-Atlas aus ihren eigenen Ordnern neben dem Projekt.
// Online gibt es sie nicht (Kamerabilder rechtlich offen, Atlas-Texte fachlich ungeprüft). Alles andere kommt ohne Server aus.
import { readFile, stat } from 'node:fs/promises';
const json = (res, st, o) => { res.writeHead(st, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
const NEBENAN = { '/welt-globus/': '../../weltkugel-sauber/server.mjs', '/welt-atlas/': '../../koerper-atlas/server.mjs' };
export async function weiche(req, res, weiter) {
  if (/^\/spiel\/zeitbande\/(\?|$)/.test(req.url)) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(await readFile(new URL('../public/spiel/zeitbande/index.html', import.meta.url))); }
  for (const [p, d] of Object.entries(NEBENAN)) if (req.url.startsWith(p)) { if (req.method !== 'GET') return json(res, 405, {}); try { const ort = new URL(d, import.meta.url), { bediene } = await import(`${ort.href}?v=${(await stat(ort)).mtimeMs}`); req.url = req.url.slice(p.length - 1); return await bediene(req, res); } catch { if (!res.headersSent) json(res, 502, { fehler: 'Dieser Teil ist auf dem Rechner nicht vorhanden.' }); return undefined; } }
  return weiter();
}

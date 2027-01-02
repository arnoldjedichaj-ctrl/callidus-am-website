// Die fertig gebaute Webseite samt 3D-Welt im Heimnetz zeigen: node welt-3d/server.mjs (vorher npm run build). Liefert nur dist aus.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const ORT = fileURLToPath(new URL('../dist', import.meta.url)), PORT = Number(process.env.PORT) || 4396, host = process.argv.includes('--nur-hier') ? '127.0.0.1' : '0.0.0.0';
const ART = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.pdf': 'application/pdf' };
createServer(async (req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end(); } if (p.endsWith('/')) p += 'index.html';
  const f = normalize(join(ORT, p)); if (!f.startsWith(ORT + sep) || /[\\/]\./.test(f.slice(ORT.length))) { res.writeHead(404); return res.end('Nicht gefunden'); }
  try { if (!(await stat(f)).isFile()) throw 0; const b = await readFile(f), m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''), kopf = { 'Content-Type': ART[extname(f).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' }; if (m && +m[1] < b.length) { const z = Math.min(m[2] ? +m[2] : b.length - 1, b.length - 1); res.writeHead(206, { ...kopf, 'Content-Range': `bytes ${m[1]}-${z}/${b.length}`, 'Content-Length': z - +m[1] + 1 }); return res.end(b.subarray(+m[1], z + 1)); } res.writeHead(200, { ...kopf, 'Content-Length': b.length }); return res.end(b); } catch { res.writeHead(404); return res.end('Nicht gefunden'); }
}).listen(PORT, host, () => { console.log(`\nDie callidus Welt läuft. Auf diesem PC: http://localhost:${PORT}/welt/`); if (host === '0.0.0.0') for (const l of Object.values(networkInterfaces()).flat()) if (l.family === 'IPv4' && !l.internal) console.log(`Im gleichen WLAN:                       http://${l.address}:${PORT}/welt/`); console.log('\nZum Beenden dieses Fenster schließen.'); });

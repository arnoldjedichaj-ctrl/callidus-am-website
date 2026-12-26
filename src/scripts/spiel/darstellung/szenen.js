// Kleine Spielszenen: stehend auf den Weltkarten, bewegt als Anleitung ohne Text.
// Alles liegt auf einer Fläche von 300 × 220, eine Schleife dauert vier Sekunden.
import { zeichneErreger, zeichneAbwehrzelle, zeichneGesicht, zeichneKontur } from './weich.js';

const STEHT = { feld: 0.7, rutsche: 1.45, wall: 2.45, flug: 3.55 };
const sanft = (x) => { const q = Math.max(0, Math.min(1, x)); return q * q * (3 - 2 * q); };

export function zeichneSzene(leinwand, region, erreger, zeit = null) {
  const c = leinwand.getContext('2d'); const spiel = region.spiel || 'feld'; const zeigen = zeit !== null; const t = zeigen ? zeit % 4 : STEHT[spiel]; const { farben } = region; const arten = region.phasen.flatMap((p) => p.arten);
  c.setTransform(leinwand.width / 300, 0, 0, leinwand.height / 220, 0, 0); c.lineCap = 'round'; c.lineJoin = 'round';
  const held = (x, y, r, offen) => { c.save(); c.translate(x, y); zeichneKontur(c, r); zeichneAbwehrzelle(c, r); zeichneGesicht(c, r, 0, offen); c.restore(); };
  const keim = (typ, x, y, r) => { c.save(); c.translate(x, y); zeichneErreger(c, typ, r, erreger[typ].farbe); c.restore(); };
  const hand = (x, y) => { if (!zeigen) return; c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill(); c.font = '40px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillStyle = '#ffffff'; c.fillText('👆', x + 3, y - 2); };
  const stern = (x, y, r) => { c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.beginPath(); for (let i = 0; i < 8; i += 1) { const a = i * 0.785; c.moveTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke(); };
  const g = c.createRadialGradient(150, 90, 10, 150, 110, 210); g.addColorStop(0, farben.zelle); g.addColorStop(1, farben.boden); c.fillStyle = g; c.fillRect(0, 0, 300, 220);

  if (spiel === 'feld') {
    c.fillStyle = 'rgba(255,255,255,.09)'; for (let y = 0; y < 6; y += 1) for (let x = 0; x < 8; x += 1) { c.beginPath(); c.arc(x * 44 + (y % 2) * 22, y * 44, 19, 0, 7); c.fill(); }
    const px = 150 + 45 * Math.sin(t * 1.571); const py = 108 + 18 * Math.sin(t * 3.142); const nr = Math.floor(t * 2) % 6; const teil = (t * 2) % 1;
    for (let i = 0; i < 6; i += 1) { const a = i * 1.047 + 0.5; const x = px + Math.cos(a) * 98; const y = py + Math.sin(a) * 76; if (i === nr && teil > 0.7) stern(x, y, 20); else keim(arten[(i * 2) % arten.length], x, y, 14); if (i === nr && teil <= 0.7) { const q = 0.3 + teil; c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.beginPath(); c.moveTo(px + Math.cos(a) * 98 * q, py + Math.sin(a) * 76 * q); c.lineTo(px + Math.cos(a) * 98 * (q - 0.12), py + Math.sin(a) * 76 * (q - 0.12)); c.stroke(); } }
    held(px, py, 25); hand(px + 6, py + 42);
  }
  if (spiel === 'rutsche') {
    const lauf = (t * 1.5) % 1; for (let i = 7; i >= 0; i -= 1) { const m = 0.12 + ((i + 1 - lauf) / 8) ** 2 * 1.5; c.strokeStyle = i % 2 === Math.floor(t * 1.5) % 2 ? farben.boden : farben.rand; c.lineWidth = 30 * m; c.beginPath(); c.ellipse(150, 74 + 50 * m, 118 * m, 104 * m, 0, 0, 7); c.stroke(); }
    c.fillStyle = '#ffb866'; c.beginPath(); c.moveTo(133, 78); c.lineTo(167, 78); c.lineTo(296, 224); c.lineTo(4, 224); c.fill(); c.strokeStyle = '#fff2d8'; c.lineWidth = 4; for (const [a, b] of [[133, 4], [144.5, 101], [155.5, 199], [167, 296]]) { c.beginPath(); c.moveTo(a, 78); c.lineTo(b, 224); c.stroke(); }
    const ort = (spur, nah) => { const y = 78 + 146 * nah; return [150 + spur * (11.3 + 86 * nah), y, 0.16 + nah * 0.95]; };
    const ding = (spur, nah, gut) => { if (nah <= 0.02 || nah > 1.05) return; const [x, y, m] = ort(spur, nah); if (!gut) { keim('rota', x, y - 20 * m, 25 * m); return; } c.save(); c.translate(x, y - 14 * m); c.rotate(-0.35); c.scale(m, m); c.fillStyle = '#5ed634'; c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.beginPath(); c.roundRect(-25, -14, 50, 28, 14); c.fill(); c.stroke(); c.fillStyle = '#12330d'; c.beginPath(); c.arc(-8, -2, 3.4, 0, 7); c.arc(9, -2, 3.4, 0, 7); c.fill(); c.restore(); };
    const spur = sanft((t - 0.7) / 0.4) - sanft((t - 2.7) / 0.4); // erst nach rechts, später zurück
    for (const [ab, s, gut] of [[0, 0, false], [0.05, 1, true], [0.4, 1, true], [2, 1, false], [2.05, 0, true], [2.4, 0, true]]) { const q = ((t - ab + 4) % 4) / 1.7; ding(s, q * q, gut && q * q < 0.74); }
    const [x, y] = ort(spur, 0.7); held(x, y - 26, 27); const wisch = t % 2 - 0.6; if (wisch > 0 && wisch < 0.7) { const r = t < 2 ? 1 : -1; hand(150 + r * (-32 + 74 * sanft(wisch / 0.5)), 172); }
  }
  if (spiel === 'wall') {
    c.fillStyle = farben.koerper; c.fillRect(0, 172, 300, 48); c.fillStyle = '#ff9f86'; c.fillRect(0, 190, 300, 30); const riss = 44 - (zeigen ? t * 3 : 0); c.fillStyle = '#b60f38'; c.strokeStyle = '#ff5b6e'; c.lineWidth = 6; c.beginPath(); c.moveTo(150 - riss, 172); c.quadraticCurveTo(150, 246, 150 + riss, 172); c.closePath(); c.fill(); c.stroke();
    const zug = sanft(t / 1.1); const ex = 80 + 140 * zug; const ey = 104 - 12 * zug; for (const [f, d] of [['#1d0530', 21], ['#ff2f92', 15], ['#ffffff', 6]]) { c.strokeStyle = f; c.lineWidth = d; c.beginPath(); c.moveTo(80, 104); c.lineTo(ex, ey); c.stroke(); }
    [[108, 'staph', 0], [152, 'pilz', 0.25], [196, 'staph', 0.1]].forEach(([x, typ, spaet], i) => { const biss = 2.7 + i * 0.35; if (t > biss) { if (t < biss + 0.25) stern(x, 78, 22); return; } keim(typ, x + (t > 1.8 ? Math.sin(t * 40) * 1.2 : 0), Math.min(80 - i * 3, -30 + (t - spaet) * 62), 18); });
    const lauf = sanft((t - 2.1) / 0.6); held(150 - 46 * lauf + 92 * sanft((t - 2.8) / 0.7), 148 - 14 * lauf, 23, t > 2.5 && t < 3.7); if (t < 1.4) hand(ex, ey + 6);
  }
  if (spiel === 'flug') {
    const v = c.createLinearGradient(0, 0, 300, 0); v.addColorStop(0, farben.nacht); v.addColorStop(0.5, '#a00b28'); v.addColorStop(1, farben.nacht); c.fillStyle = v; c.fillRect(0, 0, 300, 220);
    for (const q of [0, 1]) { c.fillStyle = '#f2566a'; c.beginPath(); c.moveTo(q * 300, 0); for (let y = 0; y <= 220; y += 10) c.lineTo(q ? 278 + Math.sin(y * 0.06 + t * 3.142) * 5 : 22 + Math.sin(y * 0.06 + t * 3.142) * 5, y); c.lineTo(q * 300, 220); c.fill(); }
    const x = 150 + 62 * Math.sin(t * 1.571); const y = 142; for (let i = 0; i < 4; i += 1) { const q = ((t * 1.5 + i / 4) % 1) * 120; for (const d of [-9, 9]) { c.strokeStyle = '#0fb9d6'; c.lineWidth = 9; c.beginPath(); c.moveTo(x + d, y - 34 - q); c.lineTo(x + d, y - 24 - q); c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.stroke(); } }
    [70, 122, 178, 230].forEach((ex, i) => { if (Math.abs(ex - x) < 24 && zeigen) stern(ex, 38, 20); else keim(arten[i % arten.length], ex, 38, 15); });
    const by = 40 + ((t * 45) % 90); c.fillStyle = '#e3142f'; c.strokeStyle = '#ffd0c8'; c.lineWidth = 3; c.beginPath(); c.ellipse(212, zeigen ? by + 30 : 112, 17, 14, 0.3, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#7ff3ff'; for (const [a, b] of [[-11, -9], [12, -6], [2, 12]]) { c.beginPath(); c.arc(212 + a, (zeigen ? by + 30 : 112) + b, 5, 0, 7); c.fill(); }
    c.save(); c.translate(x, y); c.scale(2.9, 2.9); c.lineWidth = 0.8; c.strokeStyle = '#0b3a44'; c.fillStyle = '#ff9d1f'; c.beginPath(); c.moveTo(-2.4, 5.4); c.quadraticCurveTo(0, 16 + Math.sin(t * 25.13), 2.4, 5.4); c.fill(); c.fillStyle = '#12c2a0'; c.beginPath(); c.moveTo(-3, -1); c.lineTo(-8.4, 5.4); c.lineTo(-7.6, 7); c.lineTo(7.6, 7); c.lineTo(8.4, 5.4); c.lineTo(3, -1); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, -10); c.bezierCurveTo(5.6, -5, 5.2, 3, 3, 6); c.lineTo(-3, 6); c.bezierCurveTo(-5.2, 3, -5.6, -5, 0, -10); c.closePath(); c.fill(); c.stroke(); c.restore();
    held(x, y - 2, 8.5); hand(x + 4, y + 34);
  }
}

// Bild für Callis Blase: der Erreger, um den es gerade geht.
export function zeichneSprechbild(leinwand, typ, farbe) { const c = leinwand.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, leinwand.width, leinwand.height); c.translate(leinwand.width / 2, leinwand.height / 2); zeichneErreger(c, typ, leinwand.width * 0.3, farbe); }

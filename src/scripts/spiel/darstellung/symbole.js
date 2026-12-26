// Symbole auf dem Spielfeld: für alle drei Ansichten dasselbe Bild.
// Grüner Kreis tut gut, oranger Kreis mit Ausrufezeichen hat später einen Preis.
import { istRiskant } from '../regeln.js';

const ablage = new Map();
export function symbolbild(karte) {
  if (ablage.has(karte.id)) return ablage.get(karte.id);
  const l = Object.assign(document.createElement('canvas'), { width: 160, height: 160 }); const c = l.getContext('2d');
  const riskant = istRiskant(karte); const f = riskant ? '#ff8a00' : '#19e07a';
  c.translate(80, 80); c.shadowColor = f; c.shadowBlur = 16;
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, 58, 0, 7); c.fill(); c.shadowBlur = 0;
  c.strokeStyle = f; c.lineWidth = 11; c.stroke();
  c.font = '66px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1a0026'; c.fillText(karte.bild, 0, 5);
  if (riskant) {
    c.fillStyle = f; c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.beginPath(); c.arc(47, -47, 23, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#1a0026'; c.font = '900 36px sans-serif'; c.fillText('!', 47, -45);
  }
  ablage.set(karte.id, l); return l;
}

// Warnbahn: gelb-schwarze Streifen laufen dorthin, wo der Endgegner gleich zustößt. In allen Welten gleich.
export function warnbahn(c, x1, y1, x2, y2, breite, zeit) {
  const lang = Math.hypot(x2 - x1, y2 - y1); const n = breite / 2; const teil = breite * 0.42;
  c.save(); c.translate(x1, y1); c.rotate(Math.atan2(y2 - y1, x2 - x1)); c.beginPath(); c.rect(0, -n, lang, breite); c.clip();
  c.globalAlpha = 0.5 + 0.12 * Math.sin(zeit * 26); c.fillStyle = '#1b0a00'; c.fillRect(0, -n, lang, breite); c.fillStyle = '#ffd400';
  for (let x = -breite * 2 + ((zeit * breite * 1.6) % (teil * 2)); x < lang + n; x += teil * 2) { c.beginPath(); c.moveTo(x, -n); c.lineTo(x + teil, -n); c.lineTo(x + teil + n, 0); c.lineTo(x + teil, n); c.lineTo(x, n); c.lineTo(x + n, 0); c.closePath(); c.fill(); }
  c.globalAlpha = 1; c.fillStyle = '#ffd400'; c.fillRect(0, -n, lang, breite * 0.05); c.fillRect(0, n - breite * 0.05, lang, breite * 0.05); c.restore();
}

// Taucht federnd auf, schwebt leicht und blinkt, bevor es verschwindet.
export function symbolzustand(q, zeit) {
  const auf = Math.min(1, q.alter / 0.3);
  return { mass: auf * (1.25 - 0.25 * auf) * (1 + Math.sin(zeit * 5 + q.x) * 0.05), sichtbar: q.rest > 3 || Math.floor(q.rest * 6) % 2 === 0 };
}

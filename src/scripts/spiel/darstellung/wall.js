// Zeichnet den Schutzwall: oben die Außenwelt, unten die Haut mit der Wunde.
import { HALB, HAELT, BOSS_R } from '../wall.js';
import { zeichneErreger, zeichneAbwehrzelle, zeichneGesicht, zeichneKontur } from './weich.js';
import { symbolbild, warnbahn } from './symbole.js';

const figur = (g, tu) => { const l = Object.assign(document.createElement('canvas'), { width: g, height: g }); const c = l.getContext('2d'); c.translate(g / 2, g / 2); tu(c); return l; };

export function erstelleWall(leinwand, welt, ruhig = false) {
  const c = leinwand.getContext('2d'); const { farben } = welt.region; const boss = welt.erreger[welt.region.boss].boss;
  const bilder = {}; for (const t of ['staph', 'pilz']) bilder[t] = figur(180, (x) => { x.shadowColor = 'rgba(0,20,40,.7)'; x.shadowBlur = 12; zeichneErreger(x, t, 58, welt.erreger[t].farbe); });
  const bossbild = [boss.farbe, boss.farbe2].map((f) => figur(480, (x) => { x.shadowColor = 'rgba(0,10,40,.8)'; x.shadowBlur = 26; zeichneErreger(x, welt.region.boss, 170, f); }));
  const zelle = figur(260, (x) => zeichneAbwehrzelle(x, 84)); const grund = document.createElement('canvas');
  let b = 1; let h = 1; let punkt = 1; let s = 1; let cx = 0; let cy = 0; let wackeln = 0; let blitz = 0; let zuletzt = 0; let teile = []; let texte = []; let zu = 0; let blick = 1;

  const erzeuge = (x, y, farbe, n, kraft) => { for (let i = 0; i < (ruhig ? n / 3 : n) && teile.length < 160; i += 1) { const a = Math.random() * 6.28; const v = kraft * (0.3 + Math.random() * 0.7); teile.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 8, rest: 0.6, farbe }); } };
  const welle = (x) => Math.sin(x * 0.11) * 1.1 + Math.sin(x * 0.043 + 2) * 1.6; // Hautrelief
  const X = (x) => cx + x * s; const Y = (y) => cy + y * s;

  function baueGrund() {
    grund.width = leinwand.width; grund.height = leinwand.height; const g = grund.getContext('2d'); g.setTransform(punkt, 0, 0, punkt, 0, 0);
    const v = g.createLinearGradient(0, 0, 0, cy); v.addColorStop(0, farben.nacht); v.addColorStop(0.55, farben.boden); v.addColorStop(1, farben.zelle); g.fillStyle = v; g.fillRect(0, 0, b, h);
    let z = 5; const los = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
    for (let i = 0; i < 34; i += 1) { g.fillStyle = `rgba(160,255,240,${0.015 + los() * 0.03})`; g.beginPath(); g.arc(los() * b, los() * cy, (2 + los() * 9) * s, 0, 7); g.fill(); }
    const links = -(cx / s) - 4; const rechts = (b - cx) / s + 4; const rand = (y) => { g.beginPath(); g.moveTo(X(links), h + 9); for (let x = links; x <= rechts; x += 2) g.lineTo(X(x), Y(y + welle(x))); g.lineTo(X(rechts), h + 9); g.closePath(); g.fill(); };
    g.strokeStyle = 'rgba(70,30,20,.75)'; g.lineCap = 'round'; for (let x = links + 5; x < rechts; x += 19 + los() * 9) if (Math.abs(x) > 39) { g.lineWidth = 0.9 * s; g.beginPath(); g.moveTo(X(x), Y(4)); g.quadraticCurveTo(X(x + 2), Y(-11), X(x + 9), Y(-19 - los() * 6)); g.stroke(); }
    g.fillStyle = '#ffe3c4'; rand(0); g.fillStyle = farben.koerper; rand(3); g.fillStyle = '#ff9f86'; rand(12); g.fillStyle = '#e8606a'; rand(24); g.fillStyle = '#a92f4d'; rand(42);
    g.fillStyle = 'rgba(190,90,70,.35)'; for (let x = links; x < rechts; x += 4.6) { g.beginPath(); g.ellipse(X(x), Y(8 + welle(x) + (los() - 0.5) * 3), 1.2 * s, 0.75 * s, 0, 0, 7); g.fill(); }
  }

  return {
    leinwand,
    groesse(breite, hoehe, dpr, kopf = 0) {
      b = breite; h = hoehe; punkt = Math.min(dpr, 1.75); leinwand.width = Math.round(b * punkt); leinwand.height = Math.round(h * punkt);
      cy = h * 0.77; s = Math.min(b / (HALB * 2), (cy - kopf) / 132); // Der Endgegner bleibt unter der Anzeige.
      cx = b / 2; baueGrund();
    },
    figur: (w) => [X(w.spieler.x), Y(w.spieler.y)],
    zuWelt: (x, y) => [(x - cx) / s, (y - cy) / s],
    ereignis(e, w) {
      if (e.art === 'gefangen') erzeuge(e.x, e.y, '#ffffff', 4, 18);
      if (e.art === 'besiegt' && !e.boss) erzeuge(e.x, e.y, welt.erreger[e.typ].farbe, 12, 34);
      if (e.art === 'besiegt' && e.boss) { erzeuge(e.x, e.y, boss.farbe2, 70, 90); wackeln = 1; }
      if (e.art === 'bruch') erzeuge(e.x, e.y, '#ff8fc2', 5, 40);
      if (e.art === 'abgefangen') { erzeuge(e.x, e.y + 10, '#ffffff', 26, 60); wackeln = 0.7; }
      if (e.art === 'volltreffer') texte.push({ x: e.x, y: e.y, text: `${e.anzahl}×`, rest: 1.1 });
      if (e.art === 'getroffen') { erzeuge(e.x, 0, '#ff3355', 18, 40); wackeln = 0.8; blitz = 1; }
      if (e.art === 'karte') erzeuge(e.x, e.y, e.note === 'riskant' ? '#ff8a00' : '#19e07a', 20, 45);
      if (e.art === 'level' || e.art === 'kette') erzeuge(w.spieler.x, w.spieler.y, '#ffffff', 20, 50);
      if (e.art === 'antibiotikum') blitz = -1;
    },
    zeichne(w, { zeit }) {
      const dt = Math.min(0.05, Math.max(0, zeit - zuletzt)); zuletzt = zeit; wackeln = Math.max(0, wackeln - dt * 2.4); blitz = blitz > 0 ? Math.max(0, blitz - dt * 3) : Math.min(0, blitz + dt * 2);
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(grund, 0, 0); const wa = ruhig ? 0 : wackeln * 7; c.setTransform(punkt, 0, 0, punkt, (Math.random() - 0.5) * wa * punkt, (Math.random() - 0.5) * wa * punkt);
      const bild = (l, x, y, gr, dreh = 0, sx = 1, sy = 1) => { const n = gr * s; c.save(); c.translate(X(x), Y(y)); c.rotate(dreh); c.scale(sx, sy); c.drawImage(l, -n / 2, -n / 2, n, n); c.restore(); };

      // Wunde: Sie wird sichtbar schmaler und flacher. Nach dem Sieg schließt sie sich ganz.
      zu = w.phase === 'gewonnen' ? Math.min(1, zu + dt * 0.9) : 0; const r = w.riss * (1 - zu); const tief = (7 + w.riss * 0.62) * (1 - zu * 0.9);
      if (r > 0.6) {
        c.lineJoin = 'round'; const pfad = (q, t) => { c.beginPath(); c.moveTo(X(-r - q), Y(-1 + welle(-r))); c.quadraticCurveTo(X(-r * 0.55), Y(tief * 0.45 + t), X(-r * 0.2), Y(tief + t)); c.lineTo(X(r * 0.12), Y(tief * 0.86 + t)); c.quadraticCurveTo(X(r * 0.5), Y(tief * 0.6 + t), X(r + q), Y(-1 + welle(r))); c.closePath(); };
        c.fillStyle = '#ff5b6e'; pfad(3, 3); c.fill(); const g = c.createLinearGradient(0, Y(0), 0, Y(tief)); g.addColorStop(0, '#c1123c'); g.addColorStop(1, '#5c0326'); c.fillStyle = g; pfad(0, 0); c.fill();
        c.fillStyle = farben.zelle; c.fillRect(X(-r + 0.5), Y(-4), (r * 2 - 1) * s, 3 * s + 1);
        c.fillStyle = `rgba(255,80,110,${0.25 + 0.2 * Math.sin(zeit * 4)})`; c.beginPath(); c.ellipse(X(0), Y(tief * 0.45), r * 0.5 * s, tief * 0.2 * s, 0, 0, 7); c.fill();
        if (w.phase !== 'gewonnen') for (const q of [-1, 1]) { const px = q * (r + 7) - q * ((zeit * 5) % 4); c.strokeStyle = '#19a86a'; c.lineWidth = 1.3 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(px), Y(5)); c.lineTo(X(px - q * 2.4), Y(7)); c.lineTo(X(px), Y(9)); c.stroke(); } // Ränder wandern aufeinander zu
      } else { c.strokeStyle = '#ffffff'; c.lineWidth = 1.4 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(-5), Y(1)); c.lineTo(X(5), Y(1)); c.stroke(); }

      // Endgegner: zeigt mit einer Warnbahn, wo er gleich zustößt.
      const q = w.boss;
      if (q && !q.tot && q.lage === 'zielt') warnbahn(c, X(q.x), Y(q.y), X(q.ziel), Y(-2), BOSS_R * 1.7 * s, zeit);

      // Wall: zwei Lagen je Strich, wird dünner und flackert, bevor er zerfällt.
      c.lineCap = 'round';
      for (const [farbe, dick] of [['#1d0530', 6.4], ['#ff2f92', 4.6], ['#ffffff', 2]]) {
        c.strokeStyle = farbe; for (const st of [3, 2, 1]) { c.lineWidth = dick * (0.45 + st * 0.2) * s; c.globalAlpha = st === 1 ? 0.55 + 0.3 * Math.sin(zeit * 22) : 1; c.beginPath(); for (const p of w.wall) { const voll = p.rest / HAELT; if ((voll > 0.6 ? 3 : voll > 0.25 ? 2 : 1) !== st) continue; c.moveTo(X(p.x1), Y(p.y1)); c.lineTo(X(p.x2), Y(p.y2)); } c.stroke(); }
      } c.globalAlpha = 1;

      for (const p of w.symbole) bild(symbolbild(p.karte), p.x, p.y + Math.sin(zeit * 3 + p.id) * 1.5, 19 * Math.min(1, 0.5 + p.alter * 2));
      for (const p of w.gegner) {
        const pilz = p.typ === 'pilz'; const zappel = p.klebt ? Math.sin(zeit * 30 + p.id) * 0.16 : 0;
        if (!pilz) { c.strokeStyle = '#fff04a'; c.lineWidth = 0.6 * s; c.beginPath(); c.arc(X(p.x), Y(p.y), p.r * 1.35 * s, 0, 7); c.stroke(); } bild(bilder[p.typ], p.x, p.y, p.r * 3.4, pilz ? zeit * 0.5 + p.id + zappel : Math.sin(zeit * 2 + p.id) * 0.3 + zappel);
        if (p.klebt) { c.fillStyle = 'rgba(255,79,158,.5)'; c.beginPath(); c.arc(X(p.x), Y(p.y + p.r * 0.6), p.r * 0.75 * s, 0, 7); c.fill(); }
      }
      if (q && !q.tot) { const st = q.lage === 'rammt' ? 1.12 : 1; bild(bossbild[q.gewandelt ? 1 : 0], q.x + (q.lage === 'zielt' ? Math.sin(zeit * 50) * 0.9 : 0), q.y, BOSS_R * 2.9 * (1 + (q.treffer > 0 ? 0.12 : 0) + Math.sin(zeit * 3) * 0.02), zeit * (q.lage === 'rammt' ? 5 : 0.5), 1, st); }

      // Abwehrzelle mit Gesicht
      const z = w.spieler; const m = 7.6 * s; if (z.ziel) blick += (Math.sign(z.ziel.x - z.x || 1) - blick) * Math.min(1, dt * 12); c.save(); c.translate(X(z.x), Y(z.y + Math.sin(zeit * 5) * 0.6)); const kau = z.frisst > 0 ? 1 + Math.sin(zeit * 40) * 0.08 : 1; c.scale(kau, 2 - kau);
      if (w.flink > 0) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = m * 0.14; c.setLineDash([m * 0.4, m * 0.4]); c.lineDashOffset = -zeit * 50; c.beginPath(); c.arc(0, 0, m * 1.35, 0, 7); c.stroke(); c.setLineDash([]); }
      zeichneKontur(c, m); c.save(); c.rotate(zeit * 0.8); c.drawImage(zelle, -m * 1.6, -m * 1.6, m * 3.2, m * 3.2); c.restore();
      zeichneGesicht(c, m, blick, Boolean(z.ziel)); c.restore();

      // Vorrat direkt am Finger, damit niemand nach oben schauen muss.
      if (w.stift.an) { const v = w.vorrat / w.vorratMax; const px = X(w.stift.x); const py = Y(w.stift.y); c.lineWidth = 1.6 * s; c.strokeStyle = 'rgba(0,20,40,.45)'; c.beginPath(); c.arc(px, py, 8.5 * s, 0, 7); c.stroke(); c.strokeStyle = v < 0.2 ? '#ff2740' : '#ff8fc2'; c.beginPath(); c.arc(px, py, 8.5 * s, -1.57, -1.57 + 6.283 * v); c.stroke(); }
      for (const t of teile) { t.rest -= dt; t.x += t.vx * dt; t.y += t.vy * dt; t.vy += 60 * dt; c.globalAlpha = Math.max(0, t.rest / 0.6); c.fillStyle = t.farbe; c.beginPath(); c.arc(X(t.x), Y(t.y), 0.9 * s, 0, 7); c.fill(); } teile = teile.filter((t) => t.rest > 0);
      c.textAlign = 'center'; c.lineJoin = 'round'; for (const t of texte) { t.rest -= dt; t.y -= dt * 14; c.globalAlpha = Math.min(1, Math.max(0, t.rest * 2)); c.font = `900 ${10 * s}px "Segoe UI", sans-serif`; c.lineWidth = 2 * s; c.strokeStyle = '#04283a'; c.strokeText(t.text, X(t.x), Y(t.y)); c.fillStyle = '#ffe14a'; c.fillText(t.text, X(t.x), Y(t.y)); } texte = texte.filter((t) => t.rest > 0); c.globalAlpha = 1;
      if (blitz) { c.fillStyle = blitz > 0 ? `rgba(255,0,50,${blitz * 0.28})` : `rgba(255,235,60,${-blitz * 0.4})`; c.fillRect(-20, -20, b + 40, h + 40); }
      if (w.still.rest > 0) { c.fillStyle = 'rgba(120,190,255,.16)'; c.fillRect(-20, -20, b + 40, h + 40); }
    },
  };
}

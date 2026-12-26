// Zeichnet den Flug durch die Blutbahn: Ader mit Wänden, Strom, Schiff und Gegner.
import { BOSS_R } from '../flug.js';
import { zeichneErreger, zeichneAbwehrzelle } from './weich.js';
import { symbolbild, warnbahn } from './symbole.js';

const figur = (g, tu) => { const l = Object.assign(document.createElement('canvas'), { width: g, height: g }); const c = l.getContext('2d'); c.translate(g / 2, g / 2); tu(c); return l; };
const KACHEL = 90; // Höhe der Wandkachel in Feldeinheiten, das Muster schließt nahtlos an.

function blutzelle(x, hell, blase) {
  const g = x.createRadialGradient(-10, -14, 4, 0, 0, 58); g.addColorStop(0, hell ? '#ff8f86' : '#d6283c'); g.addColorStop(1, hell ? '#e3142f' : '#84091f'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 56, 47, 0, 0, 7); x.fill();
  x.fillStyle = hell ? '#b50d25' : '#6d0619'; x.beginPath(); x.ellipse(2, 2, 27, 20, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,220,215,.55)'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.ellipse(0, 0, 46, 37, 0, 3.5, 4.7); x.stroke();
  if (!blase) return; // Sauerstoff: hellblaue Perlen, damit klar ist, dass man sie einsammelt.
  for (const [a, b, r] of [[-34, -26, 14], [36, -18, 11], [8, 36, 12]]) { x.fillStyle = '#7ff3ff'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.stroke(); }
}

// Wie breit das Gefäß wird: am Handy füllt es den Bildschirm, am PC wächst es bis zum Anderthalbfachen.
const TIEFE = 149; const lage = (h) => h * 0.86;
export const weiteFuer = (b, h, kopf) => Math.max(1, Math.min(1.5, b / (100 * ((lage(h) - kopf) / TIEFE))));

export function erstelleFlug(leinwand, welt, ruhig = false) {
  const c = leinwand.getContext('2d'); const { farben } = welt.region; const boss = welt.erreger[welt.region.boss].boss;
  const bilder = {}; for (const t of new Set([welt.region.boss, ...welt.region.phasen.flatMap((p) => p.arten)])) bilder[t] = figur(180, (x) => { x.shadowColor = 'rgba(30,0,10,.8)'; x.shadowBlur = 14; zeichneErreger(x, t, 56, welt.erreger[t].farbe); });
  const bossbild = [boss.farbe, boss.farbe2].map((f) => figur(460, (x) => { x.shadowColor = '#1c0024'; x.shadowBlur = 28; zeichneErreger(x, welt.region.boss, 145, f); }));
  const luft = figur(140, (x) => blutzelle(x, true, true)); const fern = figur(140, (x) => blutzelle(x, false, false)); const zelle = figur(200, (x) => zeichneAbwehrzelle(x, 64));
  const wand = document.createElement('canvas');
  let b = 1; let h = 1; let punkt = 1; let s = 1; let cx = 0; let cy = 0; let wackeln = 0; let blitz = 0; let zuletzt = 0; let teile = []; let flucht = 0; let sieg = 0;
  const { weite } = welt; const halb = 50 * weite;
  const deko = Array.from({ length: Math.round(13 * weite) }, (_, i) => ({ x: Math.sin(i * 7.3) * (halb - 6), y: (i * 47) % 260, r: 4 + (i * 5) % 7, v: 0.45 + (i % 4) * 0.12 }));
  const X = (x) => cx + x * s; const Y = (y) => cy + y * s; const rand = (y) => halb - 0.5 + Math.sin(y / KACHEL * 6.2832) * 1.6 + Math.sin(y / KACHEL * 18.85 + 1) * 0.7;
  const erzeuge = (x, y, farbe, n, kraft) => { for (let i = 0; i < (ruhig ? n / 3 : n) && teile.length < 170; i += 1) { const a = Math.random() * 6.28; const v = kraft * (0.3 + Math.random() * 0.7); teile.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rest: 0.55, farbe }); } };

  // Die Gefäßwand liegt fertig als Kachel bereit und wandert nur noch mit.
  function baueWand() {
    const hoch = Math.round(KACHEL * s * punkt); wand.width = leinwand.width; wand.height = hoch; const g = wand.getContext('2d'); const m = hoch / KACHEL; const mx = cx * punkt; const px = (x) => mx + x * m;
    const innen = g.createLinearGradient(px(-halb), 0, px(halb), 0); innen.addColorStop(0, farben.nacht); innen.addColorStop(0.22, '#6d0419'); innen.addColorStop(0.5, '#8c0a22'); innen.addColorStop(0.78, '#6d0419'); innen.addColorStop(1, farben.nacht); g.fillStyle = innen; g.fillRect(0, 0, wand.width, hoch);
    for (const q of [-1, 1]) {
      const weit = q < 0 ? -mx / m - 2 : (wand.width - mx) / m + 2;
      for (const [d, farbe] of [[0, '#ffb3a6'], [1.6, '#f2566a'], [6.5, '#c9304f'], [13, '#a01f45'], [24, '#7a1238']]) { g.fillStyle = farbe; g.beginPath(); g.moveTo(px(weit), -2); for (let y = -1; y <= KACHEL + 1; y += 1) g.lineTo(px(q * (rand(y) + d)), y * m); g.lineTo(px(weit), hoch + 2); g.fill(); }
      g.fillStyle = 'rgba(90,5,35,.5)'; for (let y = 5; y < KACHEL; y += 10) { g.beginPath(); g.ellipse(px(q * (rand(y) + 4)), y * m, 1.1 * m, 2 * m, 0, 0, 7); g.fill(); }
    }
  }

  return {
    leinwand,
    groesse(breite, hoehe, dpr, kopf = 0) { b = breite; h = hoehe; punkt = Math.min(dpr, 1.75); leinwand.width = Math.round(b * punkt); leinwand.height = Math.round(h * punkt); cy = lage(h); s = Math.min(b / (halb * 2), (cy - kopf) / TIEFE); cx = b / 2; baueWand(); },
    // Ein Fingerweg wird etwas verstärkt, damit kleine Bewegungen reichen.
    figur: (w) => [X(w.spieler.x), Y(w.spieler.y)],
    massstab: () => 1.35 / s,
    ereignis(e, w) {
      const z = w.spieler;
      if (e.art === 'energie') erzeuge(e.x, e.y, '#7ff3ff', 7, 34);
      if (e.art === 'besiegt' && !e.boss) erzeuge(e.x, e.y, welt.erreger[e.typ].farbe, 14, 48);
      if (e.art === 'besiegt' && e.boss) { erzeuge(e.x, e.y, boss.farbe2, 60, 110); erzeuge(e.x, e.y, '#ffffff', 40, 70); wackeln = 1; }
      if (e.art === 'prallt') erzeuge(e.x, e.y, '#ffffff', 2, 40);
      if (e.art === 'bosstreffer' && Math.random() < 0.4) erzeuge(w.boss?.x + (Math.random() - 0.5) * 20, (w.boss?.y || 0) + 12, '#ffd1f0', 2, 30);
      if (e.art === 'getroffen') { erzeuge(e.x, e.y, '#ff3355', 22, 60); wackeln = 0.9; blitz = 1; }
      if (e.art === 'schildweg') { erzeuge(e.x, e.y, '#9fe8ff', 22, 60); wackeln = 0.4; }
      if (e.art === 'karte') erzeuge(e.x, e.y, e.note === 'riskant' ? '#ff8a00' : '#19e07a', 20, 50);
      if (e.art === 'waffe' || e.art === 'schatzluft') erzeuge(z.x, z.y, '#7ff3ff', 26, 60);
      if (e.art === 'entkommen') flucht = 1;
      if (e.art === 'antibiotikum') { blitz = -1; wackeln = 0.4; }
    },
    zeichne(w, { zeit }) {
      const dt = Math.min(0.05, Math.max(0, zeit - zuletzt)); zuletzt = zeit; wackeln = Math.max(0, wackeln - dt * 2.4); flucht = Math.max(0, flucht - dt * 2.5); blitz = blitz > 0 ? Math.max(0, blitz - dt * 3) : Math.min(0, blitz + dt * 2);
      const wa = ruhig ? 0 : wackeln * 8; const puls = w.puls > 0 ? Math.sin(w.puls / 0.55 * Math.PI) : 0; const z = w.spieler;
      c.setTransform(1, 0, 0, 1, 0, 0); const start = Math.floor(((w.weg % KACHEL) / KACHEL) * wand.height) - wand.height; for (let y = start; y < leinwand.height; y += wand.height) c.drawImage(wand, 0, y);
      c.setTransform(punkt, 0, 0, punkt, (Math.random() - 0.5) * wa * punkt, (Math.random() - 0.5) * wa * punkt);
      const bild = (l, x, y, gr, dreh = 0) => { const n = gr * s; c.save(); c.translate(X(x), Y(y)); if (dreh) c.rotate(dreh); c.drawImage(l, -n / 2, -n / 2, n, n); c.restore(); };
      const hoch = h / s + 40; c.globalAlpha = 0.42; for (const q of deko) bild(fern, q.x, ((q.y + w.weg * q.v) % hoch) - cy / s - 20, q.r * 2.5, q.x + zeit * 0.3); c.globalAlpha = 1;
      if (puls > 0) { const g = c.createRadialGradient(X(0), h / 2, 10, X(0), h / 2, Math.max(halb * s, h * 0.6)); g.addColorStop(0, 'rgba(255,90,90,0)'); g.addColorStop(1, `rgba(255,70,80,${puls * 0.42})`); c.fillStyle = g; c.fillRect(-20, -20, b + 40, h + 40); }
      if (puls > 0 && !ruhig) { c.strokeStyle = `rgba(255,210,205,${puls * 0.5})`; c.lineWidth = 0.7 * s; c.beginPath(); for (let i = 0; i < 12; i += 1) { const x = Math.sin(i * 5.1) * (halb - 6); const y = ((i * 37 + w.weg * 2.4) % hoch) - cy / s; c.moveTo(X(x), Y(y)); c.lineTo(X(x), Y(y + 15)); } c.stroke(); }

      for (const q of w.zellen) bild(luft, q.x, q.y, 14.5 + Math.sin(zeit * 5 + q.id) * 0.6, q.dreh + zeit * 0.7);
      const q = w.boss; // Warnbahn zeigt den Vorstoß an.
      if (q && !q.tot && q.lage === 'zielt') warnbahn(c, X(q.x), Y(q.y), X(q.x), h, BOSS_R * 2 * s, zeit);
      for (const p of w.symbole) bild(symbolbild(p.karte), p.x, p.y, 19);

      c.lineCap = 'round'; const dick = w.kraft > 0 ? 2.6 : 1.7;
      for (const [farbe, plus] of [[w.puls > 0 ? '#ffb300' : '#0fb9d6', 1.5], ['#ffffff', 0]]) { c.strokeStyle = farbe; c.lineWidth = (dick + plus) * s; c.beginPath(); for (const p of w.schuesse) { if (p.jagt) continue; c.moveTo(X(p.x), Y(p.y)); c.lineTo(X(p.x - p.vx * 0.03), Y(p.y + 5)); } c.stroke(); }
      for (const p of w.schuesse) { if (!p.jagt) continue; c.save(); c.translate(X(p.x), Y(p.y)); c.rotate(Math.atan2(p.vy, p.vx) + 1.57); c.scale(s, s); c.fillStyle = '#b6ff3d'; c.strokeStyle = '#133b00'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(0, -3.4); c.lineTo(2, -1.4); c.lineTo(2, 0.8); c.lineTo(0, 2.4); c.lineTo(-2, 0.8); c.lineTo(-2, -1.4); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#b6ff3d'; c.beginPath(); c.moveTo(0, 2); c.lineTo(-2.4, 5); c.moveTo(0, 2); c.lineTo(2.4, 5); c.stroke(); c.restore(); }

      for (const g of w.gegner) {
        const hart = w.erreger[g.typ].immerResistent; c.strokeStyle = hart ? '#ff62f5' : '#fff04a'; c.lineWidth = (hart ? 1 : 0.55) * s; c.beginPath(); c.arc(X(g.x), Y(g.y), g.r * 1.42 * s, 0, 7); c.stroke();
        bild(bilder[g.typ], g.x, g.y, g.r * 3.3 * (g.treffer > 0 ? 1.15 : 1), g.typ === 'salmonella' ? 1.57 + Math.cos(g.alter * 3.1) * 0.5 : Math.sin(zeit * 2.4 + g.id) * 0.35);
        if (g.treffer > 0) { c.globalAlpha = 0.45; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(X(g.x), Y(g.y), g.r * s, 0, 7); c.fill(); c.globalAlpha = 1; }
      }
      if (q && !q.tot) {
        bild(bossbild[q.gewandelt ? 1 : 0], q.x + (q.lage === 'zielt' ? Math.sin(zeit * 55) : 0), q.y, BOSS_R * 3.15 * (1 + (q.treffer > 0 ? 0.03 : 0) + Math.sin(zeit * 3) * 0.02), zeit * (q.lage === 'rammt' ? 5 : 0.6));
        for (const a of [-0.36, 0.36]) { c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(X(q.x + a * BOSS_R), Y(q.y), 0.2 * BOSS_R * s, 0.24 * BOSS_R * s, 0, 0, 7); c.fill(); c.fillStyle = '#26002e'; c.beginPath(); c.arc(X(q.x + a * BOSS_R + Math.sign(z.x - q.x) * 0.8), Y(q.y + 1.4), 0.1 * BOSS_R * s, 0, 7); c.fill(); c.strokeStyle = '#26002e'; c.lineWidth = 1.2 * s; c.beginPath(); c.moveTo(X(q.x + a * BOSS_R * 1.7), Y(q.y - 6)); c.lineTo(X(q.x + a * BOSS_R * 0.4), Y(q.y - 3.6)); c.stroke(); }
        if (q.schild) { c.strokeStyle = '#ffffff'; c.fillStyle = 'rgba(190,220,255,.3)'; c.lineWidth = 1.6 * s; c.beginPath(); for (let i = 0; i <= 8; i += 1) { const a = i * 0.7854 + zeit * 0.8; c.lineTo(X(q.x + Math.cos(a) * BOSS_R * 1.4), Y(q.y + Math.sin(a) * BOSS_R * 1.4)); } c.closePath(); c.fill(); c.stroke(); }
      }
      for (const p of w.gifte) { c.fillStyle = '#ff00c8'; c.beginPath(); c.arc(X(p.x), Y(p.y), (3.1 + Math.sin(zeit * 20) * 0.3) * s, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(X(p.x), Y(p.y), 1.5 * s, 0, 7); c.fill(); }

      // Das Schiff: weiße Hülle, die Abwehrzelle sitzt in der Kuppel.
      sieg = w.phase === 'gewonnen' ? sieg + dt : 0; const sy = z.y - sieg * sieg * 130;
      if (w.helfer > 0) for (const d of [-13, 13]) if (w.helfer > 2 || Math.floor(zeit * 8) % 2) bild(zelle, z.x + d, sy + 2 + Math.sin(zeit * 5 + d) * 1, 9.5, zeit);
      if (!(z.unverwundbar > 0 && Math.floor(zeit * 14) % 2)) {
        c.save(); c.translate(X(z.x), Y(sy)); c.rotate(z.neigung * 0.3); c.scale(s * (1 - Math.abs(z.neigung) * 0.14), s); const flamme = 5 + Math.sin(zeit * 45) * 1.2 + puls * 6 + (w.schnell > 0 ? 2.5 : 0);
        for (const [n, farbe] of [[1, '#ff7a00'], [0.55, '#fff3a0']]) { c.fillStyle = farbe; c.beginPath(); c.moveTo(-2.4 * n, 5.4); c.quadraticCurveTo(0, 6 + flamme * 2 * n, 2.4 * n, 5.4); c.fill(); }
        c.lineJoin = 'round'; c.strokeStyle = '#0b3a44'; c.lineWidth = 0.7; c.fillStyle = w.muede > 0 ? '#7a8f96' : '#12c2a0'; c.beginPath(); c.moveTo(-3, -1); c.lineTo(-8.4, 5.4); c.lineTo(-7.6, 7); c.lineTo(-2.6, 5); c.lineTo(2.6, 5); c.lineTo(7.6, 7); c.lineTo(8.4, 5.4); c.lineTo(3, -1); c.closePath(); c.fill(); c.stroke();
        for (let i = 1; i < w.level; i += 1) { const a = (i % 2 ? -1 : 1) * (4.6 + Math.floor((i - 1) / 2) * 1.3); c.fillStyle = '#7ff3ff'; c.beginPath(); c.roundRect(a - 0.5, -1.5 + Math.abs(a) * 0.35, 1, 4, 0.5); c.fill(); }
        c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, -10); c.bezierCurveTo(5.6, -5, 5.2, 3, 3, 6); c.lineTo(-3, 6); c.bezierCurveTo(-5.2, 3, -5.6, -5, 0, -10); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#0d5560'; c.beginPath(); c.arc(0, -0.8, 3.5, 0, 7); c.fill(); c.drawImage(zelle, -4.6, -5.4, 9.2, 9.2);
        for (const a of [-1.05, 1.05]) { c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(a, -1.3, 0.8, 1, 0, 0, 7); c.fill(); c.fillStyle = '#0c2b2b'; c.beginPath(); c.arc(a + z.neigung * 0.25, -1.5, 0.45, 0, 7); c.fill(); } c.strokeStyle = '#0c2b2b'; c.lineWidth = 0.4; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 0.9, 0.3, 2.84); c.stroke();
        c.restore();
      }
      if (z.schild) { c.strokeStyle = '#9fe8ff'; c.fillStyle = 'rgba(140,230,255,.2)'; c.lineWidth = 1 * s; c.beginPath(); c.arc(X(z.x), Y(sy - 1), (11.5 + Math.sin(zeit * 4) * 0.4) * s, 0, 7); c.fill(); c.stroke(); }

      for (const t of teile) { t.rest -= dt; t.x += t.vx * dt; t.y += (t.vy + 20) * dt; c.globalAlpha = Math.max(0, t.rest / 0.55); c.fillStyle = t.farbe; c.beginPath(); c.arc(X(t.x), Y(t.y), 1 * s, 0, 7); c.fill(); } teile = teile.filter((t) => t.rest > 0); c.globalAlpha = 1;
      if (flucht > 0) { const g = c.createLinearGradient(0, h, 0, h * 0.78); g.addColorStop(0, `rgba(255,220,0,${flucht * 0.55})`); g.addColorStop(1, 'rgba(255,220,0,0)'); c.fillStyle = g; c.fillRect(-20, h * 0.78, b + 40, h * 0.25); }
      if (blitz) { c.fillStyle = blitz > 0 ? `rgba(255,255,255,${blitz * 0.3})` : `rgba(255,235,60,${-blitz * 0.4})`; c.fillRect(-20, -20, b + 40, h + 40); }
      if (w.still.rest > 0) { c.fillStyle = 'rgba(80,120,255,.18)'; c.fillRect(-20, -20, b + 40, h + 40); }
    },
  };
}

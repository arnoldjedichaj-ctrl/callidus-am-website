// Zeichnet die Rutschpartie: ein gewundener Tunnel in Perspektive, nur mit Canvas.
import { SICHTWEITE, BOSS_VORAUS } from '../rutsche.js';
import { zeichneErreger, zeichneAbwehrzelle } from './weich.js';
import { symbolbild } from './symbole.js';

const BAHN = 2.3; const NAH = 5.2; const RADIUS = 5.7; const MITTE = 3.1; const RING = 3;
const zahl = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const misch = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
const figur = (g, tu) => { const l = Object.assign(document.createElement('canvas'), { width: g, height: g }); const c = l.getContext('2d'); c.translate(g / 2, g / 2); tu(c); return l; };

export function erstelleRutsche(leinwand, welt, ruhig = false) {
  const c = leinwand.getContext('2d'); const { farben } = welt.region; const boss = welt.erreger[welt.region.boss].boss;
  const f = { boden: zahl(farben.boden), zelle: zahl(farben.zelle), nacht: zahl(farben.nacht), rand: zahl(farben.rand), weg: zahl('#ffb866'), weg2: zahl('#ff9d3f') };
  const bilder = {};
  for (const t of new Set([welt.region.boss, ...welt.region.phasen.flatMap((p) => p.arten)])) bilder[t] = figur(200, (x) => { x.shadowColor = 'rgba(40,0,20,.6)'; x.shadowBlur = 14; zeichneErreger(x, t, 66, welt.erreger[t].farbe); });
  const bossbild = figur(520, (x) => zeichneErreger(x, welt.region.boss, 200, boss.farbe)); const bossbild2 = figur(520, (x) => zeichneErreger(x, welt.region.boss, 200, boss.farbe2)); 
  const zelle = figur(260, (x) => zeichneAbwehrzelle(x, 84));
  // Gute Bakterien: freundlich, grün und deutlich anders als alles, was wehtut.
  const gut = figur(120, (x) => {
    x.rotate(-0.35); x.shadowColor = '#eaff7a'; x.shadowBlur = 16; const g = x.createLinearGradient(0, -20, 0, 22); g.addColorStop(0, '#d9ff8a'); g.addColorStop(1, '#37b52c'); x.fillStyle = g; x.beginPath(); x.roundRect(-36, -20, 72, 40, 20); x.fill(); x.shadowBlur = 0; x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.stroke();
    x.fillStyle = '#12330d'; x.beginPath(); x.arc(-9, -3, 4.2, 0, 7); x.arc(11, -3, 4.2, 0, 7); x.fill(); x.strokeStyle = '#12330d'; x.lineWidth = 3.4; x.lineCap = 'round'; x.beginPath(); x.arc(1, 2, 8, 0.4, 2.7); x.stroke();
  });
  let b = 1; let h = 1; let punkt = 1; let fok = 1; let hor = 1; let kam = 1; let schraeg = 0; let wackeln = 0; let blitz = 0; let zuletzt = 0; let teile = [];

  const kurve = (z) => Math.sin(z * 0.021) * 9 + Math.sin(z * 0.0083 + 1) * 15;
  const huegel = (z) => Math.sin(z * 0.017 + 2) * 3.2;
  const erzeuge = (x, y, vor, farbe, n, kraft) => { for (let i = 0; i < (ruhig ? n / 3 : n) && teile.length < 170; i += 1) { const a = Math.random() * 6.28; const v = kraft * (0.3 + Math.random() * 0.7); teile.push({ x, y, z: vor, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1.5, vz: Math.random() * 4, rest: 0.6, farbe }); } };

  return {
    leinwand,
    groesse(breite, hoehe, dpr) {
      b = breite; h = hoehe; punkt = Math.min(dpr, 1.75); leinwand.width = Math.round(b * punkt); leinwand.height = Math.round(h * punkt);
      const s = Math.min(b * 0.94 / (3 * BAHN), h * 0.13); fok = s * NAH; hor = h * 0.36; kam = (h * 0.7 - hor) / s;
    },
    wackeln: () => (ruhig ? 0 : wackeln),
    figur: (w) => [b / 2 + w.spieler.x * b * 0.24, h * 0.64],
    ereignis(e, w) {
      const s = w.spieler; const x = s.x * BAHN;
      if (e.art === 'energie') erzeuge(x, s.y + 0.8, 0, '#d9ff8a', 5, 4);
      if (e.art === 'besiegt' && !e.boss) erzeuge(e.x * BAHN, e.y, e.z, welt.erreger[e.typ].farbe, 16, 7);
      if (e.art === 'besiegt' && e.boss) { erzeuge((w.boss?.x || 0) * BAHN, 3, BOSS_VORAUS * 0.7, boss.farbe, 60, 16); wackeln = 1; }
      if (e.art === 'getroffen') { erzeuge(x, 0.8, 0, '#ff5a6b', 16, 6); wackeln = 0.7; blitz = 1; }
      if (e.art === 'karte') erzeuge(x, 1, 0, e.note === 'riskant' ? '#ff8a00' : '#19e07a', 22, 7);
      if (e.art === 'schutz' || e.art === 'kette') erzeuge(x, 1, 0, '#ffffff', 24, 8);
      if (e.art === 'antibiotikum') { blitz = -1; wackeln = 0.4; }
      if (e.art === 'wandel') wackeln = 0.8;
    },
    zeichne(w, { zeit }) {
      const dt = Math.min(0.05, Math.max(0, zeit - zuletzt)); zuletzt = zeit; const s = w.spieler; const { weg } = w;
      wackeln = Math.max(0, wackeln - dt * 2.2); blitz = blitz > 0 ? Math.max(0, blitz - dt * 3) : Math.min(0, blitz + dt * 2);
      schraeg += ((s.spur - s.x) - schraeg) * Math.min(1, dt * 14);
      const k0 = kurve(weg); const h0 = huegel(weg); const kx = s.x * BAHN * 0.42; const wa = ruhig ? 0 : wackeln * 9;
      const cx = b / 2 + (Math.random() - 0.5) * wa; const cy = hor + (Math.random() - 0.5) * wa;
      // Steigung am Standort herausrechnen, damit der Weg vor der Figur immer gerade beginnt.
      const k1 = (kurve(weg + 1) - k0); const h1 = (huegel(weg + 1) - h0);
      const P = (x, y, vor) => { const m = fok / (vor + NAH); const q = Math.max(0, vor); return [cx + (x - kx + kurve(weg + q) - k0 - k1 * q) * m, cy + (kam - y - (huegel(weg + q) - h0 - h1 * q)) * m, m]; };
      const nebel = (vor) => Math.min(1, Math.max(0, vor / SICHTWEITE)) ** 0.8;
      c.setTransform(punkt, 0, 0, punkt, 0, 0); c.fillStyle = farben.boden; c.fillRect(0, 0, b, h);

      // Wand: von nah nach fern, jeder Ring liegt vor dem vorigen.
      const erster = Math.floor(weg / RING); const puls = w.weg < w.welleBis ? Math.sin(zeit * 16) * 0.35 : Math.sin(zeit * 1.6) * 0.1; const ringe = Math.floor(SICHTWEITE / RING);
      const kreis = (n) => { const vor = Math.max(-3.6, n * RING - weg); const [x, y, m] = P(0, MITTE, vor); return [x, y, (RADIUS + Math.sin(n * 1.05) * 0.42 + puls * Math.sin(n * 0.5 - zeit * 5)) * m, m, vor]; };
      for (let i = 0; i <= ringe; i += 1) {
        const n = erster + i; const [x, y, r, m, vor] = kreis(n); const t = nebel(vor);
        c.fillStyle = misch(n % 2 ? f.boden : f.zelle, f.nacht, 0.12 + t * 0.86); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
        // Nur den sichtbaren Streifen füllen: Was der nächste Ring überdeckt, bleibt ausgespart.
        if (i < ringe) { const [nx, ny, nr] = kreis(n + 1); if (nr > 2) { c.moveTo(nx + nr - 1, ny); c.arc(nx, ny, nr - 1, 0, Math.PI * 2); } }
        c.fill('evenodd');
        if (n % 2 === 0 && vor < 48) { // Zotten
          c.fillStyle = misch(f.rand, f.nacht, 0.06 + t * 0.9);
          for (let j = 0; j < 9; j += 1) { const a = Math.PI + (j + 0.5) / 9 * Math.PI + Math.sin(zeit * 1.4 + j + n) * 0.03; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.97, y + Math.sin(a) * r * 0.97, 0.36 * m, 0, 7); c.fill(); }
        }
      }
      // Weg mit drei Bahnen.
      const halb = BAHN * 1.5; const schritt = 3; const start = Math.floor(weg / schritt);
      for (let i = Math.floor(SICHTWEITE / schritt); i >= -1; i -= 1) {
        const z1 = Math.max(-3.8, (start + i) * schritt - weg); const z2 = (start + i + 1) * schritt - weg; if (z2 <= z1) continue; const t = nebel(z2);
        const [ax, ay, am] = P(0, 0, z1); const [bx, by, bm] = P(0, 0, z2);
        c.fillStyle = misch((start + i) % 2 ? f.weg : f.weg2, f.nacht, t * 0.95); c.beginPath(); c.moveTo(ax - halb * am, ay + 1); c.lineTo(ax + halb * am, ay + 1); c.lineTo(bx + halb * bm, by); c.lineTo(bx - halb * bm, by); c.fill();
        c.fillStyle = misch([255, 244, 214], f.nacht, 0.15 + t * 0.85);
        for (const l of [-1.5, -0.5, 0.5, 1.5]) { if (Math.abs(l) < 1 && (start + i) % 2) continue; const d = Math.abs(l) > 1 ? 0.09 : 0.045; const u = l * BAHN; c.beginPath(); c.moveTo(ax + (u - d) * am, ay); c.lineTo(ax + (u + d) * am, ay); c.lineTo(bx + (u + d) * bm, by); c.lineTo(bx + (u - d) * bm, by); c.fill(); }
      }
      for (const x of w.warnungen) { // Hier landet gleich ein Tröpfchen.
        c.globalAlpha = 0.3 + 0.3 * Math.sin(zeit * 28); c.fillStyle = x.falte ? '#ffffff' : '#ff0040';
        for (const q of x.spuren) { const [ax, ay, am] = P(q * BAHN, 0.02, 3); const [bx, by, bm] = P(q * BAHN, 0.02, BOSS_VORAUS); const d = BAHN * 0.44; c.beginPath(); c.moveTo(ax - d * am, ay); c.lineTo(ax + d * am, ay); c.lineTo(bx + d * bm, by); c.lineTo(bx - d * bm, by); c.fill(); } c.globalAlpha = 1;
      }

      const schatten = (x, vor, r) => { const [u, v, m] = P(x, 0.02, vor); c.fillStyle = 'rgba(60,10,0,.34)'; c.beginPath(); c.ellipse(u, v, r * m, r * m * 0.3, 0, 0, 7); c.fill(); };
      const bild = (l, x, y, vor, gr, dreh = 0) => { const [u, v, m] = P(x, y, vor); const n = gr * m; if (n < 1) return; if (dreh) { c.save(); c.translate(u, v); c.rotate(dreh); c.drawImage(l, -n / 2, -n / 2, n, n); c.restore(); } else c.drawImage(l, u - n / 2, v - n / 2, n, n); };
      const zeichneSpieler = () => {
        schatten(s.x * BAHN, 0, 0.62 * (1 - s.y * 0.2));
        if (s.unverwundbar > 0 && Math.floor(zeit * 14) % 2) return;
        const [u, v, m0] = P(s.x * BAHN, 0.75 + s.y + Math.sin(zeit * 14) * 0.05, 0); const m = m0 * 0.66; c.save(); c.translate(u, v); c.rotate(schraeg * 0.5); c.scale(1 - Math.min(0.12, s.y * 0.06), 1 + Math.min(0.12, s.y * 0.06));
        const n = 3.1 * m; c.save(); c.rotate(zeit * 1.4); c.drawImage(zelle, -n / 2, -n / 2, n, n); c.restore();
        c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(-0.28 * m, -0.12 * m, 0.21 * m, 0.27 * m, 0, 0, 7); c.ellipse(0.28 * m, -0.12 * m, 0.21 * m, 0.27 * m, 0, 0, 7); c.fill();
        const bx = schraeg * 0.12 * m; c.fillStyle = '#0c2b2b'; c.beginPath(); c.arc(-0.28 * m + bx, -0.14 * m, 0.11 * m, 0, 7); c.arc(0.28 * m + bx, -0.14 * m, 0.11 * m, 0, 7); c.fill();
        c.strokeStyle = '#0c2b2b'; c.lineWidth = 0.075 * m; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0.2 * m, 0.24 * m, 0.25, 2.9); c.stroke();
        if (w.schutz > 0 && (w.schutz > 1.2 || Math.floor(zeit * 10) % 2)) { c.strokeStyle = '#d9ff8a'; c.fillStyle = 'rgba(200,255,120,.26)'; c.lineWidth = 0.1 * m; c.beginPath(); c.arc(0, 0, 1.35 * m, 0, 7); c.fill(); c.stroke(); for (let i = 0; i < 5; i += 1) { const a = zeit * 4 + i * 1.2566; c.drawImage(gut, Math.cos(a) * 1.35 * m - 0.4 * m, Math.sin(a) * 1.35 * m - 0.4 * m, 0.8 * m, 0.8 * m); } }
        if (w.magnet > 0) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.setLineDash([0.25 * m, 0.25 * m]); c.lineDashOffset = -zeit * 60; c.lineWidth = 0.06 * m; c.beginPath(); c.arc(0, 0, 1.65 * m, 0, 7); c.stroke(); c.setLineDash([]); }
        c.restore();
      };
      const liste = w.dinge.filter((d) => d.art !== 'welle' && d.z - weg < SICHTWEITE && d.z - weg > -3.6).sort((x, y) => y.z - x.z); let gezeichnet = false;
      const zeichneBoss = () => {
        const q = w.boss; if (!q || q.tot) return; const an = Math.min(1, q.alter / 1.2); const gr = 13 * (1 + (q.treffer > 0 ? 0.05 : 0) + Math.sin(zeit * 3) * 0.02);
        schatten(q.x * BAHN, BOSS_VORAUS, 3.6); bild(q.gewandelt ? bossbild2 : bossbild, q.x * BAHN * 0.7, 4.4 + Math.sin(zeit * 2.2) * 0.3 + (1 - an) * 9, BOSS_VORAUS + 0.5, gr, Math.sin(zeit * 1.7) * 0.14);
      };
      let bossDran = Boolean(w.boss);
      for (const d of liste) {
        const vor = d.z - weg; const x = d.x * BAHN;
        if (bossDran && vor < BOSS_VORAUS) { zeichneBoss(); bossDran = false; }
        if (!gezeichnet && vor < 0) { zeichneSpieler(); gezeichnet = true; }
        c.globalAlpha = d.beruehrt ? 0.35 : Math.min(1, (SICHTWEITE - vor) / 22);
        if (d.art === 'falte') {
          const [ax, ay, am] = P(0, 0, vor + 0.7); const [, by] = P(0, 0.75, vor); const [ux, uy, um] = P(0, 0, vor - 0.5); const g = c.createLinearGradient(0, by, 0, uy); g.addColorStop(0, '#fff0f6'); g.addColorStop(0.35, '#ff6fa5'); g.addColorStop(1, '#a3154f');
          c.fillStyle = g; c.beginPath(); c.moveTo(ux - halb * um, uy); c.quadraticCurveTo(ax - halb * am, by, ax - halb * am * 0.9, by); c.lineTo(ax + halb * am * 0.9, by); c.quadraticCurveTo(ax + halb * am, by, ux + halb * um, uy); c.fill();
          if (vor > 0) { c.strokeStyle = '#ffffff'; c.lineWidth = 0.16 * um; c.lineCap = 'round'; c.lineJoin = 'round'; for (const l of [-1, 0, 1]) { const px = ux + l * BAHN * um; const py = (by + uy) / 2 + 0.12 * um; c.beginPath(); c.moveTo(px - 0.3 * um, py); c.lineTo(px, py - 0.28 * um); c.lineTo(px + 0.3 * um, py); c.stroke(); } }
        } else if (d.art === 'gut') { bild(gut, x, 0.75 + d.y + Math.sin(zeit * 5 + d.id) * 0.08, vor, 1.35); } else if (d.art === 'symbol') { schatten(x, vor, 0.7); bild(symbolbild(d.karte), x, 1.25 + Math.sin(zeit * 4) * 0.1, vor, 2.5); } else {
          schatten(x, vor, 0.75); const virus = w.erreger[d.typ].art === 'virus'; const [u, v, m] = P(x, 0.03, vor);
          c.strokeStyle = virus ? '#ff2f8e' : '#fff04a'; c.lineWidth = Math.max(1, 0.11 * m); c.beginPath(); if (virus) { c.moveTo(u, v - 0.42 * m); c.lineTo(u + 1.05 * m, v + 0.26 * m); c.lineTo(u - 1.05 * m, v + 0.26 * m); c.closePath(); } else c.ellipse(u, v, 0.98 * m, 0.33 * m, 0, 0, 7); c.stroke();
          bild(bilder[d.typ], x, 0.98 + Math.sin(zeit * 4 + d.id) * 0.07, vor, 2.7, virus ? zeit * 1.2 + d.id : Math.sin(zeit * 3 + d.id) * 0.25);
          if (d.nach !== undefined && Math.abs(d.nach - d.x) > 0.1 && vor < 55) { const r = Math.sign(d.nach - d.x); const [px, py, pm] = P(x + r * 1.25, 1, vor); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(px + r * 0.42 * pm, py); c.lineTo(px, py - 0.34 * pm); c.lineTo(px, py + 0.34 * pm); c.fill(); }
        }
        c.globalAlpha = 1;
      }
      if (bossDran) zeichneBoss(); if (!gezeichnet) zeichneSpieler();
      for (const t of w.wuerfe) { const q = 1 - t.rest / t.dauer; bild(gut, (t.x + ((w.boss?.x || 0) - t.x) * q) * BAHN, 1 + 2.2 * q + Math.sin(q * 3.14) * 1.5, BOSS_VORAUS * q, 1.6, q * 9); }
      for (const t of teile) { t.rest -= dt; t.x += t.vx * dt; t.y += t.vy * dt; t.z += t.vz * dt; t.vy -= 9 * dt; const [u, v, m] = P(t.x, t.y, t.z); c.globalAlpha = Math.max(0, t.rest / 0.6); c.fillStyle = t.farbe; c.beginPath(); c.arc(u, v, 0.13 * m, 0, 7); c.fill(); } c.globalAlpha = 1; teile = teile.filter((t) => t.rest > 0);
      if (w.weg < w.welleBis && !ruhig) { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; for (let i = 0; i < 16; i += 1) { const a = i * 0.393 + 0.2; const q = ((zeit * 2.2 + i * 0.37) % 1); const r1 = Math.max(b, h) * (0.16 + q * 0.6); c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * r1 * 1.18, cy + Math.sin(a) * r1 * 1.18); c.stroke(); } }
      if (blitz) { c.fillStyle = blitz > 0 ? `rgba(255,0,50,${blitz * 0.28})` : `rgba(255,235,60,${-blitz * 0.4})`; c.fillRect(0, 0, b, h); }
      if (w.still.rest > 0) { c.fillStyle = 'rgba(90,170,230,.18)'; c.fillRect(0, 0, b, h); }
    },
  };
}

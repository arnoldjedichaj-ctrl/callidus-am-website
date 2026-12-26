import { helferPositionen, WELT_RADIUS, artErkennbar, naechsteGefahr } from '../regeln.js';
import { symbolbild, symbolzustand } from './symbole.js';

// Stufe 2 „Achtsamkeit“: weiche Formen, Licht und Bewegung.
const S = 3; // Vorgezeichnete Figuren in dreifacher Größe, damit sie scharf bleiben.
const flaeche = (b, h = b) => Object.assign(document.createElement('canvas'), { width: Math.ceil(b), height: Math.ceil(h) });
const mische = (hex, ziel, t) => {
  const z = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = z(hex); const b = z(ziel);
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
};

function kugel(c, x, y, rx, ry, farbe) {
  const g = c.createRadialGradient(x - rx * 0.35, y - ry * 0.4, rx * 0.1, x, y, Math.max(rx, ry) * 1.05);
  g.addColorStop(0, mische(farbe, '#ffffff', 0.65)); g.addColorStop(0.45, farbe); g.addColorStop(1, mische(farbe, '#2a0f2c', 0.5));
  c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill();
}

export function zeichneErreger(c, typ, r, farbe) {
  c.lineCap = 'round';
  if (typ === 'rhino') {
    for (let i = 0; i < 10; i += 1) { const a = (i / 10) * 6.283; kugel(c, Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, r * 0.27, r * 0.27, farbe); }
    kugel(c, 0, 0, r * 0.82, r * 0.82, farbe);
    c.strokeStyle = 'rgba(70,45,140,.35)'; c.lineWidth = r * 0.07; c.beginPath();
    for (let i = 0; i < 5; i += 1) { const a = i * 1.2566 - 1.57; c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75); } c.stroke();
  } else if (typ === 'influenza') {
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * 6.283; const lang = i % 2 ? 1.12 : 1.2;
      c.strokeStyle = i % 4 ? mische(farbe, '#ffffff', 0.35) : '#84d7ff'; c.lineWidth = r * 0.1;
      c.beginPath(); c.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); c.lineTo(Math.cos(a) * r * lang, Math.sin(a) * r * lang); c.stroke();
      c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(Math.cos(a) * r * lang, Math.sin(a) * r * lang, r * 0.09, 0, 7); c.fill();
    }
    kugel(c, 0, 0, r * 0.84, r * 0.84, farbe);
    c.strokeStyle = 'rgba(110,20,60,.4)'; c.lineWidth = r * 0.1;
    for (let i = -1; i <= 1; i += 1) { c.beginPath(); c.moveTo(-r * 0.35, i * r * 0.26); c.quadraticCurveTo(0, i * r * 0.26 + r * 0.14, r * 0.35, i * r * 0.26); c.stroke(); }
  } else if (typ === 'pneumo') {
    c.fillStyle = 'rgba(255,240,200,.22)'; c.beginPath(); c.ellipse(0, 0, r * 1.32, r * 0.92, 0, 0, 7); c.fill();
    kugel(c, -r * 0.5, 0, r * 0.62, r * 0.55, farbe); kugel(c, r * 0.5, 0, r * 0.62, r * 0.55, farbe);
  } else if (typ === 'rota') {
    c.strokeStyle = mische(farbe, '#ffffff', 0.45); c.lineWidth = r * 0.17;
    for (let i = 0; i < 12; i += 1) { const a = (i / 12) * 6.283; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); c.lineTo(Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08); c.stroke(); }
    kugel(c, 0, 0, r * 0.88, r * 0.88, farbe); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = r * 0.1; c.beginPath(); c.arc(0, 0, r * 0.55, 0, 7); c.stroke();
  } else if (typ === 'noro') {
    kugel(c, 0, 0, r * 0.9, r * 0.9, farbe);
    for (let i = 0; i < 9; i += 1) { const a = i * 0.785; const q = i === 8 ? 0 : 0.68; c.fillStyle = 'rgba(0,70,75,.45)'; c.beginPath(); c.arc(Math.cos(a) * r * q, Math.sin(a) * r * q, r * 0.17, 0, 7); c.fill(); }
  } else if (typ === 'campylo') {
    const zug = () => { c.beginPath(); c.moveTo(-r * 1.05, -r * 0.1); c.bezierCurveTo(-r * 0.6, -r * 1.1, -r * 0.25, -r * 0.3, 0, 0); c.bezierCurveTo(r * 0.25, r * 0.3, r * 0.6, r * 1.1, r * 1.05, r * 0.1); c.stroke(); };
    c.strokeStyle = mische(farbe, '#2a0f2c', 0.45); c.lineWidth = r * 0.72; zug(); c.strokeStyle = farbe; c.lineWidth = r * 0.52; zug(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = r * 0.12; zug();
  } else if (typ === 'staph' || typ === 'mrsa') {
    if (typ === 'mrsa') { c.strokeStyle = mische(farbe, '#ffffff', 0.5); c.lineWidth = r * 0.12; for (let i = 0; i < 11; i += 1) { const a = i * 0.571; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); c.lineTo(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25); c.stroke(); } }
    [[-0.5, -0.5], [0.1, -0.62], [0.62, -0.25], [-0.68, 0.1], [0.55, 0.4], [-0.35, 0.6], [0.15, 0.68], [0, 0]].forEach(([x, y]) => kugel(c, x * r, y * r, r * 0.42, r * 0.42, farbe));
  } else if (typ === 'pilz') {
    c.lineCap = 'round';
    for (let i = 0; i < 7; i += 1) {
      const a = i * 0.898; const [x, y] = [Math.cos(a), Math.sin(a)]; const f = i % 2 ? farbe : mische(farbe, '#7f6cff', 0.35);
      c.strokeStyle = 'rgba(40,20,90,.55)'; c.lineWidth = r * 0.36; c.beginPath(); c.moveTo(0, 0); c.lineTo(x * r, y * r); c.stroke();
      c.strokeStyle = f; c.lineWidth = r * 0.22; c.beginPath(); c.moveTo(0, 0); c.lineTo(x * r, y * r); c.moveTo(x * r * 0.6, y * r * 0.6); c.lineTo((x * 0.75 - y * 0.4) * r, (y * 0.75 + x * 0.4) * r); c.stroke();
      kugel(c, x * r, y * r, r * 0.2, r * 0.2, f);
    }
    kugel(c, 0, 0, r * 0.45, r * 0.45, farbe);
  } else {
    if (typ === 'salmonella') { c.strokeStyle = mische(farbe, '#1a3000', 0.25); c.lineWidth = r * 0.1; for (let i = -1; i <= 1; i += 1) { c.beginPath(); c.moveTo(-r * 0.7, i * r * 0.2); c.bezierCurveTo(-r * 1.1, i * r * 0.6 - r * 0.2, -r * 1.3, i * r * 0.5 + r * 0.3, -r * 1.65, i * r * 0.6); c.stroke(); } }
    const g = c.createLinearGradient(0, -r * 0.55, 0, r * 0.55);
    g.addColorStop(0, mische(farbe, '#ffffff', 0.5)); g.addColorStop(0.5, farbe); g.addColorStop(1, mische(farbe, '#123018', 0.5));
    c.strokeStyle = g; c.lineWidth = r * 1; c.beginPath(); c.moveTo(-r * 0.6, 0.01); c.lineTo(r * 0.6, 0); c.stroke();
    c.fillStyle = 'rgba(30,80,40,.3)'; c.beginPath(); c.ellipse(r * 0.1, r * 0.05, r * 0.42, r * 0.16, 0.2, 0, 7); c.fill();
  }
}

export function zeichneAbwehrzelle(c, r) {
  c.fillStyle = 'rgba(114,242,180,.18)'; c.beginPath(); c.arc(0, 0, r * 1.45, 0, 7); c.fill();
  c.beginPath();
  for (let i = 0; i <= 60; i += 1) { const a = (i / 60) * 6.283; const q = r * (1.04 + Math.sin(a * 7) * 0.07); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  const g = c.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.1);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#a8f5d2'); g.addColorStop(1, '#3aa57c');
  c.fillStyle = g; c.fill();
  c.fillStyle = 'rgba(40,110,120,.55)';
  [[-0.28, 0.16, 0.3], [0.18, 0.3, 0.27], [0.32, -0.12, 0.28]].forEach(([x, y, q]) => { c.beginPath(); c.arc(x * r, y * r, q * r, 0, 7); c.fill(); });
}

// Gesicht der Abwehrzelle: in jeder Welt und Grafikstufe dasselbe, damit man sich sofort wiederfindet.
export function zeichneGesicht(c, m, blick = 0, offen = false) {
  for (const e of [-0.32, 0.32]) { c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(e * m, -0.15 * m, 0.24 * m, 0.3 * m, 0, 0, 7); c.fill(); c.fillStyle = '#0c2b2b'; c.beginPath(); c.arc(e * m + blick * 0.07 * m, -0.15 * m, 0.13 * m, 0, 7); c.fill(); }
  c.fillStyle = '#0c2b2b'; c.beginPath(); if (offen) c.ellipse(0, 0.36 * m, 0.24 * m, 0.2 * m, 0, 0, 7); else c.ellipse(0, 0.3 * m, 0.22 * m, 0.09 * m, 0, 0, Math.PI); c.fill();
}
// Helle und dunkle Kontur, damit sich die Figur von jedem Hintergrund abhebt.
export function zeichneKontur(c, m) { c.strokeStyle = '#06302f'; c.lineWidth = m * 0.3; c.beginPath(); c.arc(0, 0, m * 1.12, 0, 7); c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = m * 0.15; c.stroke(); }

function figur(r, rand, male) {
  const n = (r * 2 + rand * 2) * S; const l = flaeche(n); const c = l.getContext('2d');
  c.translate(n / 2, n / 2); c.scale(S, S); male(c);
  l.halb = n / S / 2;
  return l;
}

const FIGUR = 1.5; // nur das Bild ist größer, die Trefferfläche bleibt gleich

export function erstelleWeich(leinwand, welt) {
  const c = leinwand.getContext('2d'); const { farben } = welt.region; const bossart = welt.region.boss; const bd = welt.erreger[bossart].boss;
  const figuren = {}; const hell = {};
  for (const [typ, d] of Object.entries(welt.erreger)) {
    figuren[typ] = figur(d.radius, 8, (x) => zeichneErreger(x, typ, d.radius, d.farbe));
    hell[typ] = figur(d.radius, 8, (x) => { zeichneErreger(x, typ, d.radius, d.farbe); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(-60, -60, 120, 120); });
  }
  const boss = (f) => figur(64, 34, (x) => zeichneErreger(x, bossart, 64, f));
  figuren.boss = boss(bd.farbe); figuren.boss2 = boss(bd.farbe2);
  const spieler = figur(17, 12, (x) => zeichneAbwehrzelle(x, 17));
  const helfer = figur(12, 4, (x) => { kugel(x, 0, 0, 12, 12, '#84d7ff'); x.fillStyle = 'rgba(30,80,130,.45)'; x.beginPath(); x.arc(2, 2, 5.5, 0, 7); x.fill(); });
  const zelle = (f, kern) => figur(30, 6, (x) => { kugel(x, 0, 0, 30, 28, f); x.fillStyle = kern; x.beginPath(); x.ellipse(4, 3, 11, 10, 0, 0, 7); x.fill(); });
  const gesund = zelle(farben.koerper, 'rgba(150,20,80,.75)'); const krank = zelle('#e6189a', 'rgba(255,120,160,.9)');
  const tropfen = figur(6, 6, (x) => { x.shadowColor = '#f4c56a'; x.shadowBlur = 14; kugel(x, 0, 0, 5, 5, '#f4c56a'); });

  const herz = figur(15, 8, (x) => { x.shadowColor = '#19e07a'; x.shadowBlur = 24; kugel(x, 0, 0, 14, 14, '#19e07a'); x.shadowBlur = 0; x.fillStyle = '#fff'; x.fillRect(-7, -2.5, 14, 5); x.fillRect(-2.5, -7, 5, 14); });

  // Schleimhaut als kachelbares Zellmuster.
  const boden = flaeche(420); const b = boden.getContext('2d');
  const alpha = (hex, a) => `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`;
  b.fillStyle = farben.boden; b.fillRect(0, 0, 420, 420);
  let saat = 5; const z = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
  for (let y = 0; y < 6; y += 1) for (let x = 0; x < 6; x += 1) {
    const px = x * 70 + (y % 2) * 35 + z() * 8; const py = y * 70 + 30 + z() * 8; const r = 34 + z() * 5; const t = 0.1 + z() * 0.12;
    for (const ox of [-420, 0, 420]) for (const oy of [-420, 0, 420]) {
      const g = b.createRadialGradient(px + ox - 8, py + oy - 10, 4, px + ox, py + oy, r);
      g.addColorStop(0, alpha(farben.zelle, t + 0.34)); g.addColorStop(0.85, alpha(farben.zelle, t + 0.08)); g.addColorStop(1, alpha(farben.zelle, 0));
      b.fillStyle = g; b.beginPath(); b.arc(px + ox, py + oy, r, 0, 7); b.fill();
    }
  }
  const muster = c.createPattern(boden, 'repeat');
  let mass = 1; let breite = 1; let hoehe = 1; let punkt = 1; let schein;

  return {
    groesse(bw, h, dpr) {
      leinwand.width = Math.round(bw * dpr); leinwand.height = Math.round(h * dpr);
      breite = bw; hoehe = h; punkt = dpr; mass = Math.sqrt(bw * h) / 760;
      schein = c.createRadialGradient(bw / 2, h / 2, Math.min(bw, h) * 0.2, bw / 2, h / 2, Math.hypot(bw, h) * 0.56);
      schein.addColorStop(0, 'rgba(255,220,200,.10)'); schein.addColorStop(0.5, 'rgba(40,10,35,.05)'); schein.addColorStop(1, 'rgba(10,0,14,.5)');
    },
    zeichne(w, { effekte, zeit }) {
      const s = w.spieler; const wa = effekte.wackeln() * 9;
      const kx = s.x + (Math.random() - 0.5) * wa; const ky = s.y + (Math.random() - 0.5) * wa;
      const sichtbar = (o, r) => Math.abs(o.x - kx) < breite / mass / 2 + r && Math.abs(o.y - ky) < hoehe / mass / 2 + r;
      const male = (l, x, y, dreh = 0, gr = 1, gh = gr) => {
        c.save(); c.translate(x, y); c.rotate(dreh); c.scale(gr, gh); c.drawImage(l, -l.halb, -l.halb, l.halb * 2, l.halb * 2); c.restore();
      };
      const schatten = (x, y, r) => { c.fillStyle = 'rgba(35,6,30,.28)'; c.beginPath(); c.ellipse(x + 3, y + r * 0.75, r, r * 0.45, 0, 0, 7); c.fill(); };
      c.setTransform(punkt, 0, 0, punkt, 0, 0);
      c.fillStyle = farben.nacht; c.fillRect(0, 0, breite, hoehe);
      c.translate(breite / 2, hoehe / 2); c.scale(mass, mass); c.translate(-kx, -ky);
      c.save(); c.beginPath(); c.arc(0, 0, WELT_RADIUS, 0, 7); c.fillStyle = muster; c.fill();
      c.lineWidth = 26; c.strokeStyle = alpha(farben.rand, 0.35); c.stroke(); c.lineWidth = 7; c.strokeStyle = farben.rand; c.stroke(); c.restore();

      for (const f of w.flecken) {
        if (!sichtbar(f, f.r)) continue;
        if (f.warnung > 0) { c.fillStyle = 'rgba(255,255,255,.14)'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([9, 8]); c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill(); c.stroke(); c.setLineDash([]); continue; }
        c.globalAlpha = Math.min(1, f.rest); c.fillStyle = 'rgba(228,224,255,.42)'; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 9; i += 1) { const a = i * 0.698 + f.x; c.moveTo(f.x, f.y); c.quadraticCurveTo(f.x + Math.cos(a + 0.5) * f.r * 0.5, f.y + Math.sin(a + 0.5) * f.r * 0.5, f.x + Math.cos(a) * f.r * 0.92, f.y + Math.sin(a) * f.r * 0.92); } c.stroke(); c.globalAlpha = 1;
      }
      for (const q of w.zellen) {
        if (!sichtbar(q, 60)) continue;
        const puls = 1 + Math.sin(zeit * 2 + q.id) * 0.025;
        if (q.zustand === 'zerstoert') { c.globalAlpha = 0.16; male(gesund, q.x, q.y, q.id, 0.9); c.globalAlpha = 1; continue; }
        schatten(q.x, q.y, 27);
        if (q.zustand === 'befallen') {
          const drang = 1 - q.rest / 6;
          male(krank, q.x, q.y, 0, 1 + drang * 0.22 + Math.sin(zeit * (8 + drang * 20)) * 0.05);
          c.strokeStyle = '#ff9fc0'; c.lineWidth = 4; c.beginPath(); c.arc(q.x, q.y, 41, -1.57, -1.57 + 6.283 * (q.rest / 6)); c.stroke();
        } else male(gesund, q.x, q.y, 0, puls, 2 - puls);
      }
      for (const e of w.energie) if (sichtbar(e, 30)) male(e.herz ? herz : tropfen, e.x, e.y + Math.sin(zeit * 4 + e.x) * 2, 0, e.herz ? 1 + Math.sin(zeit * 6) * 0.1 : 1);
      for (const q of w.symbole) { const z = symbolzustand(q, zeit); if (!z.sichtbar || !sichtbar(q, 60)) continue; const n = 82 * z.mass; schatten(q.x, q.y, 24); c.drawImage(symbolbild(q.karte), q.x - n / 2, q.y - n / 2, n, n); }
      const kenntlich = artErkennbar(w);
      for (const g of w.gegner) {
        if (!sichtbar(g, g.r + 20)) continue;
        const { art } = w.erreger[g.typ]; const virus = art === 'virus';
        schatten(g.x, g.y, g.r * 0.9);
        if (kenntlich) {
          c.lineWidth = g.boss ? 4 : 2.2; c.strokeStyle = virus ? '#ff8fc4' : art === 'pilz' ? '#7dffb0' : '#ffee55'; c.beginPath();
          const q = g.r * 1.55 + (g.boss ? 0 : 3);
          if (virus) { c.moveTo(g.x, g.y - q * 1.12); c.lineTo(g.x + q, g.y + q * 0.72); c.lineTo(g.x - q, g.y + q * 0.72); c.closePath(); } else if (art === 'pilz') c.rect(g.x - q * 0.88, g.y - q * 0.88, q * 1.76, q * 1.76); else c.arc(g.x, g.y, q, 0, 7);
          c.stroke();
        }
        const bild = g.boss ? (g.gewandelt ? figuren.boss2 : figuren.boss) : (g.treffer > 0 ? hell : figuren)[g.typ];
        const atem = 1 + Math.sin(zeit * 5 + g.id) * 0.05;
        male(bild, g.x, g.y, virus ? g.dreh : Math.sin(g.dreh) * 0.5, atem * (g.boss ? g.r / 64 * (g.treffer > 0 ? 1.04 : 1) : g.r / w.erreger[g.typ].radius));
        if (g.schild > 0) { c.strokeStyle = '#fff'; c.lineWidth = 7; c.fillStyle = 'rgba(200,160,255,.28)'; c.beginPath(); c.arc(g.x, g.y, g.r * 1.4, 0, 7); c.fill(); c.stroke(); }
        if (g.resistent && !g.boss) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.setLineDash([5, 4]); c.beginPath(); c.arc(g.x, g.y, g.r * 1.25, 0, 7); c.stroke(); c.setLineDash([]); }
      }
      for (const q of w.kugeln) { c.fillStyle = '#1a0026'; c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.beginPath(); c.arc(q.x, q.y, q.r, 0, 7); c.fill(); c.stroke(); }
      const ziel = naechsteGefahr(w);
      if (ziel) { const a = Math.atan2(ziel.y - s.y, ziel.x - s.x); c.save(); c.translate(s.x, s.y); c.rotate(a); c.fillStyle = '#ff3b2f'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(56, 0); c.lineTo(39, -9); c.lineTo(43, 0); c.lineTo(39, 9); c.closePath(); c.fill(); c.stroke(); c.restore(); }
      c.lineCap = 'round';
      for (const p of w.geschosse) {
        const f = p.quelle === 'phagen' ? '#f4c56a' : '#c9ffe8';
        c.strokeStyle = f; c.globalAlpha = 0.4; c.lineWidth = 7; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); c.stroke();
        c.globalAlpha = 1; c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, 4, 0, 7); c.fill();
      }
      for (const h of helferPositionen(w)) male(helfer, h.x, h.y);
      if (s.unverwundbar <= 0 || Math.floor(zeit * 14) % 2) {
        schatten(s.x, s.y, 17 * FIGUR);
        const q = s.bewegt ? 0.09 : 0.03;
        c.save(); c.translate(s.x, s.y); c.scale(FIGUR, FIGUR); zeichneKontur(c, 17); c.restore();
        male(spieler, s.x, s.y, s.blick, FIGUR * (1 + q + Math.sin(zeit * 9) * q * 0.4), FIGUR * (1 - q));
        c.save(); c.translate(s.x, s.y); zeichneGesicht(c, 17 * FIGUR, Math.cos(s.blick)); c.restore();
      }
      for (const t of effekte.teile) { c.globalAlpha = Math.min(1, t.rest / t.dauer * 1.4); c.fillStyle = t.farbe; c.beginPath(); c.arc(t.x, t.y, t.r, 0, 7); c.fill(); }
      for (const r of effekte.ringe) { c.globalAlpha = r.rest / r.dauer; c.strokeStyle = r.farbe; c.lineWidth = 5; c.beginPath(); c.arc(r.x, r.y, (1 - r.rest / r.dauer) * r.weite, 0, 7); c.stroke(); }
      c.globalAlpha = 1;
      c.setTransform(punkt, 0, 0, punkt, 0, 0);
      c.fillStyle = schein; c.fillRect(0, 0, breite, hoehe);
      if (w.still.rest > 0) { c.fillStyle = 'rgba(90,170,230,.16)'; c.fillRect(0, 0, breite, hoehe); }
    },
    zerstoere() {},
  };
}

import { helferPositionen, WELT_RADIUS, artErkennbar, naechsteGefahr } from '../regeln.js';
import { symbolbild, symbolzustand } from './symbole.js';

// Stufe 1 „Reflex“: wenige Farben, grobe Pixel. Ein Pixel entspricht drei Welteinheiten.
const PX = 3;
const BILDER = {
  spieler: { f: { a: '#e8fff4', b: '#8ff0c4', c: '#2f8f6b', d: '#173d33' }, z: [
    '....cccc....', '..ccbbbbcc..', '.cbbaabbbbc.', '.cbaabbbbbc.', 'cbbabddbbbbc', 'cbbbdddddbbc', 'cbbbbdddbbbc', 'cbbbbbbdbbbc', '.cbbbbbbbbc.', '.cbbbbbbbbc.', '..ccbbbbcc..', '....cccc....'] },
  rhino: { f: { a: '#e6dcff', b: '#b9a2ff', c: '#6d53c7' }, z: [
    '...c...', '.cbbbc.', 'cbabbbc', '.bbbbb.', 'cbbbbbc', '.cbbbc.', '...c...'] },
  influenza: { f: { a: '#ffd3dd', b: '#ff6f91', c: '#a52c55' }, z: [
    'c...c...c', '.c.bbb.c.', '..bbbbb..', '.bbabbbb.', 'cbabbbbbc', '.bbbbbbb.', '..bbbbb..', '.c.bbb.c.', 'c...c...c'] },
  pneumo: { f: { a: '#fff0c2', b: '#ffc557', c: '#a86c12' }, z: [
    '..ccc.ccc..', '.cbbbcbbbc.', 'cbabbbabbbc', 'cbbbbbbbbbc', 'cbbbbbbbbbc', '.cbbbcbbbc.', '..ccc.ccc..'] },
  hib: { f: { a: '#e2ffdc', b: '#8be07c', c: '#36843a' }, z: [
    '.ccccccc.', 'cbbbbbbbc', 'cbaaabbbc', 'cbbbbbbbc', '.ccccccc.'] },
  rota: { f: { a: '#cfe0ff', b: '#3f7dff', c: '#1a3fae' }, z: [
    '..c.c..', '.cbbbc.', 'cbaaabc', '.babab.', 'cbaaabc', '.cbbbc.', '..c.c..'] },
  noro: { f: { a: '#d8fffb', b: '#00d5c8', c: '#04796f' }, z: [
    '..ccc..', '.cbbbc.', 'cbababc', 'cbbbbbc', 'cbababc', '.cbbbc.', '..ccc..'] },
  salmonella: { f: { a: '#f8ffd0', b: '#c6f21a', c: '#6b8a00' }, z: [
    'c...........', '.c.ccccccc..', '..cbbbbbbbc.', 'ccbaaabbbbbc', '..cbbbbbbbc.', '.c.ccccccc..', 'c...........'] },
  campylo: { f: { a: '#ffd6ee', b: '#ff4fb0', c: '#a3106a' }, z: [
    '.ccc.......', 'cbbbc...ccc', 'cbabbc.cbbc', '.ccbbbcbbbc', '...cbabbbc.', '....ccccc..'] },
  staph: { f: { a: '#fff0b8', b: '#ffb300', c: '#a86200' }, z: [
    '..ccc.ccc.', '.cabcabbc.', '.cbbcbbbcc', 'ccccccccbc', 'cabcabcabc', 'cbbcbbcbbc', '.ccccccccc', '..cabcabc.', '..cbbcbbc.', '...cc.cc..'] },
  pilz: { f: { a: '#ffffff', b: '#dfe4ff', c: '#7c84c4' }, z: [
    'cbc....cbc', '.cbc..cbc.', '..cbccbc..', 'c..cabbc.c', 'bccbaabbcb', 'bccbbabbcb', 'c..cbbbc.c', '..cbccbc..', '.cbc..cbc.', 'cbc....cbc'] },
  mrsa: { f: { a: '#f0d0ff', b: '#b23cff', c: '#4c0a86' }, z: [
    'c..cc.cc..c', '.ccabcabcc.', '..cbbcbbc..', 'cccccccccc.', 'cabcabcabcc', 'cbbcbbcbbc.', '.ccccccccc.', '..cabcabcc.', '.ccbbcbbc.c', 'c..cc.cc...'] },
  zelle: { f: { a: '#f7b8ae', b: '#d97f86', c: '#93485f', d: '#6b2f4d' }, z: [
    '......cccccc......', '...cccbbbbbbccc...', '..cbbbbbbbbbbbbc..', '.cbbaabbbbbbbbbbc.', '.cbaabbbbbbbbbbbc.', 'cbbabbbbddddbbbbbc', 'cbbbbbbddddddbbbbc', 'cbbbbbbddddddbbbbc', 'cbbbbbbbddddbbbbbc', '.cbbbbbbbbbbbbbbc.', '.cbbbbbbbbbbbbbbc.', '..cbbbbbbbbbbbbc..', '...cccbbbbbbccc...', '......cccccc......'] },
  helfer: { f: { a: '#eafcff', b: '#84d7ff', c: '#2f7fa8' }, z: ['.ccc.', 'cabbc', 'cbbbc', 'cbbbc', '.ccc.'] },
};

function baue({ f, z }, faerbung) {
  const l = Object.assign(document.createElement('canvas'), { width: z[0].length, height: z.length });
  const c = l.getContext('2d');
  z.forEach((zeile, y) => [...zeile].forEach((p, x) => { if (p !== '.') { c.fillStyle = faerbung || f[p]; c.fillRect(x, y, 1, 1); } }));
  return l;
}

// Die Spielfigur ist größer als die Erreger, weiß umrandet und hat ihr Gesicht schon in der Pixelstufe.
function baueHeld() {
  const n = 21; const l = Object.assign(document.createElement('canvas'), { width: n, height: n }); const x = l.getContext('2d'); const m = (n - 1) / 2;
  for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) { const d = Math.hypot(i - m, j - m); if (d > 10.3) continue; x.fillStyle = d > 9.2 ? '#ffffff' : d > 8.1 ? '#0d3b30' : Math.hypot(i - 7, j - 6) < 4 ? '#e8fff4' : d > 6.4 ? '#4fc796' : '#8ff0c4'; x.fillRect(i, j, 1, 1); }
  for (const q of [6, 12]) { x.fillStyle = '#ffffff'; x.fillRect(q, 7, 3, 4); x.fillStyle = '#0c2b2b'; x.fillRect(q + 1, 8, 2, 2); }
  x.fillStyle = '#0c2b2b'; x.fillRect(8, 13, 1, 1); x.fillRect(12, 13, 1, 1); x.fillRect(9, 14, 3, 1); return l;
}

export function erstellePixel(leinwand, welt) {
  const farben = welt.region.farben;
  const c = leinwand.getContext('2d'); const held = baueHeld();
  const klein = document.createElement('canvas');
  const k = klein.getContext('2d');
  const bild = {}; const weiss = {};
  for (const n of Object.keys(BILDER)) { bild[n] = baue(BILDER[n]); weiss[n] = baue(BILDER[n], '#ffffff'); }
  const krank = baue({ ...BILDER.zelle, f: { a: '#ffd3dd', b: '#c14b84', c: '#6d1f55', d: '#ff6f91' } });
  const kachel = Object.assign(document.createElement('canvas'), { width: 32, height: 32 });
  const kc = kachel.getContext('2d');
  kc.fillStyle = farben.boden; kc.fillRect(0, 0, 32, 32); kc.globalAlpha = 0.5; kc.fillStyle = farben.nacht; kc.fillRect(0, 0, 32, 32); kc.globalAlpha = 1;
  kc.fillStyle = farben.boden;
  [[2, 3, 11, 9], [17, 1, 12, 11], [1, 16, 13, 12], [18, 16, 11, 13]].forEach(([x, y, b, h]) => { kc.fillRect(x + 1, y, b - 2, h); kc.fillRect(x, y + 1, b, h - 2); });
  kc.fillStyle = farben.zelle; [[4, 5], [20, 4], [5, 19], [22, 20]].forEach(([x, y]) => kc.fillRect(x, y, 2, 1));
  const muster = k.createPattern(kachel, 'repeat');
  let mass = 1; let breite = 1; let hoehe = 1;

  return {
    groesse(b, h, dpr) {
      leinwand.width = Math.round(b * dpr); leinwand.height = Math.round(h * dpr);
      mass = Math.sqrt(b * h) / 760;
      breite = Math.ceil(b / mass / PX); hoehe = Math.ceil(h / mass / PX);
      klein.width = breite; klein.height = hoehe;
    },
    zeichne(w, { effekte, zeit }) {
      const s = w.spieler;
      const wa = effekte.wackeln() * 2;
      const ox = Math.round(breite / 2 - s.x / PX + (Math.random() - 0.5) * wa);
      const oy = Math.round(hoehe / 2 - s.y / PX + (Math.random() - 0.5) * wa);
      const px = (x) => Math.round(x / PX + ox); const py = (y) => Math.round(y / PX + oy);
      const male = (b, x, y) => k.drawImage(b, px(x) - (b.width >> 1), py(y) - (b.height >> 1));
      k.fillStyle = '#12030f'; k.fillRect(0, 0, breite, hoehe);
      k.save(); k.beginPath(); k.arc(ox, oy, WELT_RADIUS / PX, 0, 7); k.clip();
      k.translate(ox % 32, oy % 32); k.fillStyle = muster; k.fillRect(-32, -32, breite + 64, hoehe + 64);
      k.restore();
      k.strokeStyle = farben.rand; k.lineWidth = 3; k.beginPath(); k.arc(ox, oy, WELT_RADIUS / PX, 0, 7); k.stroke();
      for (const f of w.flecken) {
        if (f.warnung > 0) { k.strokeStyle = '#ffffff'; k.lineWidth = 1; k.setLineDash([3, 3]); k.beginPath(); k.arc(px(f.x), py(f.y), f.r / PX, 0, 7); k.stroke(); k.setLineDash([]); continue; }
        k.globalAlpha = Math.min(0.6, f.rest); k.fillStyle = '#dfe4ff'; for (let i = 0; i < f.r; i += 1) { const a = i * 2.4; const q = Math.sqrt(i / f.r) * f.r / PX; k.fillRect(px(f.x) + Math.cos(a) * q | 0, py(f.y) + Math.sin(a) * q | 0, 2, 2); } k.globalAlpha = 1;
      }
      for (const z of w.zellen) {
        if (z.zustand === 'zerstoert') { k.globalAlpha = 0.18; male(bild.zelle, z.x, z.y); k.globalAlpha = 1; continue; }
        male(z.zustand === 'befallen' && Math.floor(zeit * 6) % 2 ? krank : bild.zelle, z.x, z.y);
      }
      for (const e of w.energie) { if (e.herz) { k.fillStyle = '#ffffff'; k.fillRect(px(e.x) - 4, py(e.y) - 4, 9, 9); k.fillStyle = '#19e07a'; k.fillRect(px(e.x) - 3, py(e.y) - 1, 7, 3); k.fillRect(px(e.x) - 1, py(e.y) - 3, 3, 7); continue; } k.fillStyle = '#f4c56a'; k.fillRect(px(e.x) - 1, py(e.y) - 1, 3, 3); k.fillStyle = '#fff3cf'; k.fillRect(px(e.x), py(e.y), 1, 1); }
      const kenntlich = artErkennbar(w);
      for (const g of w.gegner) {
        const b = (g.treffer > 0 ? weiss : bild)[g.typ];
        if (g.boss || g.elite) { const n = g.r * 2.6 / PX; k.imageSmoothingEnabled = false; k.drawImage(b, px(g.x) - n / 2, py(g.y) - n / 2, n, n); } else male(b, g.x, g.y);
        if (g.resistent && !g.boss) { k.strokeStyle = '#ffffff'; k.lineWidth = 1; k.strokeRect(px(g.x) - 7.5, py(g.y) - 5.5, 15, 11); }
        if (kenntlich) { k.fillStyle = { virus: '#ff5fa0', bakterium: '#ffe600', pilz: '#7dffb0' }[w.erreger[g.typ].art]; k.fillRect(px(g.x) - 1, py(g.y) - (b.height >> 1) - 4, 3, 2); }
      }
      if (w.boss?.schild > 0) { k.strokeStyle = '#ffffff'; k.lineWidth = 3; k.beginPath(); k.arc(px(w.boss.x), py(w.boss.y), w.boss.r * 1.35 / PX, 0, 7); k.stroke(); }
      for (const q of w.kugeln) { k.fillStyle = '#ffffff'; k.fillRect(px(q.x) - 3, py(q.y) - 3, 7, 7); k.fillStyle = '#1a0026'; k.fillRect(px(q.x) - 2, py(q.y) - 2, 5, 5); }
      for (const p of w.geschosse) { k.fillStyle = p.quelle === 'phagen' ? '#f4c56a' : '#d9fff0'; k.fillRect(px(p.x) - 1, py(p.y) - 1, 3, 3); }
      for (const h of helferPositionen(w)) male(bild.helfer, h.x, h.y);
      if (s.unverwundbar <= 0 || Math.floor(zeit * 14) % 2) male(held, s.x, s.y + Math.round(Math.sin(zeit * (s.bewegt ? 12 : 3))) * PX * 0.5);
      const ziel = naechsteGefahr(w);
      if (ziel) { const a = Math.atan2(ziel.y - s.y, ziel.x - s.x); k.save(); k.translate(px(s.x), py(s.y)); k.rotate(a); k.fillStyle = '#ffffff'; k.beginPath(); k.moveTo(24, 0); k.lineTo(15, -6); k.lineTo(15, 6); k.fill(); k.fillStyle = '#ff2a1f'; k.beginPath(); k.moveTo(22, 0); k.lineTo(16, -4); k.lineTo(16, 4); k.fill(); k.restore(); }
      for (const t of effekte.teile) { k.fillStyle = t.farbe; k.fillRect(px(t.x), py(t.y), t.rest > t.dauer / 2 ? 2 : 1, t.rest > t.dauer / 2 ? 2 : 1); }
      for (const r of effekte.ringe) { k.strokeStyle = r.farbe; k.globalAlpha = r.rest / r.dauer; k.lineWidth = 2; k.beginPath(); k.arc(px(r.x), py(r.y), (1 - r.rest / r.dauer) * r.weite / PX, 0, 7); k.stroke(); k.globalAlpha = 1; }
      c.imageSmoothingEnabled = false;
      c.drawImage(klein, 0, 0, leinwand.width, leinwand.height);
      // Symbole bleiben auch in der Pixelstufe scharf, sonst erkennt man sie nicht.
      c.imageSmoothingEnabled = true; const f = leinwand.width / breite;
      for (const q of w.symbole) { const z = symbolzustand(q, zeit); if (!z.sichtbar) continue; const n = 82 / PX * f * z.mass; c.drawImage(symbolbild(q.karte), px(q.x) * f - n / 2, py(q.y) * f - n / 2, n, n); }
    },
    zerstoere() {},
  };
}

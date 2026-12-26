// Wolkensprung: Laufen und springen über schwebende Inseln. Unter dir ist nichts. Nur Regeln.
// x nach rechts, v nach vorn (im Bild von der Kamera weg), y nach oben. Alle Flächen fängt man nur von oben.
const TEMPO = 6.6; const SPRUNG = 10.6; const ZWEITER = 9; const FALL = 27; export const FEDER = 17;
export const STUFEN = { entspannt: { gross: 1.25, weit: 0.85, tempo: 0.75, herzen: 6, folge: [4, 4, 3] }, normal: { gross: 1, weit: 1, tempo: 1, herzen: 5, folge: [4, 5, 5] }, schwer: { gross: 0.86, weit: 1.08, tempo: 1.25, herzen: 4, folge: [3, 5, 8] } };
const ABSCHNITT = [['stufen', 'weit', 'saeulen', 'gegner'], ['fahrt', 'broesel', 'gegner', 'feder', 'saeulen', 'lift'], ['fahrt', 'broesel', 'gegner', 'feder', 'lift', 'pfad']];

export function erstelle({ stufe = 'normal', zufall = Math.random } = {}) {
  const s = STUFEN[stufe] || STUFEN.normal; const flaechen = []; const gegner = []; const kristalle = []; const c = { x: 0, v: 0, y: 0 }; const seite = () => (zufall() < 0.5 ? -1 : 1); const stein = (x, v, y, ref) => kristalle.push({ x, v, y, ref, weg: false });
  // Setzt die nächste Fläche: Lücke, Größe, Versatz zur Seite und in der Höhe.
  const neu = (luecke, b, l, dx = 0, dy = 0, extra = {}) => { const g = extra.genau ? 1 : s.gross; const p = { art: 'fest', x: c.x + dx, v: c.v + luecke * s.weit + l * g, y: c.y + dy, b: b * g, l: l * g, nr: flaechen.length, vx: 0, vy: 0, da: true, zeit: 0, ...extra }; p.x0 = p.x; p.y0 = p.y; flaechen.push(p); c.x = p.x; c.v = p.v + p.l; c.y = p.y; return p; };
  const TEILE = {
    stufen() { const r = seite(); for (let i = 0; i < 3; i += 1) { const p = neu(1.7, 1.45, 1.45, r * (i % 2 ? -1.6 : 1.6), 0.95); stein(p.x, p.v, p.y); } },
    weit() { const v = c.v; const x = c.x; const y = c.y; const p = neu(3.4, 1.7, 1.6); stein(x, v + 1.7, y + 1.7); stein(p.x, p.v, p.y); },
    saeulen() { let r = seite(); for (let i = 0; i < 4; i += 1) { const p = neu(1.35, 0.95, 0.95, r * (i ? 3 : 1.5), 0.25, { rund: true }); r = -r; if (i % 2) stein(p.x, p.v, p.y); } },
    gegner() { const p = neu(1.8, 2.3, 4.2); for (const [q, r] of [[-1.2, 1], [1.8, -1]]) gegner.push({ p, v: p.v + q, x: p.x, y: p.y, weit: p.b - 0.7, om: 1.3 * s.tempo, ph: r + zufall(), weg: false }); stein(p.x - 1.2, p.v + 0.3, p.y); stein(p.x + 1.2, p.v + 0.3, p.y); },
    fahrt() { const r = seite(); const p = neu(1.9, 1.5, 1.5, 0, 0, { art: 'fahrt', weitX: 2.6, om: 1.05 * s.tempo, ph: r }); stein(0, p.v, p.y, p); neu(1.9, 1.6, 1.4); },
    broesel() { let r = seite(); for (let i = 0; i < 4; i += 1) { const p = neu(1.5, 1.05, 1.05, r * 1.3, 0.2, { art: 'broesel' }); r = -r; if (i % 2 === 0) stein(p.x, p.v, p.y); } },
    feder() { neu(1.5, 1.2, 1.2, 0, 0, { art: 'feder' }); stein(c.x, c.v - 1.2 * s.gross, c.y + 4.2); const p = neu(1.6, 1.8, 1.7, 0, 3.6); stein(p.x, p.v, p.y); },
    lift() { const p = neu(1.5, 1.5, 1.5, 0, 0, { art: 'fahrt', weitY: 1.9, om: 0.95 * s.tempo, ph: -1.57 }); p.y0 = c.y + 1.7; stein(p.x, p.v, 0, p); c.y += 3.2; neu(1.5, 1.6, 1.5); },
    pfad() { const p = neu(1.6, 0.6, 3.6); stein(p.x, p.v - 1.8, p.y); stein(p.x, p.v + 1.8, p.y); const q = neu(1.7, 0.6, 2.4, seite() * 1.6, 0.6); stein(q.x, q.v, q.y); },
  };
  neu(0, 2.4, 2.4, 0, 0, { genau: true, art: 'rast' }); let alt = ''; s.folge.forEach((n, i) => { for (let k = 0; k < n; k += 1) { const l = ABSCHNITT[i].filter((q) => q !== alt); alt = l[Math.floor(zufall() * l.length)]; TEILE[alt](); neu(1.5, 1.7, 1.5, 0, 0, { genau: true, art: 'rast' }); } });
  const ziel = neu(2, 3, 3, 0, 0.6, { genau: true, art: 'ziel' });
  const w = { zeit: 0, phase: 'laeuft', s, flaechen, gegner, kristalle, ziel, x: 0, v: 2, y: 0, vx: 0, vv: 0, vy: 0, dreh: Math.PI, steht: true, auf: flaechen[0], rueck: 0, spruenge: 0, kojote: 0, puffer: 0, schutz: 0, warte: 0, zug: { x: 0, y: 0 }, herzen: s.herzen, herzenMax: s.herzen, verloren: 0, geholt: 0, besiegt: 0, punkte: 0, ereignisse: [] }; bewege(w, 0); return w;
}
export const holeEreignisse = (w) => w.ereignisse.splice(0);
export const fortschritt = (w) => Math.max(0, Math.min(1, w.v / w.ziel.v));
export const lenke = (w, zug) => { w.zug = zug; };
export const tippe = (w) => { if (w.phase === 'laeuft') w.puffer = 0.14; };
export function boden(w, x, v, y, rand = 0.22) { let best = null; for (const p of w.flaechen) { if (!p.da || p.y > y || Math.abs(v - p.v) > p.l + rand || Math.abs(x - p.x) > p.b + rand) continue; if (p.rund && Math.hypot(x - p.x, v - p.v) > p.b + rand) continue; if (!best || p.y > best.y) best = p; } return best; }

function bewege(w, dt) {
  for (const p of w.flaechen) {
    if (p.art === 'fahrt') { const a = Math.sin(w.zeit * p.om + p.ph); const x = p.x0 + (p.weitX || 0) * a; const y = p.y0 + (p.weitY || 0) * a; p.vx = dt ? (x - p.x) / dt : 0; p.vy = dt ? (y - p.y) / dt : 0; p.x = x; p.y = y; }
    // Bröselnde Platten wackeln, fallen und kommen nach kurzer Zeit wieder.
    if (p.art === 'broesel' && p.zeit > 0) { p.zeit += dt; if (p.da && p.zeit > 0.85) { p.da = false; w.ereignisse.push({ art: 'broesel', x: p.x, y: p.y, v: p.v, klang: 'prallt' }); } if (p.zeit > 3.4) { p.da = true; p.zeit = 0; } }
  }
  for (const g of w.gegner) { const a = w.zeit * g.om + g.ph; g.x = g.p.x + Math.sin(a) * g.weit; g.r = Math.sign(Math.cos(a)); }
}
function verliere(w, art) { w.herzen -= 1; w.verloren += 1; w.ereignisse.push({ art, herz: true, klang: 'entkommen' }); if (w.herzen <= 0) { w.phase = 'verloren'; w.ereignisse.push({ art: 'ende', gewonnen: false }); return true; } return false; }
export function schritt(w, dt) {
  w.zeit += dt; bewege(w, dt); w.schutz = Math.max(0, w.schutz - dt); if (w.phase !== 'laeuft') { if (w.phase === 'gewonnen') { w.vy -= FALL * dt; w.y = Math.max(w.ziel.y, w.y + w.vy * dt); if (w.y === w.ziel.y) w.vy = 6; } return; }
  if (w.warte > 0) { w.warte -= dt; if (w.warte <= 0) { const r = w.flaechen[w.rueck]; Object.assign(w, { x: r.x, v: r.v, y: r.y + 2.5, vx: 0, vv: 0, vy: 0, steht: false, auf: null, spruenge: 1, schutz: 1.6 }); w.ereignisse.push({ art: 'zurueck', klang: 'karte' }); } return; }
  const l = Math.max(1, Math.hypot(w.zug.x, w.zug.y)); const zx = w.zug.x / l * TEMPO; const zv = -w.zug.y / l * TEMPO; const griff = 1 - Math.exp(-dt * (w.steht ? 13 : 7)); w.vx += (zx - w.vx) * griff; w.vv += (zv - w.vv) * griff; if (Math.hypot(zx, zv) > 0.6) w.dreh = Math.atan2(zx, -zv);
  w.x += (w.vx + (w.steht && w.auf ? w.auf.vx : 0)) * dt; w.v += w.vv * dt; w.kojote = w.steht ? 0.12 : Math.max(0, w.kojote - dt); w.puffer = Math.max(0, w.puffer - dt);
  if (w.puffer > 0 && (w.kojote > 0 || w.spruenge < 2)) { const erster = w.kojote > 0; w.vy = erster ? SPRUNG : ZWEITER; w.spruenge = erster ? 1 : 2; w.kojote = 0; w.puffer = 0; w.steht = false; w.auf = null; w.ereignisse.push({ art: erster ? 'sprung' : 'doppel', klang: 'sprung' }); }
  const alt = w.y; w.vy -= FALL * dt; w.y += w.vy * dt; const war = w.steht ? w.auf : null; const p = boden(w, w.x, w.v, alt + 0.12 + (war ? Math.abs(war.vy) * dt + 0.1 : 0));
  if (p && w.vy <= 0 && (w.y <= p.y + Math.max(0, p.vy * dt) || (war === p && w.y - p.y < 0.4))) {
    const hart = w.vy < -6; if (p.art === 'feder') { w.y = p.y; w.vy = FEDER; w.steht = false; w.auf = null; w.spruenge = 1; p.takt = w.zeit; w.ereignisse.push({ art: 'feder', klang: 'waffe' }); } else {
      w.y = p.y; w.vy = 0; if (!w.steht && hart) w.ereignisse.push({ art: 'landung' }); w.steht = true; w.auf = p; w.spruenge = 0; if (p.art === 'broesel' && !p.zeit) { p.zeit = 0.001; w.ereignisse.push({ art: 'wackelt', klang: 'gefangen' }); }
      if (p.art === 'rast' && p.nr > w.rueck) { w.rueck = p.nr; w.ereignisse.push({ art: 'rast', klang: 'aufstieg' }); } if (p.art === 'ziel' && w.v > p.v - 1.5) { w.phase = 'gewonnen'; w.vy = 6; w.punkte += 100; w.ereignisse.push({ art: 'ende', gewonnen: true }); return; }
    }
  } else { if (w.steht && !w.spruenge) w.spruenge = 0; w.steht = false; w.auf = null; if (!w.kojote && w.spruenge === 0) w.spruenge = 1; }
  for (const g of w.gegner) {
    if (g.weg || Math.abs(g.v - w.v) > 1.2 || Math.abs(g.x - w.x) > 1.2) continue; const d = Math.hypot(g.x - w.x, g.v - w.v); const h = w.y - g.y; if (d > 0.95 || h > 1.15 || h < -0.8) continue;
    // Von oben: Der Erreger ist weg und man federt hoch. Von der Seite: ein Herz.
    if (w.vy < -0.5 && h > 0.25) { g.weg = true; w.besiegt += 1; w.punkte += 25; w.vy = 9.5; w.steht = false; w.auf = null; w.spruenge = 1; w.ereignisse.push({ art: 'besiegt', x: g.x, y: g.y, v: g.v, klang: 'volltreffer' }); } else if (!w.schutz) { w.schutz = 1.4; const n = d || 1; w.vx = (w.x - g.x) / n * 9; w.vv = (w.v - g.v) / n * 9; w.vy = 5; w.steht = false; if (verliere(w, 'getroffen')) return; }
  }
  for (const k of w.kristalle) { if (k.weg) continue; if (k.ref) { k.x = k.ref.x; k.y = k.ref.y; } if (Math.abs(k.v - w.v) < 1.2 && Math.hypot(k.x - w.x, k.v - w.v, k.y - w.y) < 1.15) { k.weg = true; w.geholt += 1; w.punkte += 10; w.ereignisse.push({ art: 'kristall', x: k.x, y: k.y, v: k.v, stapel: 1 + (w.geholt - 1) % 8 }); } }
  if (w.y < w.flaechen[w.rueck].y - 8 && !verliere(w, 'sturz')) w.warte = 0.35;
}
export const berechneSterne = (w) => { const g = w.phase === 'gewonnen'; return [g, g && w.verloren <= 1, g && w.geholt / w.kristalle.length >= 0.8]; };
export const berechneXp = (w) => Math.round((w.phase === 'gewonnen' ? 60 : 10) + w.geholt * 0.8 + w.besiegt);
export const werte = (w) => [['Punkte', w.punkte], ['Kristalle', `${w.geholt} von ${w.kristalle.length}`]];

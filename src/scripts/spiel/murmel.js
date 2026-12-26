// Murmel-Balance: Eine Murmel rollt über schwebende Bahnen. Wer über den Rand rollt, fällt. Nur Regeln.
// x nach rechts, v nach vorn (im Bild von der Kamera weg), y nach oben.
export const KUGEL = 0.5; const SCHUB = 13; const FALL = 24;
export const STUFEN = { entspannt: { breit: 1.3, tempo: 0.75, herzen: 6, folge: [4, 4, 3] }, normal: { breit: 1, tempo: 1, herzen: 5, folge: [4, 5, 4] }, schwer: { breit: 0.86, tempo: 1.25, herzen: 4, folge: [3, 5, 7] } };
const ABSCHNITT = [['gerade', 'kurve', 'rampe', 'schmal'], ['kurve', 'loch', 'schieber', 'rampe', 'schmal', 'faehre'], ['pendel', 'faehre', 'schieber', 'zickzack', 'loch', 'schmal']];

export function erstelle({ stufe = 'normal', zufall = Math.random } = {}) {
  const s = STUFEN[stufe] || STUFEN.normal; const bahnen = []; const hindernisse = []; const kristalle = []; const punkte = []; const rasten = []; const c = { x: 0, v: 0, y: 0, nr: 0 }; const seite = () => (zufall() < 0.5 ? -1 : 1);
  const stein = (x, v, y = c.y) => kristalle.push({ x, v, y, weg: false }); const weg = (x, v, extra) => punkte.push({ x, v, y: c.y, ...extra });
  const platte = (x, v, b, l, extra) => { const p = { x, v, b, l, y: c.y, dy: 0, nr: c.nr, art: 'bahn', ...extra }; bahnen.push(p); return p; };
  const bahn = (lang, b, dy = 0, fest = false) => { const p = platte(c.x, c.v + lang / 2, b * (fest ? 1 : s.breit), lang / 2, { y: c.y + dy / 2, dy }); c.v += lang; c.y += dy; weg(c.x, c.v - 0.4); return p; };
  const quer = (dx, b) => { const h = b * s.breit; platte(c.x + dx / 2, c.v + h, Math.abs(dx) / 2 + h, h); weg(c.x, c.v + h); for (const q of [0.35, 0.7]) stein(c.x + dx * q, c.v + h); c.x += dx; weg(c.x, c.v + h); c.v += h * 2; };
  const TEILE = {
    gerade() { const v = c.v; bahn(9, 1.9); for (const [q, x] of [[2, -0.9], [4.5, 0.9], [7, -0.9]]) stein(c.x + x, v + q); },
    kurve() { const r = seite(); bahn(3.5, 1.35); quer(r * 6, 1.35); bahn(3, 1.35); },
    rampe() { const r = seite(); const v = c.v; const y = c.y; bahn(7, 1.5, r * 1.7); kristalle.push({ x: c.x, v: v + 3.5, y: y + r * 0.85, weg: false }); bahn(2.5, 1.5); },
    schmal() { const v = c.v; bahn(9, 0.85); for (const q of [2, 4.5, 7]) stein(c.x, v + q); },
    loch() { const r = seite(); const v = c.v; bahn(2.2, 2.4); const h = 0.95; const a = 2.4 * s.breit; const mitte = (h + a) / 2; for (const w of [-1, 1]) platte(c.x + w * mitte, c.v + 1.9, (a - h) / 2, 1.9); weg(c.x + r * mitte, c.v - 0.3); weg(c.x + r * mitte, c.v + 4); stein(c.x + r * mitte, v + 4.1); stein(c.x - r * mitte, v + 4.1); c.v += 3.8; bahn(2.2, 2.4); },
    schieber() { const v = c.v; bahn(10, 2.1); const r = seite(); [3, 7].forEach((q, i) => hindernisse.push({ art: 'block', x0: c.x, v: v + q, y: c.y, b: 0.95, l: 0.45, weit: 1.75 * s.breit, om: 1.5 * s.tempo, ph: (i ? 3.1 : 0) + r, x: c.x, vx: 0 })); stein(c.x, v + 5); stein(c.x, v + 9); },
    pendel() { const v = c.v; bahn(10, 1.15); [3, 7].forEach((q, i) => hindernisse.push({ art: 'pendel', x0: c.x, v: v + q, y: c.y, b: 0.8, l: 0.8, weit: 3.4, om: 1.7 * s.tempo, ph: i * 1.4, x: c.x, vx: 0 })); stein(c.x, v + 5); stein(c.x, v + 9); },
    faehre() { const von = c.v; const p = platte(c.x, c.v + 1.7, 1.5 * s.breit, 1.7, { art: 'faehre', von: von + 1.7, bis: von + 7.3, om: 0.85 * s.tempo, ph: -1.57, vv: 0 }); weg(c.x, 0, { ref: p }); kristalle.push({ x: c.x, v: 0, y: c.y, ref: p, weg: false }); c.v += 9; weg(c.x, c.v + 0.9, { runter: p }); bahn(2, 1.6); },
    zickzack() { let r = seite(); bahn(2, 1.05); for (let i = 0; i < 3; i += 1) { quer(r * 3.6, 1.05); r = -r; } bahn(2, 1.05); },
  };
  const rast = () => { c.nr += 1; const p = bahn(3.2, 1.8, 0, true); p.art = 'rast'; rasten.push({ x: c.x, v: c.v - 1.6, y: c.y, wp: punkte.length - 1 }); };
  rast(); let alt = ''; s.folge.forEach((n, i) => { for (let k = 0; k < n; k += 1) { const l = ABSCHNITT[i].filter((q) => q !== alt); alt = l[Math.floor(zufall() * l.length)]; TEILE[alt](); rast(); } });
  const ziel = platte(c.x, c.v + 2.6, 2.6, 2.6, { art: 'ziel' }); weg(c.x, c.v + 2.6);
  const w = { zeit: 0, phase: 'laeuft', s, bahnen, hindernisse, kristalle, wege: punkte, rasten, ziel, x: 0, v: 1.6, y: KUGEL, vx: 0, vv: 0, vy: 0, steht: true, rueck: 0, zug: { x: 0, y: 0 }, warte: 0, herzen: s.herzen, herzenMax: s.herzen, verloren: 0, geholt: 0, punkte: 0, stoss: 0, ereignisse: [] }; bewege(w, 0); return w;
}
export const holeEreignisse = (w) => w.ereignisse.splice(0);
export const fortschritt = (w) => Math.max(0, Math.min(1, w.v / w.ziel.v));
export const lenke = (w, zug) => { w.zug = zug; };
export const tippe = () => false;
// Höhe der Bahn an einem Punkt oder null, wenn dort nichts ist.
export function hoehe(p, x, v) { return Math.abs(x - p.x) <= p.b + 0.03 && Math.abs(v - p.v) <= p.l + 0.03 ? p.y + p.dy * (v - p.v) / (2 * p.l) : null; }
export function boden(w, x, v, y) { let best = null; let platte = null; for (const p of w.bahnen) { if (Math.abs(v - p.v) > p.l + 0.03) continue; const h = hoehe(p, x, v); if (h !== null && h <= y && (best === null || h > best)) { best = h; platte = p; } } return platte && { h: best, p: platte }; }

// Fähren bleiben an beiden Enden kurz stehen, Blöcke und Pendel schwingen gleichmäßig.
function bewege(w, dt) {
  for (const p of w.bahnen) if (p.art === 'faehre') { const alt = p.v; const q = Math.max(-1, Math.min(1, Math.sin(w.zeit * p.om + p.ph) * 1.45)); p.v = (p.von + p.bis) / 2 + (p.bis - p.von) / 2 * q; p.vv = dt ? (p.v - alt) / dt : 0; }
  for (const h of w.hindernisse) { const a = w.zeit * h.om + h.ph; h.x = h.x0 + Math.sin(a) * h.weit; h.vx = Math.cos(a) * h.weit * h.om; }
}
export function schritt(w, dt) {
  w.zeit += dt; bewege(w, dt); w.stoss = Math.max(0, w.stoss - dt); if (w.phase !== 'laeuft') { if (w.phase === 'gewonnen') { w.vx *= 0.94; w.vv *= 0.94; w.x += w.vx * dt; w.v += w.vv * dt; } return; }
  if (w.warte > 0) { w.warte -= dt; if (w.warte <= 0) { const r = w.rasten[w.rueck]; Object.assign(w, { x: r.x, v: r.v, y: r.y + 3, vx: 0, vv: 0, vy: 0, steht: false }); w.ereignisse.push({ art: 'zurueck', klang: 'karte' }); } return; }
  const l = Math.max(1, Math.hypot(w.zug.x, w.zug.y)); const unter = boden(w, w.x, w.v, w.y - KUGEL + 0.4); const p = w.steht ? unter?.p : null; const kraft = w.steht ? 1 : 0.35; let ax = w.zug.x / l * SCHUB * kraft; let av = -w.zug.y / l * SCHUB * kraft; if (p) av -= p.dy / (2 * p.l) * 13;
  const mit = p?.vv || 0; const reib = Math.exp(-dt * (w.steht ? 1.9 : 0.3)); w.vx = w.vx * reib + ax * dt; w.vv = mit + (w.vv - mit) * reib + av * dt; w.x += w.vx * dt; w.v += w.vv * dt;
  const jetzt = boden(w, w.x, w.v, w.y - KUGEL + 0.4); w.vy -= FALL * dt; w.y += w.vy * dt; const fuss = w.y - KUGEL;
  if (jetzt && w.vy <= 0 && (fuss <= jetzt.h || (w.steht && fuss - jetzt.h < 0.3))) {
    if (!w.steht && w.vy < -5) { w.ereignisse.push({ art: 'landung', klang: 'gefangen' }); w.vy *= -0.32; } else { w.vy = 0; w.steht = true; } w.y = jetzt.h + KUGEL;
    if (jetzt.p.art === 'rast') { const i = jetzt.p.nr - 1; if (i > w.rueck) { w.rueck = i; w.ereignisse.push({ art: 'rast', nr: i, klang: 'aufstieg' }); } }
    if (jetzt.p.art === 'ziel' && w.v > w.ziel.v - 1.6) { w.phase = 'gewonnen'; w.punkte += 100; w.ereignisse.push({ art: 'ende', gewonnen: true }); return; }
  } else w.steht = false;
  for (const h of w.hindernisse) {
    if (Math.abs(h.v - w.v) > 2 || Math.abs(w.y - KUGEL - h.y) > 1.4) continue; let nx; let nv; let tief;
    if (h.art === 'pendel') { const d = Math.hypot(w.x - h.x, w.v - h.v) || 0.01; tief = h.b + KUGEL - d; nx = (w.x - h.x) / d; nv = (w.v - h.v) / d; } else { const qx = Math.max(h.x - h.b, Math.min(h.x + h.b, w.x)); const qv = Math.max(h.v - h.l, Math.min(h.v + h.l, w.v)); const d = Math.hypot(w.x - qx, w.v - qv); if (d < 0.001) { nx = Math.sign(w.x - h.x) || 1; nv = 0; tief = h.b + KUGEL - Math.abs(w.x - h.x); } else { nx = (w.x - qx) / d; nv = (w.v - qv) / d; tief = KUGEL - d; } }
    if (tief <= 0) continue; w.x += nx * tief; w.v += nv * tief; const rel = (w.vx - h.vx) * nx + w.vv * nv; if (rel < 0) { w.vx -= rel * 1.45 * nx; w.vv -= rel * 1.45 * nv; } if (!w.stoss) { w.stoss = 0.35; w.ereignisse.push({ art: 'stoss', x: w.x, v: w.v, klang: 'bosstreffer' }); }
  }
  for (const k of w.kristalle) { if (k.weg) continue; if (k.ref) k.v = k.ref.v; if (Math.abs(k.v - w.v) < 1 && Math.hypot(k.x - w.x, k.v - w.v, k.y + KUGEL - w.y) < 0.95) { k.weg = true; w.geholt += 1; w.punkte += 10; w.ereignisse.push({ art: 'kristall', x: k.x, y: k.y, v: k.v, stapel: 1 + (w.geholt - 1) % 8 }); } }
  if (w.y < w.rasten[w.rueck].y - 9) { w.herzen -= 1; w.verloren += 1; if (w.herzen <= 0) { w.phase = 'verloren'; w.ereignisse.push({ art: 'sturz', herz: true, klang: 'entkommen' }, { art: 'ende', gewonnen: false }); } else { w.warte = 0.35; w.ereignisse.push({ art: 'sturz', herz: true, klang: 'entkommen' }); } }
}
export const berechneSterne = (w) => { const g = w.phase === 'gewonnen'; return [g, g && w.verloren <= 1, g && w.geholt / w.kristalle.length >= 0.8]; };
export const berechneXp = (w) => Math.round((w.phase === 'gewonnen' ? 60 : 10) + w.geholt * 0.8);
export const werte = (w) => [['Punkte', w.punkte], ['Kristalle', `${w.geholt} von ${w.kristalle.length}`]];

// Schlafgarten: Störer antippen, bevor sie das Bett erreichen. Schafe in Ruhe lassen. Nur Regeln.
export const STOERER = { handy: { v: 1, leben: 1 }, kaffee: { v: 0.9, leben: 1 }, wecker: { v: 0.72, leben: 2 }, lampe: { v: 0.95, leben: 1 }, muecke: { v: 1.3, leben: 1, zick: 1 }, nachricht: { v: 1.15, leben: 1 } };
export const STUFEN = { entspannt: { v: 0.78, takt: 1.25, herzen: 5 }, normal: { v: 1, takt: 1, herzen: 4 }, schwer: { v: 1.25, takt: 0.85, herzen: 3 } };
const FOLGE = [['handy', 'lampe'], ['handy', 'lampe', 'kaffee'], ['handy', 'kaffee', 'wecker', 'muecke'], ['handy', 'lampe', 'kaffee', 'wecker', 'muecke', 'muecke']]; const DAUER = 60; export const BOSSLEBEN = 6;
export function erstelle({ stufe = 'normal', zufall = Math.random, feld = { x: 7.5, y: 4.6 } } = {}) { const s = STUFEN[stufe] || STUFEN.normal; return { zeit: 0, phase: 'laeuft', s, zufall, feld, nr: 0, dinge: [], naechster: 1.2, schaf: 6, tiefe: 0, boss: null, herzen: s.herzen, herzenMax: s.herzen, kette: 0, ketteMax: 0, gestoppt: 0, schafe: 0, erschreckt: 0, punkte: 0, wach: 0, ereignisse: [] }; }
export const holeEreignisse = (w) => w.ereignisse.splice(0);
export const fortschritt = (w) => (w.boss ? 0.75 + 0.25 * (1 - w.boss.leben / BOSSLEBEN) : w.tiefe * 0.75);
function setze(w, art, winkel) { w.nr += 1; const d = { nr: w.nr, art, winkel, weg: 1.12, leben: STOERER[art]?.leben || 1, alter: 0, versatz: w.zufall() * 6 }; ort(w, d); w.dinge.push(d); return d; }
function ort(w, d) { if (d.art === 'schaf') { d.y = -w.feld.y * 0.62 + Math.abs(Math.sin(d.alter * 3.2)) * 0.7; d.x = d.seite * (w.feld.x + 1 - d.alter * 1.7); return; } const a = d.winkel + (STOERER[d.art].zick ? Math.sin(d.alter * 3 + d.versatz) * 0.35 : 0); d.x = Math.cos(a) * w.feld.x * d.weg; d.y = Math.sin(a) * w.feld.y * d.weg; }
export const bossort = (w) => ({ x: 0, y: w.feld.y * 0.74 });
export const ziele = (w) => [...w.dinge.filter((d) => d.art !== 'schaf').map((d) => ({ id: d.nr, x: d.x, y: d.y })), ...(w.boss?.offen > 0 ? [{ id: 'boss', ...bossort(w) }] : [])];
export function tippe(w, p) {
  if (w.phase !== 'laeuft') return false; let nah = null; let weite = 1.35; for (const d of w.dinge) { if (d.art === 'schaf') continue; const q = Math.hypot(d.x - p.x, d.y - p.y); if (q < weite) { weite = q; nah = d; } }
  if (!nah && w.boss) { const b = bossort(w); if (Math.hypot(b.x - p.x, b.y - p.y) < 2) { if (w.boss.offen > 0) { w.boss.leben -= 1; w.boss.offen = 0; w.boss.naechste = 1.1; w.kette += 1; w.ketteMax = Math.max(w.ketteMax, w.kette); w.punkte += 40; w.ereignisse.push({ art: 'bosstreffer', klang: 'volltreffer', ...b }); if (w.boss.leben <= 0) { w.dinge = []; w.phase = 'gewonnen'; w.punkte += 100; w.ereignisse.push({ art: 'bossweg', klang: 'bossweg', ...b }, { art: 'ende', gewonnen: true }); } } else w.ereignisse.push({ art: 'zu', klang: 'prallt', ...b }); return true; } }
  if (!nah) { const s = w.dinge.find((d) => d.art === 'schaf' && !d.weg2 && Math.hypot(d.x - p.x, d.y - p.y) < 1); if (s) { s.weg2 = true; w.erschreckt += 1; w.kette = 0; w.ereignisse.push({ art: 'schreck', klang: 'riskant', x: s.x, y: s.y }); return true; } w.ereignisse.push({ art: 'leer' }); return false; }
  nah.leben -= 1; if (nah.leben > 0) { nah.weg = Math.min(1.1, nah.weg + 0.12); nah.zuckt = 0.3; w.ereignisse.push({ art: 'treffer', klang: 'lenken', x: nah.x, y: nah.y, was: nah.art }); return true; }
  w.dinge.splice(w.dinge.indexOf(nah), 1); w.gestoppt += 1; w.kette += 1; w.ketteMax = Math.max(w.ketteMax, w.kette); w.punkte += 10 + Math.min(10, w.kette) * 2; w.ereignisse.push({ art: 'aus', stapel: 1 + (w.kette - 1) % 11, kette: w.kette, x: nah.x, y: nah.y, was: nah.art }); return true;
}
export function schritt(w, dt) {
  w.zeit += dt; w.wach = Math.max(0, w.wach - dt); if (w.phase !== 'laeuft') return;
  if (!w.boss) {
    w.tiefe = Math.min(1, w.tiefe + dt / DAUER); w.naechster -= dt; if (w.naechster <= 0) { const f = FOLGE[Math.min(3, Math.floor(w.tiefe * 4))]; const a = w.zufall() * Math.PI * 1.3 - Math.PI * 0.15; setze(w, f[Math.floor(w.zufall() * f.length)], a); w.naechster = (1.75 - w.tiefe * 0.85) * w.s.takt * (0.8 + w.zufall() * 0.4); }
    w.schaf -= dt; if (w.schaf <= 0) { const d = setze(w, 'schaf', 0); d.seite = w.zufall() < 0.5 ? -1 : 1; ort(w, d); w.schaf = 8 + w.zufall() * 4; }
    if (w.tiefe >= 1 && !w.dinge.some((d) => d.art !== 'schaf')) { w.boss = { leben: BOSSLEBEN, naechste: 2, rest: 0, offen: 0 }; w.ereignisse.push({ art: 'boss', klang: 'elite' }); } else if (w.tiefe >= 1) w.naechster = 9;
  } else { const b = w.boss; // Dauerklingler: schickt Nachrichten, klingelt dann kurz und ist nur in diesem Moment auszuschalten.
    if (b.offen > 0) { b.offen = Math.max(0, b.offen - dt); if (!b.offen) b.naechste = 0.6; } else { b.naechste -= dt; if (b.naechste <= 0) { if (b.rest < 3) { b.rest += 1; const a = Math.PI * (0.12 + 0.76 * w.zufall()); setze(w, 'nachricht', b.rest % 2 ? a : a + Math.PI * (w.zufall() < 0.5 ? 0.2 : -0.2)); b.naechste = 0.62 * w.s.takt; } else { b.rest = 0; b.offen = 2.1 * w.s.takt; w.ereignisse.push({ art: 'klingelt', klang: 'warnung' }); } } } }
  for (const d of [...w.dinge]) { d.alter += dt; d.zuckt = Math.max(0, (d.zuckt || 0) - dt); if (d.art === 'schaf') { ort(w, d); if (d.weg2) d.alter += dt * 3; if (d.alter * 1.7 > (w.feld.x + 1) * 2 && w.dinge.includes(d)) { w.dinge.splice(w.dinge.indexOf(d), 1); if (!d.weg2) { w.schafe += 1; w.punkte += 25; w.ereignisse.push({ art: 'schaf', klang: 'karte', x: 0, y: 0 }); } } continue; }
    d.weg -= dt * STOERER[d.art].v * w.s.v * (0.15 + w.tiefe * 0.055); ort(w, d); if (d.weg < 0.24) { w.dinge.splice(w.dinge.indexOf(d), 1); w.herzen -= 1; w.kette = 0; w.wach = 1.4; w.ereignisse.push({ art: 'geweckt', klang: 'getroffen', herz: true, x: d.x, y: d.y }); if (w.herzen <= 0) { w.phase = 'verloren'; w.ereignisse.push({ art: 'ende', gewonnen: false }); return; } } }
}
export const berechneSterne = (w) => { const g = w.phase === 'gewonnen'; return [g, g && w.herzen >= w.herzenMax - 1, g && !w.erschreckt]; };
export const berechneXp = (w) => Math.round((w.phase === 'gewonnen' ? 60 : 10) + w.gestoppt * 0.5 + w.schafe * 2);
export const werte = (w) => [['Punkte', w.punkte], ['Schafe', w.schafe]];

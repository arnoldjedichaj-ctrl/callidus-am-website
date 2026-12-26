// Kraftwerk: im richtigen Moment heben und rechtzeitig Pause machen. Nur Regeln.
// Heben sammelt Reize, erst in der Pause werden sie zu Kraft. Wer nie ruht, überlastet sich.
export const ZIELE = [5, 6, 7, 9, 11]; export const RUHE = 0.7; const WANDEL = 0.26;
export const STUFEN = { entspannt: { v: 0.8, weit: 1.3, herzen: 4, zeit: 150 }, normal: { v: 1, weit: 1.05, herzen: 3, zeit: 120 }, schwer: { v: 1.2, weit: 0.85, herzen: 3, zeit: 100 } };
export function erstelle({ stufe = 'normal', zufall = Math.random } = {}) { const s = STUFEN[stufe] || STUFEN.normal; const w = { zeit: 0, phase: 'laeuft', s, zufall, takt: 0, zeiger: -1, mitte: 0, stufe: 0, kraft: 0, reize: 0, muede: 0, hub: 0, sperre: 0, ruhe: 0, wandelt: 0, rest: s.zeit, herzen: s.herzen, herzenMax: s.herzen, kette: 0, ketteMax: 0, perfekt: 0, hebungen: 0, punkte: 0, ueberlastet: 0, pause: 0, ereignisse: [] }; return w; }
export const holeEreignisse = (w) => w.ereignisse.splice(0);
export const breite = (w) => 0.3 * w.s.weit * (1 - 0.5 * w.muede) * (1 - w.stufe * 0.05);
export const kosten = (w) => 0.22 + w.stufe * 0.014;
export const ruht = (w) => w.ruhe > RUHE;
export const fortschritt = (w) => (Math.min(4, w.stufe) + Math.min(1, w.kraft / ZIELE[Math.min(4, w.stufe)])) / 5;
const summe = ZIELE.reduce((a, b) => a + b, 0);
export function tippe(w) {
  if (w.phase !== 'laeuft' || w.hub || w.sperre || w.pause) return false; w.ruhe = 0; w.wandelt = 0; const d = Math.abs(w.zeiger - w.mitte); const b = breite(w); w.hebungen += 1;
  if (w.muede + kosten(w) > 1) { w.herzen -= 1; w.ueberlastet += 1; w.reize = 0; w.kette = 0; w.muede = 1; w.sperre = 1.8; w.ereignisse.push({ art: 'ueberlast', klang: 'getroffen', herz: true }); if (w.herzen <= 0) { w.phase = 'verloren'; w.ereignisse.push({ art: 'ende', gewonnen: false }); } return true; }
  if (d > b) { w.muede = Math.min(1, w.muede + 0.13); w.kette = 0; w.sperre = 0.45; w.ereignisse.push({ art: 'daneben', klang: 'leer' }); return true; }
  const genau = d < b * 0.42; w.reize += genau ? 2 : 1; w.muede += kosten(w); w.hub = 0.75; w.perfekt += genau ? 1 : 0; w.kette = genau ? w.kette + 1 : 0; w.ketteMax = Math.max(w.ketteMax, w.kette); w.punkte += genau ? 20 + Math.min(8, w.kette) * 5 : 10; w.mitte = (w.zufall() - 0.5) * 1.1; w.ereignisse.push({ art: 'hub', genau, stapel: genau ? w.kette : 0, kette: w.kette }); return true;
}
export function schritt(w, dt) {
  w.zeit += dt; if (w.phase !== 'laeuft') return;
  if (w.pause) { w.pause = Math.max(0, w.pause - dt); w.muede = Math.max(0, w.muede - dt * 0.8); return; }
  w.rest = Math.max(0, w.rest - dt); w.sperre = Math.max(0, w.sperre - dt); if (w.hub) { w.hub = Math.max(0, w.hub - dt); w.ruhe = 0; } else { w.takt += dt * (1.75 + w.stufe * 0.24) * w.s.v; w.zeiger = Math.sin(w.takt); w.ruhe += dt; }
  if (ruht(w)) { w.muede = Math.max(0, w.muede - dt * 0.42); w.wandelt += dt; if (w.reize && w.wandelt >= WANDEL) { w.wandelt = 0; w.reize -= 1; w.kraft += 1; w.punkte += 5; w.ereignisse.push({ art: 'kraft', stapel: w.kraft });
    if (w.kraft >= ZIELE[w.stufe]) { w.kraft = Math.min(w.reize + w.kraft - ZIELE[w.stufe], 2); w.reize = 0; w.stufe += 1; w.punkte += 50; const boss = w.stufe === 4; w.ereignisse.push({ art: 'stufe', nr: w.stufe, boss, klang: boss ? 'elite' : 'aufstieg' }); if (w.stufe >= 5) { w.phase = 'gewonnen'; w.ereignisse.push({ art: 'ende', gewonnen: true }); } else w.pause = 1.8; } } }
  if (!w.rest && w.phase === 'laeuft') { w.phase = 'verloren'; w.ereignisse.push({ art: 'ende', gewonnen: false }); }
}
export const berechneSterne = (w) => { const g = w.phase === 'gewonnen'; return [g, g && !w.ueberlastet, g && w.perfekt / Math.max(1, w.hebungen) >= 0.5]; };
export const berechneXp = (w) => Math.round((w.phase === 'gewonnen' ? 60 : 10) + w.stufe * 6 + w.perfekt * 0.5);
export const werte = (w) => [['Punkte', w.punkte], ['Lichter', `${Math.min(5, w.stufe)} von 5`]];
export const GESAMT = summe;

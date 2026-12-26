// KI-Labor: Finde die Zelle, die anders ist, bevor der Roboter fertig ist. Manchmal irrt er sich. Nur Regeln.
export const STUFEN = { entspannt: { zeit: 1.45, herzen: 5 }, normal: { zeit: 1, herzen: 4 }, schwer: { zeit: 0.75, herzen: 3 } }; export const RUNDEN = 11; export const BOSSLEBEN = 5; export const ARTEN = ['stacheln', 'farbe', 'augen', 'groesse', 'dreh', 'takt'];
const GITTER = [[3, 2], [3, 3], [3, 3], [3, 4], [3, 4], [4, 4], [4, 4], [4, 4], [4, 5], [4, 5], [4, 5]];
export function erstelle({ stufe = 'normal', zufall = Math.random } = {}) { const s = STUFEN[stufe] || STUFEN.normal; const w = { zeit: 0, phase: 'laeuft', s, zufall, runde: 0, zellen: [], spalten: 3, zeilen: 2, art: '', zustand: 'kommt', takt: 0.6, lauf: 0, dauer: 8, tipp: null, tippAb: 0, irrt: false, boss: null, wirbel: 0, herzen: s.herzen, herzenMax: s.herzen, kette: 0, ketteMax: 0, gefunden: 0, geglaubt: 0, irrtuemer: 0, erkannt: 0, punkte: 0, farbton: 0, ereignisse: [] }; neu(w); return w; }
export const holeEreignisse = (w) => w.ereignisse.splice(0);
export const fortschritt = (w) => (w.boss ? 0.7 + 0.3 * (1 - w.boss.leben / BOSSLEBEN) : w.runde / RUNDEN * 0.7);
function neu(w) {
  const [sp, ze] = w.boss ? [4, 4] : GITTER[Math.min(GITTER.length - 1, w.runde)]; w.spalten = sp; w.zeilen = ze; const moeglich = w.runde < 2 ? ARTEN.slice(0, 2) : w.runde < 5 ? ARTEN.slice(0, 4) : ARTEN; const wahl = moeglich.filter((a) => a !== w.art); w.art = wahl[Math.floor(w.zufall() * wahl.length)];
  const anders = Math.floor(w.zufall() * sp * ze); w.zellen = Array.from({ length: sp * ze }, (_, i) => ({ nr: i, platz: i, anders: i === anders, aus: false })); w.farbton = (w.farbton + 1 + Math.floor(w.zufall() * 3)) % 5; w.lauf = 0; w.dauer = (w.boss ? 7.5 : 6 + sp * ze * 0.14) * w.s.zeit; w.zustand = 'kommt'; w.takt = 0.6; w.wirbel = 1.4;
  w.tipp = null; w.irrt = false; w.tippAb = 0; if (w.boss || w.runde >= 4) { if (w.zufall() < 0.62) { w.tippAb = 0.28 + w.zufall() * 0.12; w.irrt = w.zufall() < 0.55; if (w.irrt) w.irrtuemer += 1; } }
}
export const finde = (w) => w.zellen.find((z) => z.anders);
export const ziele = (w) => (w.zustand === 'wahl' ? w.zellen.filter((z) => !z.aus).map((z) => ({ id: z.nr, x: z.platz % w.spalten, y: -Math.floor(z.platz / w.spalten) })) : []);
export function tippe(w, id) {
  const z = w.zellen[id]; if (w.phase !== 'laeuft' || w.zustand !== 'wahl' || !z || z.aus) return false;
  if (z.anders) { const boss = w.boss; w.gefunden += 1; if (w.irrt && w.tipp !== null) w.erkannt += 1; w.kette += 1; w.ketteMax = Math.max(w.ketteMax, w.kette); w.punkte += 20 + Math.round((1 - w.lauf) * 30) + Math.min(8, w.kette) * 5; if (boss) boss.leben -= 1; w.zustand = 'zeig'; w.takt = 1; w.ereignisse.push({ art: 'gefunden', stapel: w.kette, kette: w.kette, id }); return true; }
  z.aus = true; if (id === w.tipp) w.geglaubt += 1; w.kette = 0; verliere(w, 'falsch', id); return true;
}
function verliere(w, art, id) { w.herzen -= 1; w.ereignisse.push({ art, klang: 'entkommen', herz: true, id }); if (w.herzen <= 0) { w.zustand = 'zeig'; w.takt = 1; } }
export function schritt(w, dt) {
  w.zeit += dt; if (w.phase !== 'laeuft') return;
  if (w.zustand === 'wahl') {
    w.lauf = Math.min(1, w.lauf + dt / w.dauer); if (w.tippAb && w.lauf >= w.tippAb && w.tipp === null) { const l = w.zellen.filter((z) => !z.aus && z.anders !== w.irrt); w.tipp = l[Math.floor(w.zufall() * l.length)].nr; w.ereignisse.push({ art: 'tipp', klang: 'schild' }); }
    if (w.boss) { w.wirbel -= dt; if (w.wirbel <= 0 && w.lauf < 0.85) { w.wirbel = 1.7; const z = Math.floor(w.zufall() * w.zeilen); for (const q of w.zellen) if (Math.floor(q.platz / w.spalten) === z) q.platz = z * w.spalten + (q.platz % w.spalten + 1) % w.spalten; w.ereignisse.push({ art: 'wirbel', klang: 'lenken' }); } }
    if (w.lauf >= 1) { w.kette = 0; w.zustand = 'zeig'; w.takt = 1.3; verliere(w, 'zuspaet', finde(w).nr); } return;
  }
  w.takt -= dt; if (w.takt > 0) return; if (w.zustand === 'kommt') { w.zustand = 'wahl'; return; }
  if (w.herzen <= 0) { w.phase = 'verloren'; w.ereignisse.push({ art: 'ende', gewonnen: false }); return; } if (w.boss?.leben <= 0) { w.phase = 'gewonnen'; w.punkte += 100; w.ereignisse.push({ art: 'bossweg', klang: 'bossweg' }, { art: 'ende', gewonnen: true }); return; }
  w.runde += 1; if (w.runde === RUNDEN) { w.boss = { leben: BOSSLEBEN }; w.ereignisse.push({ art: 'boss', klang: 'elite' }); } neu(w); w.ereignisse.push({ art: 'neu' });
}
export const berechneSterne = (w) => { const g = w.phase === 'gewonnen'; return [g, g && w.herzen >= w.herzenMax - 1, g && !w.geglaubt]; };
export const berechneXp = (w) => Math.round((w.phase === 'gewonnen' ? 60 : 10) + w.gefunden * 2);
export const werte = (w) => [['Punkte', w.punkte], ['Gefunden', w.gefunden]];

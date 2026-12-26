// Herzschlag-Lauf: im Takt des Herzens springen, der Schweinehund ist hinterher. Nur Regeln.
// Aufwärmen, Laufen, Sprint, Auslaufen: Das Herz schlägt erst ruhig, dann schnell, dann wieder ruhig.
export const PHASEN = [{ bpm: 96, takte: 6, tempo: 6.2, art: 'warm' }, { bpm: 114, takte: 10, tempo: 7.6, art: 'lauf' }, { bpm: 132, takte: 11, tempo: 9.2, art: 'sprint' }, { bpm: 92, takte: 3, tempo: 5.6, art: 'aus' }];
const MUSTER = { warm: [[0, 4], [0, 4], [0, 4], [0, 2, 4]], lauf: [[0, 2, 4], [0, 4, 6], [0, 3, 6], [0, 2, 4, 6]], sprint: [[0, 2, 4, 6], [0, 3, 6], [0, 2, 4], [0, 2, 5]], aus: [[0, 4], [0]] }; // Achtel im Takt
export const STUFEN = { entspannt: { v: 0.92, genau: 0.11, gut: 0.24, herzen: 6 }, normal: { v: 1, genau: 0.085, gut: 0.19, herzen: 5 }, schwer: { v: 1.12, genau: 0.065, gut: 0.15, herzen: 4 } };
export const SPRUNG = 0.4; export const VORLAUF = 2.6; const ARTEN = ['huerde', 'kiste', 'pfuetze'];

export function erstelle({ stufe = 'normal', zufall = Math.random } = {}) {
  const s = STUFEN[stufe] || STUFEN.normal; const noten = []; const achtel = []; const wege = []; let t = VORLAUF; let weg = VORLAUF * PHASEN[0].tempo; let nr = 0;
  PHASEN.forEach((p, i) => {
    const d = 30 / (p.bpm * s.v); wege.push({ t, weg, tempo: p.tempo * s.v, phase: i });
    for (let k = 0; k < p.takte; k += 1) { const m = MUSTER[p.art]; const muster = m[Math.floor(zufall() * m.length)]; for (let a = 0; a < 8; a += 1) { achtel.push({ t: t + a * d, nr: achtel.length, phase: i }); if (muster.includes(a)) { noten.push({ nr, t: t + a * d, hinweg: weg + a * d * p.tempo * s.v, art: ARTEN[Math.floor(zufall() * 3)], phase: i, zustand: '' }); nr += 1; } } t += 8 * d; weg += 8 * d * p.tempo * s.v; }
  });
  return { zeit: 0, phase: 'laeuft', s, noten, achtel, wege, ende: t + 0.6, naechster: 0, naechste: 0, abschnitt: 0, weg: 0, luft: 0, sperre: 0, stolpert: 0, herzen: s.herzen, herzenMax: s.herzen, kette: 0, ketteMax: 0, perfekt: 0, getroffen: 0, punkte: 0, schlag: 0, ereignisse: [] };
}
export const holeEreignisse = (w) => w.ereignisse.splice(0);
export const fortschritt = (w) => Math.min(1, w.zeit / w.ende);
export function wegBei(w, t) { let q = w.wege[0]; for (const x of w.wege) if (x.t <= t) q = x; return q.weg + (t - q.t) * q.tempo; }

export function tippe(w) {
  if (w.phase !== 'laeuft' || w.luft > 0.1 || w.sperre) return false; const n = w.noten.find((x) => !x.zustand && x.t - w.zeit > -w.s.gut); const d = n ? n.t - w.zeit : 9; w.luft = SPRUNG;
  if (d > w.s.gut) { w.sperre = SPRUNG + 0.22; /* Wildes Tippen hilft nicht. */ w.kette = 0; w.ereignisse.push({ art: 'hopser', klang: 'lenken' }); return true; }
  const genau = Math.abs(d) <= w.s.genau; n.zustand = genau ? 'genau' : 'gut'; w.getroffen += 1; w.kette = genau ? w.kette + 1 : 0; w.ketteMax = Math.max(w.ketteMax, w.kette); w.perfekt += genau ? 1 : 0; w.punkte += genau ? 20 + Math.min(10, w.kette) * 5 : 10; w.ereignisse.push({ art: 'sprung', genau, stapel: genau ? w.kette : 0, kette: w.kette });
  if (genau && w.kette % 12 === 0 && w.herzen < w.herzenMax) { w.herzen += 1; w.ereignisse.push({ art: 'herz', klang: 'karte' }); } return true;
}
export function schritt(w, dt) {
  w.zeit += dt; w.luft = Math.max(0, w.luft - dt); w.sperre = Math.max(0, w.sperre - dt); w.stolpert = Math.max(0, w.stolpert - dt); w.schlag = Math.max(0, w.schlag - dt * 3.4); if (w.phase !== 'laeuft') return; w.weg = wegBei(w, w.zeit);
  while (w.naechster < w.achtel.length && w.achtel[w.naechster].t - w.zeit < 0.1) { const a = w.achtel[w.naechster]; w.naechster += 1; w.ereignisse.push({ art: 'takt', nr: a.nr, warte: Math.max(0, a.t - w.zeit), abschnitt: a.phase }); }
  while (w.naechste < w.achtel.length && w.achtel[w.naechste].t <= w.zeit) { const a = w.achtel[w.naechste]; if (a.nr % 2 === 0) w.schlag = 1; if (a.phase !== w.abschnitt) { w.abschnitt = a.phase; w.ereignisse.push({ art: 'abschnitt', nr: a.phase, klang: 'aufstieg' }); } w.naechste += 1; }
  for (const n of w.noten) { if (n.zustand || n.t - w.zeit > -w.s.gut) continue; n.zustand = 'verpasst'; w.kette = 0; w.herzen -= 1; w.stolpert = 0.6; w.ereignisse.push({ art: 'stolpern', klang: 'entkommen', herz: true }); if (w.herzen <= 0) { w.phase = 'verloren'; w.ereignisse.push({ art: 'ende', gewonnen: false }); return; } }
  if (w.zeit >= w.ende) { w.phase = 'gewonnen'; w.punkte += 100; w.ereignisse.push({ art: 'ende', gewonnen: true }); }
}
export const berechneSterne = (w) => { const g = w.phase === 'gewonnen'; return [g, g && w.herzen >= w.herzenMax - 1, g && w.perfekt / w.noten.length >= 0.6]; };
export const berechneXp = (w) => Math.round((w.phase === 'gewonnen' ? 60 : 10) + w.perfekt * 0.5);
export const werte = (w) => [['Punkte', w.punkte], ['Genau', `${w.perfekt} von ${w.noten.length}`]];

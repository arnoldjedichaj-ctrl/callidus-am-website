// Zucker-Detektiv: Welches Produkt enthält je 100 Gramm am meisten Zucker? Nur Regeln.
// Zuckerwürfel (3 g) je 100 g nach der Übersichtstabelle der Verbraucherzentrale Brandenburg, Stand 01/2019, dort an einzelnen Produkten gemessen.
export const PRODUKTE = [{ id: 'eistee', w: 2 }, { id: 'vanillemilch', w: 3 }, { id: 'cola', w: 4 }, { id: 'joghurt', w: 6 }, { id: 'riegel', w: 9 }, { id: 'flocken', w: 11 }, { id: 'keks', w: 12 }, { id: 'gummi', w: 15 }, { id: 'schoko', w: 18 }, { id: 'creme', w: 19 }];
export const STUFEN = { entspannt: { zeit: 1.4, herzen: 5 }, normal: { zeit: 1, herzen: 4 }, schwer: { zeit: 0.72, herzen: 3 } }; export const RUNDEN = 10; export const BOSSLEBEN = 6; export const ZEIGEN = 2.1;
export function erstelle({ stufe = 'normal', zufall = Math.random } = {}) { const s = STUFEN[stufe] || STUFEN.normal; const w = { zeit: 0, phase: 'laeuft', s, zufall, runde: 0, waren: [], uhr: 0, uhrMax: 1, zustand: 'kommt', takt: 0.7, gewaehlt: null, boss: null, tausch: 0, herzen: s.herzen, herzenMax: s.herzen, kette: 0, ketteMax: 0, richtig: 0, fehler: 0, punkte: 0, zuletzt: '', ereignisse: [] }; neu(w); return w; }
export const holeEreignisse = (w) => w.ereignisse.splice(0);
export const fortschritt = (w) => (w.boss ? 0.65 + 0.35 * (1 - w.boss.leben / BOSSLEBEN) : w.runde / RUNDEN * 0.65);
export const loesung = (w) => w.waren.reduce((a, b) => (b.w > a.w ? b : a));
const mische = (l, z) => { const a = [...l]; for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(z() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function neu(w) {
  const n = w.runde < 3 ? 2 : 3; const luecke = w.boss ? 1 : w.runde < 3 ? 6 : w.runde < 6 ? 3 : 2; let wahl;
  for (let k = 0; k < 60; k += 1) { wahl = mische(PRODUKTE, w.zufall).slice(0, n); const o = wahl.map((x) => x.w).sort((a, b) => b - a); const kenn = [...wahl].map((x) => x.id).sort().join(); if (o[0] - o[1] >= luecke && kenn !== w.zuletzt) { w.zuletzt = kenn; break; } }
  w.waren = wahl.map((p, i) => ({ ...p, platz: i })); w.gewaehlt = null; w.zustand = 'kommt'; w.takt = 0.7; w.uhrMax = (w.boss ? 4.4 : Math.max(4.2, 7 - w.runde * 0.3)) * w.s.zeit; w.uhr = w.uhrMax; w.tausch = 1.1;
}
export const ziele = (w) => (w.zustand === 'wahl' ? w.waren.map((p) => ({ id: p.id, x: p.platz, y: 0 })) : []);
export function tippe(w, id) {
  if (w.phase !== 'laeuft' || w.zustand !== 'wahl' || !w.waren.some((p) => p.id === id)) return false; loese(w, id); return true;
}
function loese(w, id) {
  const l = loesung(w); const ok = id === l.id; w.gewaehlt = id; w.zustand = 'zeig'; w.takt = ZEIGEN; if (ok) { w.richtig += 1; w.kette += 1; w.ketteMax = Math.max(w.ketteMax, w.kette); w.punkte += 20 + Math.round(w.uhr / w.uhrMax * 20) + Math.min(8, w.kette) * 5; if (w.boss) w.boss.leben -= 1; w.ereignisse.push({ art: 'richtig', stapel: w.kette, kette: w.kette, id }); } else { w.fehler += 1; w.kette = 0; w.herzen -= 1; w.ereignisse.push({ art: 'falsch', klang: 'entkommen', herz: true, id }); }
}
export function schritt(w, dt) {
  w.zeit += dt; if (w.phase !== 'laeuft') return;
  if (w.zustand === 'wahl') { w.uhr = Math.max(0, w.uhr - dt); if (w.boss) { w.tausch -= dt; if (w.tausch <= 0 && w.uhr > 0.9) { w.tausch = 1.25; const a = Math.floor(w.zufall() * 3); const b = (a + 1 + Math.floor(w.zufall() * 2)) % 3; for (const p of w.waren) p.platz = p.platz === a ? b : p.platz === b ? a : p.platz; w.ereignisse.push({ art: 'tausch', klang: 'lenken' }); } } if (!w.uhr) loese(w, null); return; }
  w.takt -= dt; if (w.takt > 0) return; if (w.zustand === 'kommt') { w.zustand = 'wahl'; return; }
  if (w.herzen <= 0) { w.phase = 'verloren'; w.ereignisse.push({ art: 'ende', gewonnen: false }); return; } if (w.boss?.leben <= 0) { w.phase = 'gewonnen'; w.punkte += 100; w.ereignisse.push({ art: 'bossweg', klang: 'bossweg' }, { art: 'ende', gewonnen: true }); return; }
  w.runde += 1; if (w.runde === RUNDEN) { w.boss = { leben: BOSSLEBEN }; w.ereignisse.push({ art: 'boss', klang: 'elite' }); } neu(w); w.ereignisse.push({ art: 'neu' });
}
export const berechneSterne = (w) => { const g = w.phase === 'gewonnen'; return [g, g && w.fehler <= 1, g && w.ketteMax >= 8]; };
export const berechneXp = (w) => Math.round((w.phase === 'gewonnen' ? 60 : 10) + w.richtig * 2);
export const werte = (w) => [['Punkte', w.punkte], ['Richtig', `${w.richtig} von ${w.richtig + w.fehler}`]];

// Schutzwall: Regeln und Testspieler.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as W from '../src/scripts/spiel/wall.js';

const lies = (n) => JSON.parse(readFileSync(new URL(`../src/data/${n}.json`, import.meta.url), 'utf8'));
const { erreger } = lies('spiel-erreger'); const { wall: wallkarten, kraefte } = lies('spiel-karten');
const region = lies('spiel-welten').welten.find((x) => x.spiel === 'wall');
const neu = (o = {}) => W.erstelleWelt({ erreger, wallkarten, region, saat: 7, ...o });
const leer = (o) => { const w = neu(o); w.naechste = 1e9; w.symbolZeit = 1e9; return w; };
const laufe = (w, sek, ein) => { for (let i = 0; i < sek * 60; i += 1) W.schritt(w, 1 / 60, ein); };
const strich = (w, x1, x2, y) => { W.setzeAn(w, x1, y); W.ziehe(w, x2, y); W.setzeAb(w); };

// Testspieler mit begrenztem Tempo: „gut“ zieht alle 0,55 s einen Strich, „mittel“ alle 1,05 s und ungenau, „neuling“ langsam, ungenau und oft abgelenkt, „lager“ stur vor der Wunde.
function spiele(stufe, koennen, saat, modus = 'welt', grenze = 260) {
  const w = neu({ stufe, saat, modus }); let z = saat * 7919 % 9973; const los = () => { z = (z * 16807 + 11) % 2147483647; return z / 2147483647; }; let warte = 0;
  while (W.laeuft(w) && w.zeit < grenze) {
    warte -= 0.05;
    if (warte <= 0 && koennen === 'lager') { warte = 0.6; if (w.vorrat > w.riss * 2 + 8) strich(w, -w.riss - 4, w.riss + 4, -14); } else if (warte <= 0 && (koennen === 'mittel' || koennen === 'neuling') && los() < (koennen === 'mittel' ? 0.18 : 0.26)) { warte = 0.9; } else if (warte <= 0 && koennen !== 'still') {
      const fehler = koennen === 'gut' ? 1.5 : koennen === 'mittel' ? 6 : 8; const da = w.gegner.filter((g) => !g.klebt && g.y > -95).sort((a, b) => b.y - a.y); const b = w.boss; warte = koennen === 'gut' ? 0.55 : koennen === 'mittel' ? 1.05 : 1.3;
      if (b && (b.lage === 'zielt' || (b.lage === 'rammt' && b.y < -50)) && !b.tot) { const t = 0.55; const x = b.x + (b.ziel - b.x) * t + (los() - 0.5) * fehler * 2; const y = b.y * (1 - t); strich(w, x - 12, x + 12, y); } else if (da.length) {
        const g = da[0]; const nah = da.filter((q) => Math.abs(q.y - g.y) < 11 && Math.abs(q.x - g.x) < 28); const y = Math.min(-4, g.y + 9); const e = (los() - 0.5) * fehler * 2; strich(w, Math.min(...nah.map((q) => q.x)) - 5 + e, Math.max(...nah.map((q) => q.x)) + 5 + e, y);
      } else { const q = w.symbole.find((s) => !s.karte.kurzpreis && Math.abs(s.x) < 45); if (q) { W.setzeAn(w, q.x, q.y); W.setzeAb(w); } }
    }
    for (let i = 0; i < 3; i += 1) W.schritt(w, 1 / 60);
    W.holeEreignisse(w);
  }
  return w;
}

test('Wall fängt Erreger, die Zelle frisst sie, ohne Wall leidet die Wunde', () => {
  for (const mit of [true, false]) {
    const w = leer(); const g = W.setzeErreger(w, 'staph', 0, -30); g.ziel = 0; if (mit) strich(w, -12, 12, -18); laufe(w, 3);
    assert.equal(w.spieler.hp < 100, !mit); assert.equal(w.statistik.besiegt.staph || 0, mit ? 1 : 0);
  }
});
test('Vorrat ist begrenzt, füllt sich nach, und der Wall zerfällt', () => {
  const w = leer(); for (let i = 0; i < 5; i += 1) strich(w, -45, 45, -20 - i * 8); assert.ok(w.vorrat < W.STUECK); assert.ok(w.wall.length <= 30); laufe(w, 5.6); assert.equal(w.wall.length, 0); assert.equal(w.vorrat, w.vorratMax);
});
test('Volltreffer zählt je Linie nur einmal je Erreger', () => {
  const w = leer(); for (let i = 0; i < 4; i += 1) { const g = W.setzeErreger(w, 'staph', -15 + i * 10, -40); g.tempo = 19; } strich(w, -26, 26, -30); laufe(w, 1); assert.equal(W.holeEreignisse(w).filter((e) => e.art === 'volltreffer').length, 1);
});
test('Antibiotikum: nur Bakterien, unnötig bei Pilzen', () => {
  const w = leer(); for (let i = 0; i < 3; i += 1) W.setzeErreger(w, 'staph', i * 9, -60); W.setzeErreger(w, 'pilz', -20, -60);
  const e = W.nutzeAntibiotikum(w); assert.deepEqual([e.getroffen, e.unnoetig, w.gegner.length, w.gegner[0].typ], [3, false, 1, 'pilz']); w.antibiotika = 1; assert.equal(W.nutzeAntibiotikum(w).unnoetig, true); assert.equal(W.nutzeAntibiotikum(w), null);
});
test('Endgegner prallt an genug Wall ab, sonst reißt die Wunde auf', () => {
  for (const mit of [true, false]) {
    const w = leer(); w.naechsterBoss = 0; laufe(w, 0.1); const hp = w.boss.hp; w.boss.rest = 0; laufe(w, 0.1); w.gegner = []; const { riss } = w;
    for (let i = 0; i < 120 && w.boss.lage !== 'rammt'; i += 1) laufe(w, 0.05); if (mit) { const x = (w.boss.x + w.boss.ziel) / 2; strich(w, x - 14, x + 14, w.boss.y / 2); } for (let i = 0; i < 80 && w.boss.lage === 'rammt'; i += 1) laufe(w, 0.05);
    assert.equal(w.boss.hp, mit ? hp - 1 : hp); assert.equal(w.riss > riss, !mit);
  }
});
test('Symbole wirken, Tasten zeichnen', () => {
  for (const k of wallkarten) { const w = leer(); w.spieler.hp = 40; W.wirke(w, k); assert.ok(kraefte[k.kraft], k.id); assert.equal(w.verlauf[0].note, k.kurzpreis ? 'riskant' : 'gut'); }
  const w = leer(); laufe(w, 0.4, { x: 1, y: 0 }); assert.ok(w.wall.length > 8); laufe(w, 0.1); assert.equal(w.linie, null);
  const q = { id: 1, karte: wallkarten[0], x: 10, y: -40, vx: 0, r: 7, alter: 0 }; w.symbole.push(q); W.setzeAn(w, 10, -40); assert.ok(q.weg);
});
test('Jede Stufe ist zu gewinnen und zu verlieren, Endlos geht weiter', () => {
  const tafel = {}; const n = 12;
  for (const stufe of Object.keys(W.STUFEN)) {
    const lauf = (k) => Array.from({ length: n }, (_, i) => spiele(stufe, k, i * 31 + 5)); const [g, m, a, l, s] = ['gut', 'mittel', 'neuling', 'lager', 'still'].map(lauf); const siege = (r) => r.filter((w) => w.phase === 'gewonnen').length; const d = (r, f) => Math.round(r.reduce((a, w) => a + f(w), 0) / n);
    tafel[stufe] = { gut: siege(g), mittel: siege(m), neuling: siege(a), neulingBoss: a.filter((w) => w.boss).length, lager: siege(l), still: siege(s), zeitGut: d(g, (w) => w.zeit), zeitMittel: d(m, (w) => w.zeit), zeitNeuling: d(a, (w) => w.zeit), zeitLager: d(l, (w) => w.zeit), zeitStill: d(s, (w) => w.zeit), hpGut: d(g, (w) => w.spieler.hp), hpMittel: d(m, (w) => w.spieler.hp), xp: d(m, W.berechneXp) };
  }
  console.table(tafel);
  for (const [k, q] of Object.entries(tafel)) { assert.ok(q.gut >= 9, `${k} kaum gewinnbar`); assert.equal(q.still, 0); assert.ok(q.lager <= q.mittel, `${k}: stures Mauern ist zu stark`); }
  assert.ok(tafel.normal.neuling >= 7, 'Normal ist für Neulinge zu schwer'); assert.ok(tafel.entspannt.neuling >= 9, 'Entspannt ist für Neulinge zu schwer'); assert.ok(tafel.schwer.neuling <= tafel.normal.neuling);
  const e = spiele('entspannt', 'gut', 5, 'endlos', 260); assert.ok(e.bosse >= 1); assert.deepEqual(W.berechneSterne(e), [false, false, false]);
});

// Rutschpartie: Regeln und Testspieler.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/scripts/spiel/rutsche.js';

const lies = (n) => JSON.parse(readFileSync(new URL(`../src/data/${n}.json`, import.meta.url), 'utf8'));
const { erreger } = lies('spiel-erreger'); const { rutsche: rutschkarten, kraefte } = lies('spiel-karten');
const region = lies('spiel-welten').welten.find((x) => x.spiel === 'rutsche');
const neu = (o = {}) => F.erstelleWelt({ erreger, rutschkarten, region, saat: 7, ...o });
const leer = (o) => { const w = neu(o); w.bis = 1e9; return w; };
const ding = (w, art, spur, vor, extra = {}) => { const d = { id: w.naechsteId++, art, spur, x: spur, z: w.weg + vor, y: 0, ...extra }; w.dinge.push(d); return d; };
const laufe = (w, sek) => { for (let i = 0; i < sek * 60; i += 1) F.schritt(w, 1 / 60); };

// Ein Testspieler: „gut“ sieht 13 Einheiten voraus, „mittel“ reagiert später und verpasst manches, „neuling“ reagiert spät und verpasst vieles.
function spiele(stufe, koennen, saat, modus = 'welt', grenze = 260) {
  const w = neu({ stufe, saat, modus }); let marke = -1; let passt = true; let z = saat * 7919 % 997;
  const los = () => { z = (z * 16807 + 11) % 2147483647; return z / 2147483647; };
  while (F.laeuft(w) && w.zeit < grenze) {
    if (koennen !== 'still') {
      const weit = koennen === 'gut' ? 15 : koennen === 'mittel' ? 10.5 : 9; const s = w.spieler;
      const vor = w.dinge.filter((d) => !d.beruehrt && d.z > w.weg - 0.9 && d.z < w.weg + weit);
      const reihe = vor.find((d) => d.art === 'falte' || d.art === 'erreger');
      if (reihe && reihe.id !== marke) { marke = reihe.id; passt = koennen === 'gut' || los() < (koennen === 'mittel' ? 0.8 : 0.62); }
      if (passt) {
        if (vor.some((d) => d.art === 'falte' && d.z - w.weg < w.tempo * 0.36)) F.springe(w);
        const wert = (b) => vor.reduce((n, d) => {
          if (d.art === 'erreger' && (Math.abs(d.x - b) < 0.7 || Math.abs((d.nach ?? d.x) - b) < 0.7)) return n - (w.schutz > 0.5 ? -1 : 40);
          if (d.art === 'gut' && Math.abs(d.x - b) < 0.5) return n + 1;
          if (d.art === 'symbol' && d.x === b) return n + (d.karte.kurzpreis ? 0 : 6);
          return n;
        }, b === s.spur ? 0.5 : -Math.abs(b - s.spur) * 0.2);
        const best = [-1, 0, 1].sort((a, b) => wert(b) - wert(a))[0]; if (best !== s.spur) F.lenke(w, Math.sign(best - s.spur));
      }
    }
    for (let i = 0; i < 6; i += 1) F.schritt(w, 1 / 60);
    F.holeEreignisse(w);
  }
  return w;
}

test('Jede Reihe lässt einen Weg frei, auch wenn Erreger die Bahn wechseln', () => {
  for (let saat = 1; saat < 40; saat += 1) {
    const w = neu({ saat, stufe: 'schwer' }); w.spieler.maxHp = w.spieler.hp = 1e9; const reihen = new Map();
    for (let i = 0; i < 88 * 30; i += 1) { F.schritt(w, 1 / 30); for (const d of w.dinge) if (d.art === 'erreger') { const r = reihen.get(d.z) || new Set(); r.add(d.spur); if (d.nach !== undefined) r.add(d.nach); reihen.set(d.z, r); } }
    assert.ok(reihen.size > 25); for (const r of reihen.values()) assert.ok(r.size <= 2);
    const orte = [...reihen.keys()].sort((a, b) => a - b); for (let i = 1; i < orte.length; i += 1) assert.ok(orte[i] - orte[i - 1] > 9, 'Reihen zu dicht');
  }
});

test('Falte: Sprung hilft, sonst tut es weh', () => {
  for (const sprung of [true, false]) {
    const w = leer(); laufe(w, 1); ding(w, 'falte', 0, w.tempo * 0.33); if (sprung) assert.ok(F.springe(w)); const hp = w.spieler.hp; laufe(w, 1);
    assert.equal(w.spieler.hp < hp, !sprung);
  }
});

test('Volle Ladung schützt, danach ist man wieder verletzlich', () => {
  const w = leer(); laufe(w, 1); for (let i = 0; i < 26; i += 1) ding(w, 'gut', 0, 3 + i * 0.6); laufe(w, 1.5);
  assert.ok(w.schutz > 0); const hp = w.spieler.hp; ding(w, 'erreger', 0, 4, { typ: 'noro' }); laufe(w, 1);
  assert.equal(w.spieler.hp, hp); assert.equal(w.statistik.besiegt.noro, 1);
  laufe(w, 5); ding(w, 'erreger', 0, 4, { typ: 'noro' }); laufe(w, 1); assert.ok(w.spieler.hp < hp);
});

test('Antibiotikum: Bakterien weg, Viren bleiben, gute Bakterien leiden mit', () => {
  const w = leer(); w.xp = 8; ding(w, 'erreger', 0, 30, { typ: 'salmonella' }); ding(w, 'erreger', 1, 30, { typ: 'campylo' }); const v = ding(w, 'erreger', -1, 30, { typ: 'noro' });
  const e = F.nutzeAntibiotikum(w); assert.equal(e.getroffen, 2); assert.equal(e.unnoetig, false); assert.ok(!v.weg); assert.equal(w.xp, 0);
  w.antibiotika = 1; assert.equal(F.nutzeAntibiotikum(w).unnoetig, true); assert.equal(F.nutzeAntibiotikum(w), null);
});

test('Symbole wirken, Bahnen haben Grenzen', () => {
  for (const k of rutschkarten) { const w = leer(); w.spieler.hp = 40; F.wirke(w, k); assert.ok(kraefte[k.kraft], k.id); assert.equal(w.verlauf[0].note, k.kurzpreis ? 'riskant' : 'gut'); }
  const w = leer(); assert.ok(F.lenke(w, 1)); assert.ok(!F.lenke(w, 1)); assert.equal(w.spieler.spur, 1);
});

test('Jede Stufe ist zu gewinnen und zu verlieren, Endlos geht nach dem Endgegner weiter', () => {
  const tafel = {};
  for (const stufe of Object.keys(F.STUFEN)) {
    const n = 12; const lauf = (k) => Array.from({ length: n }, (_, i) => spiele(stufe, k, i * 31 + 5)); const g = lauf('gut'); const m = lauf('mittel'); const a = lauf('neuling'); const s = lauf('still');
    const siege = (r) => r.filter((w) => w.phase === 'gewonnen').length; const d = (r, f) => Math.round(r.reduce((a, w) => a + f(w), 0) / n);
    tafel[stufe] = { gut: siege(g), mittel: siege(m), neuling: siege(a), still: siege(s), zeitGut: d(g, (w) => w.zeit), zeitMittel: d(m, (w) => w.zeit), zeitNeuling: d(a, (w) => w.zeit), zeitStill: d(s, (w) => w.zeit), hpGut: d(g, (w) => w.spieler.hp), xp: d(m, F.berechneXp), schutz: d(m, (w) => w.level - 1) };
  }
  console.table(tafel);
  for (const [k, q] of Object.entries(tafel)) { assert.ok(q.gut >= 9, `${k} kaum gewinnbar`); assert.equal(q.still, 0, `${k} ohne Zutun gewonnen`); }
  assert.ok(tafel.normal.neuling >= 5, 'Normal ist für Neulinge zu schwer'); assert.ok(tafel.entspannt.neuling >= 8, 'Entspannt ist für Neulinge zu schwer'); assert.ok(tafel.schwer.neuling <= tafel.normal.neuling);
  const e = spiele('entspannt', 'gut', 5, 'endlos', 300); assert.ok(e.bosse >= 1, 'Endlos ohne besiegten Endgegner'); assert.deepEqual(F.berechneSterne(e), [false, false, false]);
});

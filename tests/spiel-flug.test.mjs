// Raumschiff in der Blutbahn: Regeln und Testspieler.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as B from '../src/scripts/spiel/flug.js';

const lies = (n) => JSON.parse(readFileSync(new URL(`../src/data/${n}.json`, import.meta.url), 'utf8'));
const { erreger } = lies('spiel-erreger'); const { flug: flugkarten, kraefte } = lies('spiel-karten');
const region = lies('spiel-welten').welten.find((x) => x.spiel === 'flug');
const neu = (o = {}) => B.erstelleWelt({ erreger, flugkarten, region, saat: 7, ...o });
const leer = (o) => { const w = neu(o); w.naechste = 1e9; w.symbolZeit = 1e9; w.zellZeit = 1e9; w.pulsPause = 1e9; return w; };
const laufe = (w, sek, ein) => { for (let i = 0; i < sek * 60; i += 1) B.schritt(w, 1 / 60, ein); };

// Testspieler: schaut auf Gefahren in seiner Nähe und wählt die beste Stelle quer zum Strom.
function spiele(stufe, koennen, saat, modus = 'welt', grenze = 260, weite = 1) {
  const w = neu({ stufe, saat, modus, weite }); const rand = 42 + 50 * (weite - 1); let z = saat * 7919 % 9973; const los = () => { z = (z * 16807 + 11) % 2147483647; return z / 2147483647; }; let warte = 0; let ziel = 0; const gut = koennen === 'gut';
  while (B.laeuft(w) && w.zeit < grenze) {
    warte -= 0.05;
    if (koennen !== 'still' && warte <= 0) {
      warte = gut ? 0.1 : 0.24; const s = w.spieler; const vor = gut ? 0.7 : 0.55; let best = -1e9; const b = w.boss;
      if (gut || los() > 0.15) for (let x = -rand; x <= rand; x += 6) {
        let wert = -Math.abs(x - s.x) * 0.05; const weit = Math.abs(x - s.x) / 100;
        for (const g of w.gegner) { const t = (s.y - g.y) / (g.tempo * B.STUFEN[stufe].tempo); const dx = Math.abs(g.x + g.vx * Math.max(0, t) * 0.4 - x); if (t > -0.2 && t < vor && dx < 11) wert -= 30; else if (t >= vor && dx < 6) wert += (gut ? 5 : 3) + Math.max(0, 3 - t) * (gut ? 2 : 1); }
        for (const g of w.gifte) for (const t of [weit, weit + 0.3, weit + 0.6]) if (t < vor + 0.3 && Math.hypot(g.x + g.vx * t - x, g.y + g.vy * t - s.y) < 8) wert -= 20;
        for (const q of w.zellen) if (q.y > -110 && q.y < s.y && Math.abs(q.x - x) < 8) wert += 4;
        for (const q of w.symbole) if (q.y > -110 && q.y < s.y && Math.abs(q.x - x) < 8) wert += q.karte.kurzpreis ? 0 : 7;
        if (b) { if (['zielt', 'rammt'].includes(b.lage)) wert -= Math.abs(x - b.x) < 24 ? 60 : 0; else if (!b.schild && Math.abs(x - b.x) < 14) wert += 8; }
        if (wert > best) { best = wert; ziel = x + (gut ? 0 : (los() - 0.5) * 6); }
      }
    }
    const d = ziel - w.spieler.x; if (koennen !== 'still') B.schiebe(w, Math.max(-4.5, Math.min(4.5, ziel - w.soll.x)), 0); if (Math.abs(d) > 200) break;
    for (let i = 0; i < 3; i += 1) B.schritt(w, 1 / 60); B.holeEreignisse(w);
  }
  return w;
}

test('Schiff schießt von selbst, Zusammenstoß kostet Ausdauer und eine Waffenstufe', () => {
  let w = leer(); B.setzeErreger(w, 'pneumo', 0, -80, { x0: 0, geteilt: true, tempo: 5 }); laufe(w, 2); assert.equal(w.statistik.besiegt.pneumo, 1); assert.equal(w.spieler.hp, 100);
  w = leer(); w.level = 3; w.feuer = 1e9; B.setzeErreger(w, 'staph', 0, -40, { geteilt: true }); laufe(w, 1); assert.ok(w.spieler.hp < 100); assert.equal(w.level, 2);
});
test('Sauerstoff verbessert die Waffe bis zur höchsten Stufe', () => {
  const w = leer(); for (let i = 0; i < 90; i += 1) { w.zellen.push({ id: i, x: 0, y: -30, dreh: 0 }); laufe(w, 0.05); } assert.equal(w.level, B.WAFFE_MAX); assert.equal(w.gesammelt, 90);
});
test('Antibiotikum: MRSA bleibt, Impfung hilft gegen Pneumokokken', () => {
  const w = leer(); for (let i = 0; i < 3; i += 1) B.setzeErreger(w, 'staph', i * 9, -100); B.setzeErreger(w, 'mrsa', -20, -100);
  const e = B.nutzeAntibiotikum(w); assert.deepEqual([e.getroffen, e.unnoetig, e.resistente, w.gegner[0].typ, w.gegner.length], [3, false, 1, 'mrsa', 1]); w.antibiotika = 1; assert.equal(B.nutzeAntibiotikum(w).unnoetig, true); assert.equal(B.nutzeAntibiotikum(w), null);
  const dauer = (impfung) => { const v = leer({ impfung }); B.setzeErreger(v, 'pneumo', 0, -80, { x0: 0, tempo: 1, leben: 8, geteilt: true }); let t = 0; while (v.gegner.length && t < 5) { laufe(v, 0.05); t += 0.05; } return t; }; assert.ok(dauer('pneumo') < dauer(null));
});
test('Schild des Endgegners hält alles ab, danach ist er verletzlich', () => {
  const w = leer(); w.naechsterBoss = 0; laufe(w, 2); const b = w.boss; b.schild = true; b.lage = 'schild'; b.rest = 99; w.spieler.unverwundbar = 1e9; const { hp } = b; laufe(w, 4); assert.equal(b.hp, hp); b.rest = 0; laufe(w, 0.1); b.rest = 99; for (let i = 0; i < 40; i += 1) { w.soll.x = b.x; laufe(w, 0.1); } assert.ok(b.hp < hp);
});
test('Symbole wirken, Müdigkeit folgt auf die durchgemachte Nacht, Schild schluckt einen Treffer', () => {
  for (const k of flugkarten) { const w = leer(); w.spieler.hp = 40; B.wirke(w, k); assert.ok(kraefte[k.kraft], k.id); assert.equal(w.verlauf[0].note, k.kurzpreis ? 'riskant' : 'gut'); if (k.werte.muede) { laufe(w, k.werte.schnell + 0.2); assert.ok(w.muede > 0); } if (k.werte.still) assert.ok(w.still.rest > 0); }
  const w = leer(); w.spieler.schild = 1; w.feuer = 1e9; B.setzeErreger(w, 'staph', 0, -40, { geteilt: true }); laufe(w, 1); assert.equal(w.spieler.hp, 100); assert.equal(w.spieler.schild, 0);
});
test('Breites Gefäß: gleicher Abstand zur Wand, alles bleibt innen', () => {
  const w = neu({ weite: 1.5 }); B.schiebe(w, 500, 0); w.spieler.unverwundbar = 1e9; laufe(w, 2); assert.equal(Math.round(w.spieler.x), 70); for (let i = 0; i < 40; i += 1) { laufe(w, 1); w.spieler.hp = 100; for (const g of [...w.gegner, ...w.zellen, ...w.symbole]) assert.ok(Math.abs(g.x) <= 69); }
});
test('Schiff bleibt im Gefäß, Tasten und Schieben wirken', () => {
  const w = leer(); laufe(w, 2, { x: 1, y: 0 }); assert.equal(Math.round(w.spieler.x), B.RAND); B.schiebe(w, -500, 500); laufe(w, 2); assert.equal(Math.round(w.spieler.x), -B.RAND); assert.equal(Math.round(w.spieler.y), -7);
});
test('Jede Stufe ist zu gewinnen und zu verlieren, Endlos geht weiter', () => {
  const tafel = {}; const n = 12;
  for (const stufe of Object.keys(B.STUFEN)) {
    const lauf = (k) => Array.from({ length: n }, (_, i) => spiele(stufe, k, i * 31 + 5)); const [g, m, s] = ['gut', 'mittel', 'still'].map(lauf); const siege = (r) => r.filter((w) => w.phase === 'gewonnen').length; const d = (r, f) => Math.round(r.reduce((a, w) => a + f(w), 0) / n);
    tafel[stufe] = { gut: siege(g), mittel: siege(m), still: siege(s), zeitGut: d(g, (w) => w.zeit), zeitMittel: d(m, (w) => w.zeit), zeitStill: d(s, (w) => w.zeit), hpGut: d(g, (w) => w.spieler.hp), hpMittel: d(m, (w) => w.spieler.hp), waffe: d(m, (w) => w.hoechste), xp: d(m, B.berechneXp) };
  }
  console.table(tafel);
  for (const [k, q] of Object.entries(tafel)) { assert.ok(q.gut >= 9, `${k} kaum gewinnbar`); assert.equal(q.still, 0); assert.ok(q.mittel <= q.gut); }
  // Am breiten Bildschirm ist das Gefäß breiter. Es muss dort ähnlich schwer bleiben.
  const breit = {}; for (const stufe of Object.keys(B.STUFEN)) { const lauf = (k) => Array.from({ length: n }, (_, i) => spiele(stufe, k, i * 31 + 5, 'welt', 260, 1.5)).filter((w) => w.phase === 'gewonnen').length; breit[stufe] = { gut: lauf('gut'), mittel: lauf('mittel'), still: lauf('still') }; }
  console.table(breit); for (const [k, q] of Object.entries(breit)) { assert.ok(q.gut >= 9, `${k} breit kaum gewinnbar`); assert.equal(q.still, 0); }
  const e = Array.from({ length: 4 }, (_, i) => spiele('entspannt', 'gut', 5 + i, 'endlos', 240)); assert.ok(e.some((w) => w.bosse >= 1)); assert.deepEqual(B.berechneSterne(e[0]), [false, false, false]);
});

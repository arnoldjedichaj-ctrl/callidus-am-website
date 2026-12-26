// Aufruf: npm run test:spiel
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../src/scripts/spiel/regeln.js';
import * as S from '../src/scripts/spiel/speicher.js';

const lies = (n) => JSON.parse(readFileSync(new URL(`../src/data/${n}.json`, import.meta.url), 'utf8'));
const { erreger } = lies('spiel-erreger');
const { karten, kraefte } = lies('spiel-karten');
const neu = (o = {}) => R.erstelleWelt({ erreger, karten, saat: 7, ...o });
const leereRegion = (w) => { w.gegner = []; w.spawnRest = 1e9; R.holeEreignisse(w); return w; };

test('Antibiotikum tötet Bakterien, lässt Viren unberührt', () => {
  const w = leereRegion(neu());
  w.antibiotika = 1; w.resistenz = 0;
  for (let i = 0; i < 4; i += 1) R.erzeugeGegner(w, 'pneumo', 100 + i * 40, 0, { resistent: false });
  const viren = [R.erzeugeGegner(w, 'rhino', -100, 0), R.erzeugeGegner(w, 'influenza', -150, 0)];
  const vorher = viren.map((v) => v.hp);
  const e = R.nutzeAntibiotikum(w);
  assert.equal(e.unnoetig, false);
  assert.ok(e.getroffen >= 3);
  assert.deepEqual(viren.map((v) => v.hp), vorher);
});

test('Resistente Bakterien überleben, unnötiger Einsatz erhöht Resistenz stärker', () => {
  const w = leereRegion(neu());
  w.antibiotika = 2;
  const g = R.erzeugeGegner(w, 'hib', 100, 0, { resistent: true });
  const hp = g.hp; const vorher = w.resistenz;
  const e = R.nutzeAntibiotikum(w);
  assert.equal(e.unnoetig, true);
  assert.equal(g.hp, hp);
  assert.ok(w.resistenz - vorher > 0.2);
});

test('Impfung wirkt nur gegen den passenden Erreger', () => {
  const w = leereRegion(neu({ impfung: 'influenza' }));
  const a = R.erzeugeGegner(w, 'influenza', 200, 0); const b = R.erzeugeGegner(w, 'pneumo', 200, 90);
  const ha = a.hp; const hb = b.hp;
  R.treffeGegner(w, a, 5, 'abwehr'); R.treffeGegner(w, b, 5, 'abwehr');
  assert.equal(ha - a.hp, 8); assert.equal(hb - b.hp, 5);
});

test('Viren befallen Zellen und vermehren sich dort, Bakterien teilen sich selbst', () => {
  const w = leereRegion(neu());
  w.spieler.reichweite = 0;
  const z = w.zellen[0];
  R.erzeugeGegner(w, 'rhino', z.x, z.y);
  R.schritt(w, 0.02, { x: 0, y: 0 });
  assert.equal(z.zustand, 'befallen');
  for (let i = 0; i < 320; i += 1) R.schritt(w, 0.02, { x: 0, y: 0 });
  assert.equal(z.zustand, 'zerstoert');
  assert.ok(w.gegner.length + w.zellen.filter((c) => c.zustand === 'befallen').length >= 3);

  const b = leereRegion(neu());
  b.spieler.reichweite = 0;
  R.erzeugeGegner(b, 'hib', 700, 0);
  for (let i = 0; i < 700; i += 1) { b.spieler.hp = 100; R.schritt(b, 0.02, { x: 0, y: 0 }); }
  assert.ok(b.gegner.length >= 2);
  assert.ok(b.zellen.every((c) => c.zustand === 'gesund'));
});

test('Jedes Symbol wirkt beim Einsammeln, riskante ziehen ihren Preis nach', () => {
  for (const k of karten) {
    const w = leereRegion(neu()); w.symbolRest = 99;
    const q = R.legeSymbol(w, k); assert.ok(q, k.id); assert.ok(kraefte[k.kraft] && k.bild && k.kurz, k.id);
    q.x = w.spieler.x; q.y = w.spieler.y; R.schritt(w, 0.02, { x: 0, y: 0 });
    assert.equal(w.verlauf[0].id, k.id); assert.equal(w.verlauf[0].note, k.kurzpreis ? 'riskant' : 'gut'); assert.equal(w.symbole.length, 0);
  }
  const w = leereRegion(neu()); R.wirke(w, karten.find((k) => k.id === 'nacht'));
  assert.ok(w.effekte[0].tempo > 1);
  for (let i = 0; i < 1550; i += 1) R.schritt(w, 0.02, { x: 0, y: 0 });
  assert.equal(w.effekte[0].art, 'muede');
  assert.equal(w.effekte[0].erholung, 0);
});

test('Streak: Schontag, Tageswechsel und Riss', () => {
  const h = '2026-12-25';
  const t = (...n) => n.map((x) => S.verschiebe(h, -x));
  assert.equal(S.berechneStreak([], h), 0);
  assert.equal(S.berechneStreak(t(0), h), 1);
  assert.equal(S.berechneStreak(t(1, 2), h), 2, 'heute noch offen');
  assert.equal(S.berechneStreak(t(0, 1, 3, 4), h), 4, 'ein Schontag');
  assert.equal(S.berechneStreak(t(0, 2, 4, 5), h), 2, 'zweiter Schontag zu früh');
  assert.equal(S.berechneStreak(t(0, 1, 4), h), 2, 'zwei Tage Pause');
  assert.equal(S.berechneStreak(t(0, 2, 3, 4, 5, 6, 7, 8, 10, 11), h), 10, 'neuer Schontag nach einer Woche');
});

test('Speicher: gesperrt, kaputt und „Heute für mich“ nur am selben Tag', () => {
  const gesperrt = { getItem() { throw new Error(); }, setItem() { throw new Error(); } };
  assert.equal(S.lade(gesperrt).xp, 0);
  assert.equal(S.sichere(gesperrt, {}), false);
  assert.equal(S.lade({ getItem: () => '{"xp":"viel","tage":null,"heute":null}' }).xp, 0);
  const stand = S.lade(null); stand.heute = { tag: '2026-12-25', wahl: ['bewegt'] };
  assert.deepEqual(S.heuteWahl(stand, '2026-12-25'), ['bewegt']);
  assert.deepEqual(S.heuteWahl(stand, '2026-12-26'), []);
});

test('Spiel-XP: sofort verlieren lohnt sich nicht', () => {
  const w = neu();
  w.phase = 'verloren';
  assert.equal(R.berechneXp(w), 0);
  w.zeit = R.BOSS_ZEIT; const lang = R.berechneXp(w);
  w.phase = 'gewonnen';
  assert.ok(lang > 0 && R.berechneXp(w) > lang);
});

const { welten } = lies('spiel-welten');
const ruhe = { x: 0, y: 0 };

test('Welten: jeder Verweis auf Erreger stimmt, jeder Endgegner erscheint', () => {
  for (const region of welten) {
    for (const t of [region.boss, region.phagenZiel, ...region.phasen.flatMap((p) => p.arten)]) assert.ok(erreger[t], `${region.id}: ${t}`);
    if (region.spiel) continue; // eigene Regeln, siehe spiel-rutsche und spiel-wall
    const w = neu({ region }); w.spieler.maxHp = w.spieler.hp = 1e9; w.zeit = region.bossZeit;
    for (let i = 0; i < 900; i += 1) R.schritt(w, 0.02, ruhe);
    assert.equal(w.boss?.typ, region.boss);
    assert.ok(karten.filter((k) => k.welten?.includes(region.id)).every((k) => w.karten.includes(k)));
  }
  for (const e of Object.values(erreger)) assert.ok(e.quelle.url.startsWith('https://') && e.buch.arzt && e.calli);
});

test('Symbole erscheinen von selbst, erreichbar, höchstens vier, und verschwinden wieder', () => {
  const w = leereRegion(neu()); let gesehen = 0; const bekannt = new Set();
  w.spieler.maxHp = w.spieler.hp = 1e9; w.spieler.x = 860;
  for (let i = 0; i < 3000; i += 1) {
    R.schritt(w, 0.02, ruhe); assert.ok(w.symbole.length <= 4);
    for (const q of w.symbole) if (!bekannt.has(q)) { bekannt.add(q); gesehen += 1; assert.ok(Math.hypot(q.x, q.y) < R.WELT_RADIUS - 40); assert.ok(Math.hypot(q.x - w.spieler.x, q.y - w.spieler.y) > 100); }
  }
  assert.ok(gesehen >= 7); assert.ok([...bekannt].some((q) => q.rest <= 0));
});

test('Antibiotikum: ab Start eins dabei, leer gibt es eine Rückmeldung, Pilze und MRSA bleiben', () => {
  const w = leereRegion(neu({ region: welten[2] })); assert.equal(w.antibiotika, 1);
  const da = ['pilz', 'mrsa'].map((t, i) => R.erzeugeGegner(w, t, 100 + i * 60, 0)); const hp = da.map((g) => g.hp);
  assert.equal(R.nutzeAntibiotikum(w).unnoetig, true); assert.deepEqual(da.map((g) => g.hp), hp);
  R.holeEreignisse(w); assert.equal(R.nutzeAntibiotikum(w), null); assert.equal(R.holeEreignisse(w)[0].art, 'leer');
});

test('Endlos: nach dem Endgegner geht es weiter', () => {
  const w = leereRegion(neu({ modus: 'endlos' })); w.zeit = R.BOSS_ZEIT; R.schritt(w, 0.02, ruhe);
  R.treffeGegner(w, w.boss, 1e9, 'abwehr');
  assert.equal(w.phase, 'wellen'); assert.equal(w.bosse, 1); assert.ok(w.naechsterBoss > w.zeit); assert.deepEqual(R.berechneSterne(w), [false, false, false]);
});

import test from 'node:test'; import assert from 'node:assert/strict';
import * as T from '../src/scripts/spiel/teller.js';
const wuerfel = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
// Spieler: zielt auf die Turmspitze, mit Zeitfehler. klug = wählt nur Fehlendes, bunt = am liebsten die leerste Gruppe.
function spiele(stufe, fehler, art, saat) {
  const z = wuerfel(saat); const w = T.erstelleTurm({ stufe, zufall: z }); let ziel = null; let versatz = 0; let schief = 0; let n = 0;
  while (w.phase === 'laeuft' && w.zeit < 900) {
    const v = T.soll(w).v * w.s.v; if (!w.fall && !w.pause) {
      if (!ziel || !w.band.includes(ziel) || ziel.x < -1.7) { const q = w.band.filter((b) => b.x > 0.5 && b.x < 4.6 && (art === 'blind' || T.offen(w, b.kat))); if (art === 'bunt') q.sort((a, b) => w.voll[a.kat] / T.soll(w)[a.kat] - w.voll[b.kat] / T.soll(w)[b.kat]); ziel = q[0] || null; versatz = (z() + z() + z() - 1.5) * 1.15 * fehler * 2 * v; }
      if (ziel && ziel.x <= T.spitze(w) + versatz && ziel === T.naechstes(w)) { T.lasse(w); ziel = null; }
    }
    T.schritt(w, 1 / 60); schief += w.amp; n += 1;
  } return { w, schief: schief / n };
}
const reihe = (stufe, fehler, art) => { const l = Array.from({ length: 24 }, (_, i) => spiele(stufe, fehler, art, 31 + i * 977)); const m = (f) => l.reduce((a, x) => a + f(x), 0) / l.length; return { sieg: m((x) => x.w.phase === 'gewonnen'), genau: m((x) => x.w.perfekt / Math.max(1, x.w.gestapelt)), dauer: m((x) => x.w.zeit), wackelt: m((x) => x.schief) }; };
test('Wer bunt und genau stapelt, gewinnt. Wer blind tippt, meist nicht', () => {
  const t = {}; for (const stufe of Object.keys(T.STUFEN)) for (const [n, f, a] of [['gut', 0.05, 'bunt'], ['mittel', 0.12, 'bunt'], ['mittel einseitig', 0.12, 'klug'], ['schwach', 0.22, 'klug'], ['blind', 0.25, 'blind']]) t[`${stufe} ${n}`] = reihe(stufe, f, a); console.table(t);
  assert.ok(t['normal gut'].sieg >= 0.9); assert.ok(t['entspannt schwach'].sieg >= 0.5); assert.ok(t['normal blind'].sieg <= 0.35); assert.ok(t['schwer mittel'].sieg <= t['entspannt mittel'].sieg); assert.ok(t['normal mittel einseitig'].wackelt >= t['normal mittel'].wackelt); assert.ok(t['normal gut'].dauer > 60 && t['normal gut'].dauer < 260);
});
test('Der fertige Teller besteht immer zur Hälfte aus Gemüse und Obst und je zu einem Viertel aus Vollkorn und Eiweiß', () => { for (const t of T.TELLER) { assert.equal(t.g * 2, T.summe(t)); assert.equal(t.k * 4, T.summe(t)); assert.equal(t.e * 4, T.summe(t)); } });
test('Einseitiges Stapeln wackelt mehr, Süßes zählt nicht und kostet kein Herz', () => {
  const w = T.erstelleTurm({ zufall: wuerfel(5) }); w.teller = 1; w.voll = { g: 2, k: 1, e: 1 }; assert.equal(T.schieflage(w), 0); w.voll = { g: 4, k: 0, e: 0 }; assert.equal(T.schieflage(w), 1);
  w.fall = { nr: 99, kat: 's', art: 'donut', x: 0, y: 0.01, vy: 1 }; const herz = w.herzen; T.schritt(w, 1 / 60); assert.equal(w.herzen, herz); assert.equal(w.gestapelt, 0); assert.ok(w.unruhe > 0.3); assert.ok(T.holeEreignisse(w).some((e) => e.art === 'suess'));
});
test('Was fehlt, kommt immer bald vorbei', () => { const w = T.erstelleTurm({ zufall: wuerfel(9) }); w.teller = 3; w.voll = { g: 4, k: 2, e: 1 }; let seit = 0; let letzte = 0; for (let i = 0; i < 6000; i += 1) { T.schritt(w, 1 / 60); const b = w.band.at(-1); if (b.nr !== letzte) { letzte = b.nr; seit = b.kat === 'e' ? 0 : seit + 1; assert.ok(seit <= 4); } } });

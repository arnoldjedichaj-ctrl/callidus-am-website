import test from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../src/scripts/spiel/ballon.js';
// Spieler reagiert mit Verzug und ungenauem Timing auf die Lichterspur.
function fliege(stufe, verzug, streuung, saat = 7) { const w = L.erstelleFlug({ stufe }); let s = saat; const z = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; let v = verzug; let alt = false; while (w.phase === 'laeuft') { const soll = L.spur(w, w.zeit - v).ein; if (soll !== alt) { alt = soll; v = verzug + (z() * 2 - 1) * streuung; } L.schritt(w, 1 / 60, soll); } return w; }
const mittel = (stufe, a, b) => { let q = 0; for (let i = 1; i <= 12; i += 1) q += L.quote(fliege(stufe, a, b, i * 91)); return q / 12; };
test('Ruhiges Mitatmen holt drei Sterne, ungenaues zwei, Nichtstun nur das Ankommen', () => {
  const t = {}; for (const stufe of Object.keys(L.STUFEN)) { t[stufe] = { gut: mittel(stufe, 0.12, 0.1), mittel: mittel(stufe, 0.45, 0.35), schwach: mittel(stufe, 0.9, 0.7) }; const w = L.erstelleFlug({ stufe }); while (w.phase === 'laeuft') L.schritt(w, 1 / 60, false); t[stufe].still = L.quote(w); t[stufe].dauer = w.dauer; assert.deepEqual(L.berechneSterne(w), [true, false, false]); }
  console.table(t); for (const q of Object.values(t)) { assert.ok(q.gut >= 0.9); assert.ok(q.mittel >= 0.55 && q.mittel < q.gut); assert.ok(q.still < 0.4); assert.ok(q.dauer > 80 && q.dauer < 140); }
});
test('Der Atem wird länger, das Ausatmen dauert immer länger als das Einatmen, es gibt kein Anhalten', () => { for (const stufe of Object.keys(L.STUFEN)) { const { zuege } = L.erstelleFlug({ stufe }); zuege.forEach((z, i) => { assert.ok(z.aus > z.ein); if (i) { assert.ok(z.ein >= zuege[i - 1].ein); assert.ok(Math.abs(z.ab - zuege[i - 1].ende) < 1e-9); } assert.equal(z.oben, z.ab + z.ein); }); } });
test('Dauerhaftes Halten bleibt im Bild, der Flug endet immer', () => { const w = L.erstelleFlug(); while (w.phase === 'laeuft') { L.schritt(w, 1 / 60, true); assert.ok(w.hoehe >= 0 && w.hoehe <= 1); assert.ok(w.ruhe >= 0 && w.ruhe <= 1); } assert.equal(L.holeEreignisse(w).filter((e) => e.art === 'ende').length, 1); assert.equal(L.holeEreignisse(w).length, 0); });

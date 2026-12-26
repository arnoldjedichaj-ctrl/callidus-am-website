import test from 'node:test'; import assert from 'node:assert/strict';
import * as P from '../src/scripts/spiel/puls.js'; import * as K from '../src/scripts/spiel/kraftwerk.js'; import * as S from '../src/scripts/spiel/schlaf.js'; import * as Z from '../src/scripts/spiel/zucker.js'; import * as L from '../src/scripts/spiel/labor.js';
const wuerfel = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const N = 24;
function spiele(M, stufe, saat, zug) { const z = wuerfel(saat * 977 + 31); const w = M.erstelle({ stufe, zufall: wuerfel(saat * 331 + 7) }); const g = {}; while (w.phase === 'laeuft' && w.zeit < 400) { zug(w, z, g); M.schritt(w, 1 / 60); M.holeEreignisse(w); } return w; }
function tafel(M, spieler) { const aus = {}; for (const stufe of ['entspannt', 'normal', 'schwer']) for (const [n, f] of Object.entries(spieler)) { const l = Array.from({ length: N }, (_, i) => spiele(M, stufe, i + 1, f)); const m = (q) => Math.round(l.reduce((a, w) => a + q(w), 0) / N * 100) / 100; aus[`${stufe} ${n}`] = { sieg: m((w) => w.phase === 'gewonnen'), dauer: m((w) => w.zeit), herzen: m((w) => w.herzen), sterne: m((w) => M.berechneSterne(w).filter(Boolean).length) }; } console.table(aus); return aus; }
const gauss = (z) => (z() + z() + z() - 1.5) * 1.15;
const pruefe = (t, min = 45, max = 150) => { assert.ok(t['normal gut'].sieg >= 0.85, 'gut gewinnt'); assert.ok(t['normal blind'].sieg <= 0.15, 'blind verliert'); assert.ok(t['entspannt mittel'].sieg >= 0.7, 'entspannt schaffbar'); assert.ok(t['schwer mittel'].sieg <= t['entspannt mittel'].sieg); assert.ok(t['normal gut'].dauer > min && t['normal gut'].dauer < max, 'Dauer'); };

test('Herzschlag-Lauf: im Takt gewinnt, Dauertippen verliert', () => {
  const nach = (f) => (w, z, g) => { const n = w.noten.find((x) => !x.zustand); if (!n) return; if (g.n !== n) { g.n = n; g.t = n.t + gauss(z) * f; } if (w.zeit >= g.t && g.t) { P.tippe(w); g.t = 0; } };
  pruefe(tafel(P, { gut: nach(0.06), mittel: nach(0.13), schwach: nach(0.24), blind: (w, z, g) => { g.t = (g.t || 0) + 1; if (g.t % 8 === 0) P.tippe(w); } }));
});
test('Herzschlag-Lauf: Hindernisse liegen auf dem Takt und nie zu dicht', () => { for (let i = 1; i < 9; i += 1) { const w = P.erstelle({ stufe: 'schwer', zufall: wuerfel(i * 71) }); w.noten.slice(1).forEach((n, k) => assert.ok(n.t - w.noten[k].t > P.SPRUNG - 0.03, `${n.t - w.noten[k].t}`)); for (const n of w.noten) assert.ok(Math.abs(P.wegBei(w, n.t) - n.hinweg) < 1e-6); } });
test('Kraftwerk: mit Pausen gewinnt, ohne Pausen verliert', () => {
  const nach = (f, grenze) => (w, z, g) => { if (w.hub || w.sperre || w.pause) { g.f = gauss(z) * f; return; } if (w.muede > grenze) g.ruht = true; if (g.ruht) { if (w.muede < 0.25 && !w.reize) g.ruht = false; return; } if (Math.abs(w.zeiger - w.mitte + (g.f || 0)) < 0.05) { K.tippe(w); } };
  pruefe(tafel(K, { gut: nach(0.12, 0.6), mittel: nach(0.32, 0.6), 'ohne Pause': nach(0.12, 9), blind: (w, z, g) => { g.t = (g.t || 0) + 1; if (g.t % 25 === 0) K.tippe(w); } }), 35);
});
test('Schlafgarten: schnelle Augen gewinnen, Zuschauen verliert', () => {
  const nach = (r, fehl) => (w, z, g) => { g.t = (g.t ?? r) - 1 / 60; if (g.t > 0) return; const l = S.ziele(w); if (!l.length) return; const d = l.map((q) => ({ q, n: q.id === 'boss' ? 0.8 : w.dinge.find((x) => x.nr === q.id).weg })).sort((a, b) => a.n - b.n)[0].q; g.t = r * (0.7 + z() * 0.6); S.tippe(w, z() < fehl ? { x: d.x + 2, y: d.y - 1.6 } : d); };
  pruefe(tafel(S, { gut: nach(0.5, 0.05), mittel: nach(0.95, 0.15), schwach: nach(1.5, 0.25), blind: () => {} }));
});
test('Zucker-Detektiv: Wissen gewinnt, Raten verliert', () => {
  const nach = (r, q) => (w, z, g) => { if (w.zustand !== 'wahl') { g.t = r * (0.7 + z() * 0.6); return; } g.t -= 1 / 60; if (g.t > 0) return; Z.tippe(w, z() < q ? Z.loesung(w).id : w.waren[Math.floor(z() * w.waren.length)].id); };
  const t = tafel(Z, { gut: nach(1.6, 0.95), mittel: nach(2.3, 0.82), blind: nach(1, 0) }); pruefe(t);
});
test('Zucker-Detektiv: Es gibt immer genau eine richtige Antwort', () => { for (let i = 1; i < 40; i += 1) spiele(Z, 'normal', i, (w) => { const l = w.waren.map((p) => p.w).sort((a, b) => b - a); assert.ok(l[0] > l[1]); assert.equal(new Set(w.waren.map((p) => p.platz)).size, w.waren.length); if (w.zustand === 'wahl') Z.tippe(w, Z.loesung(w).id); }); });
test('KI-Labor: Hinsehen gewinnt, dem Roboter blind glauben verliert öfter', () => {
  const nach = (r, q, glaubt) => (w, z, g) => { if (w.zustand !== 'wahl') { g.t = r * (0.6 + z() * 0.8); return; } g.t -= 1 / 60; if (glaubt && w.tipp !== null && !w.zellen[w.tipp].aus) { L.tippe(w, w.tipp); return; } if (g.t > 0) return; g.t = r; const l = w.zellen.filter((x) => !x.aus); L.tippe(w, z() < q ? L.finde(w).nr : l[Math.floor(z() * l.length)].nr); };
  const t = tafel(L, { gut: nach(2.2, 0.97), mittel: nach(3.6, 0.9), glaubt: nach(3.6, 0.95, true), blind: nach(1, 0) }); pruefe(t, 40); assert.ok(t['normal glaubt'].sieg < t['normal gut'].sieg);
});
test('KI-Labor: Immer genau eine Zelle ist anders, auch wenn der Endgegner mischt', () => { for (let i = 1; i < 25; i += 1) spiele(L, 'normal', i, (w) => { assert.equal(w.zellen.filter((z) => z.anders).length, 1); assert.equal(new Set(w.zellen.map((z) => z.platz)).size, w.zellen.length); if (w.tipp !== null) assert.equal(w.zellen[w.tipp].anders, !w.irrt); if (w.zustand === 'wahl' && w.lauf > 0.7) L.tippe(w, L.finde(w).nr); }); });

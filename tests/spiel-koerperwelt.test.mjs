import test from 'node:test'; import assert from 'node:assert/strict';
import * as K from '../src/scripts/spiel/koerperwelt.js';
const ids = ['atemwege', 'darm', 'haut', 'blut'];
const neu = (opt = {}) => K.erstelleKoerperwelt({ tore: ids.map((id, i) => ({ id, offen: opt.alle || i === 0 })), ziel: 'atemwege', ...opt });
const arten = (h) => K.holeEreignisse(h).map((e) => e.art);
// Steuert wie ein Mensch: Richtung aus Sicht der Kamera.
function geheZu(h, ziel, sekunden, springen = () => false) {
  const alle = []; for (let i = 0; i < sekunden * 60; i += 1) { const s = h.spieler; const dx = ziel.x - s.x; const dz = ziel.z - s.z; const l = Math.hypot(dx, dz); if (l < 0.25 && s.steht) break; const q = Math.min(1, l / 1.2); const c = Math.cos(h.blick); const n = Math.sin(h.blick); if (springen(h, l)) K.springe(h); K.schritt(h, 1 / 60, { x: (dx * c - dz * n) / l * q, y: (dx * n + dz * c) / l * q }); alle.push(...K.holeEreignisse(h)); if (alle.some((e) => e.art === 'tor')) break; } return alle;
}
test('Jedes offene Tor ist zu Fuß in wenigen Sekunden erreichbar und startet sein Spiel', () => { K.TORE.forEach((t, i) => { const h = neu({ alle: true }); const e = geheZu(h, t, 8); assert.equal(e.find((x) => x.art === 'tor')?.id, ids[i]); assert.ok(h.zeit < 6, `${ids[i]} ${h.zeit}`); }); });
test('Ein verschlossenes Tor federt zurück und startet nichts', () => { const h = neu(); const e = geheZu(h, K.TORE[1], 6); assert.ok(e.some((x) => x.art === 'zu')); assert.ok(!e.some((x) => x.art === 'tor')); });
test('Kein Tor löst direkt nach der Rückkehr aus', () => { for (const von of ids) { const h = neu({ alle: true, von }); for (let i = 0; i < 180; i += 1) K.schritt(h, 1 / 60, { x: 0, y: 0 }); assert.ok(!arten(h).includes('tor')); assert.ok(Math.hypot(h.spieler.x - 0, h.spieler.z - 6) < 20); } });
test('Der Kletterpfad führt mit Sprüngen bis zur Krone, ohne Springen nicht', () => {
  const h = neu(); const auf = [...K.PLATTEN, K.GIPFEL]; geheZu(h, { x: K.PLATTEN[0].x, z: K.PLATTEN[0].z + 3 }, 8);
  const e = auf.flatMap((p) => geheZu(h, p, 5, (w) => w.spieler.steht && w.spieler.y < p.y - 0.1)); assert.ok(e.some((x) => x.art === 'krone')); assert.equal(h.spieler.y, K.GIPFEL.y);
  const zu = neu(); auf.forEach((p) => geheZu(zu, p, 3)); assert.equal(zu.spieler.y, 0);
});
test('Alle Funken sind erreichbar: am Boden, auf Trampolinen und Platten', () => {
  const h = neu({ alle: false }); h.tore.forEach((t) => { t.offen = false; });
  for (const f of h.funken) { if (f.weg) continue; const p = K.PLATTEN.find((q) => q.x === f.x && q.z === f.z); if (p) { h.spieler.x = p.x; h.spieler.z = p.z; h.spieler.y = p.y; h.spieler.vy = 0; K.schritt(h, 1 / 60, { x: 0, y: 0 }); } else { h.spieler.y = 0; geheZu(h, f, 12); for (let i = 0; i < 90 && !f.weg; i += 1) K.schritt(h, 1 / 60, { x: 0, y: 0 }); } assert.ok(f.weg, `Funke ${f.i}`); }
});
test('Zufälliges Laufen bleibt auf der Insel, Calli bleibt an seiner Station', () => { const h = neu(); h.tore.forEach((t) => { t.offen = false; }); let s = 3; const z = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; let zug = { x: 0, y: -1 }; for (let i = 0; i < 60 * 120; i += 1) { if (i % 50 === 0) zug = { x: z() * 2 - 1, y: z() * 2 - 1 }; if (z() < 0.02) K.springe(h); K.schritt(h, 1 / 60, zug); K.holeEreignisse(h); assert.ok(K.halteAufInsel(h.spieler.x, h.spieler.z).d < 1e-6); assert.ok(h.spieler.y >= 0 && Number.isFinite(h.calli.x)); assert.equal(h.calli.x, K.CALLI.x); assert.equal(h.calli.z, K.CALLI.z); if (h.spieler.y < 1.2) assert.ok(Math.hypot(h.calli.x - h.spieler.x, h.calli.z - h.spieler.z) > K.CALLI.r); } });
test('Das Endlos-Tor gibt es erst nach dem Sieg, und es startet die Endlos-Runde', () => {
  K.ENDLOS.forEach((p, i) => { for (const endlos of [false, true]) { const h = K.erstelleKoerperwelt({ tore: ids.map((id) => ({ id, offen: true, endlos })), ziel: 'atemwege', von: ids[i] }); const e = geheZu(h, p, 6).find((x) => x.art === 'tor'); assert.equal(e?.modus, endlos ? 'endlos' : undefined); if (endlos) assert.equal(e.id, ids[i]); } });
});
test('Über die Brücke kommt man zur Insel Geist & Seele und durch ihr Tor in den Atem-Ballon', () => {
  const h = K.erstelleKoerperwelt({ tore: ids.map((id) => ({ id, offen: true })), ziel: 'atemwege' }); const s = h.spieler; let e = []; let hoch = 0; let luft = 0;
  for (const p of [{ x: K.RICHTUNG.x * 36, z: K.RICHTUNG.z * 36 }, { x: K.RICHTUNG.x * 62, z: K.RICHTUNG.z * 62 }, K.INSELTOR]) for (let i = 0; i < 900 && Math.hypot(p.x - s.x, p.z - s.z) > 1.5; i += 1) { const w = Math.atan2(p.x - s.x, p.z - s.z); h.blick = w + Math.PI; K.schritt(h, 1 / 60, { x: 0, y: -1 }); hoch = Math.max(hoch, s.y); if (!s.steht) luft += 1; const c = K.halteAufInsel(h.calli.x, h.calli.z); assert.ok(c.d < 1e-6); e.push(...K.holeEreignisse(h)); }
  assert.ok(hoch > 1.7, `Brücke ${hoch}`); assert.ok(luft < 5, `in der Luft ${luft}`); assert.equal(e.find((x) => x.art === 'tor')?.id, 'ballon'); assert.equal(h.zielort.id, 'ballon');
});
test('Neben der Brücke fällt niemand herunter, und nach der Fahrt steht man auf der Insel', () => {
  const h = K.erstelleKoerperwelt({ tore: ids.map((id) => ({ id, offen: true })), ziel: 'atemwege', von: 'ballon' }); assert.ok(Math.hypot(h.spieler.x - K.INSEL.x, h.spieler.z - K.INSEL.z) < K.INSEL.r - 1);
  for (let i = 0; i < 6000; i += 1) { K.schritt(h, 1 / 60, { x: Math.sin(i / 170), y: Math.cos(i / 90) }); assert.ok(K.halteAufInsel(h.spieler.x, h.spieler.z).d < 1e-6); assert.ok(h.spieler.y >= 0); }
});
test('Auch die Insel Ernährung ist zu Fuß erreichbar und führt in den Teller-Turm', () => {
  const ins = K.INSELN[1]; const h = K.erstelleKoerperwelt({ tore: ids.map((id) => ({ id, offen: true })), ziel: 'atemwege' }); const s = h.spieler; const e = []; let hoch = 0;
  for (const p of [{ x: ins.dir.x * 36, z: ins.dir.z * 36 }, { x: ins.dir.x * 62, z: ins.dir.z * 62 }, ins.tor]) for (let i = 0; i < 900 && Math.hypot(p.x - s.x, p.z - s.z) > 1.5; i += 1) { h.blick = Math.atan2(p.x - s.x, p.z - s.z) + Math.PI; K.schritt(h, 1 / 60, { x: 0, y: -1 }); hoch = Math.max(hoch, s.y); e.push(...K.holeEreignisse(h)); }
  assert.ok(hoch > 1.7); assert.equal(e.find((x) => x.art === 'tor')?.id, 'teller'); assert.equal(h.zielort.id, 'teller'); const z = K.erstelleKoerperwelt({ tore: ids.map((id) => ({ id, offen: true })), ziel: 'atemwege', von: 'teller' }); assert.ok(Math.hypot(z.spieler.x - ins.x, z.spieler.z - ins.z) < ins.r - 1);
});
test('Jedes Inseltor ist vom Startplatz aus zu Fuß erreichbar', () => {
  for (const ins of K.INSELN) for (const t of ins.tore) { const h = K.erstelleKoerperwelt({ tore: ids.map((id) => ({ id, offen: true })), ziel: 'atemwege' }); const s = h.spieler; const e = []; for (const p of [{ x: ins.dir.x * 36, z: ins.dir.z * 36 }, { x: ins.dir.x * 62, z: ins.dir.z * 62 }, t]) for (let i = 0; i < 1200 && Math.hypot(p.x - s.x, p.z - s.z) > 1.5; i += 1) { h.blick = Math.atan2(p.x - s.x, p.z - s.z) + Math.PI; K.schritt(h, 1 / 60, { x: 0, y: -1 }); e.push(...K.holeEreignisse(h)); } assert.equal(e.find((x) => x.art === 'tor')?.id, t.id); assert.equal(h.zielort.id, t.id); const z = K.erstelleKoerperwelt({ tore: ids.map((id) => ({ id, offen: true })), ziel: 'atemwege', von: t.id }).spieler; assert.ok(Math.hypot(z.x - ins.x, z.z - ins.z) < ins.r - 1); }
});
test('Geradeaus vom Start führt durchs Renntor ins Wattrennen, daran vorbei kommt man zum Kletterturm', () => {
  const h = neu(); const e = geheZu(h, K.RENNTOR, 6); assert.equal(e.find((x) => x.art === 'tor')?.id, 'wattrennen'); assert.ok(h.zeit < 5);
  const v = neu(); const f = [{ x: 5.5, z: -9 }, { x: 0, z: -18.5 }].flatMap((p) => geheZu(v, p, 6)); assert.ok(!f.some((x) => x.art === 'tor')); assert.ok(v.spieler.z < -17);
  const r = neu({ von: 'wattrennen' }); for (let i = 0; i < 180; i += 1) K.schritt(r, 1 / 60, { x: 0, y: 0 }); assert.ok(!arten(r).includes('tor'));
});
test('Das Zeittor ist zu Fuß erreichbar, führt in die Zeitbande und löst nach der Rückkehr nicht gleich wieder aus', () => {
  const h = neu(); const e = geheZu(h, K.ZEITTOR, 6); assert.equal(e.find((x) => x.art === 'tor')?.id, 'zeitbande'); assert.ok(h.zeit < 5); assert.ok(!e.some((x) => x.art === 'feder'), 'Trampolin im Weg');
  const r = neu({ von: 'zeitbande' }); for (let i = 0; i < 180; i += 1) K.schritt(r, 1 / 60, { x: 0, y: 0 }); assert.ok(!arten(r).includes('tor')); assert.ok(Math.hypot(r.spieler.x - K.ZEITTOR.x, r.spieler.z - K.ZEITTOR.z) < 17); assert.equal(r.spieler.y, 0); assert.equal(geheZu(r, K.ZEITTOR, 5).find((x) => x.art === 'tor')?.id, 'zeitbande');
});
test('Calli fragen geht nur in seiner Nähe, und zu ihm kommt man in wenigen Schritten', () => {
  const h = neu(); K.schritt(h, 1 / 60, { x: 0, y: 0 }); assert.equal(h.nah, false); geheZu(h, { x: K.CALLI.x + 1.8, z: K.CALLI.z + 1.8 }, 4); assert.equal(h.nah, true); assert.ok(h.zeit < 2.5);
  geheZu(h, { x: 0, z: 20 }, 5); assert.equal(h.nah, false);
});
test('Calli führt von überall zu jedem Tor: Wer nur den Pfeilen folgt, kommt an', () => {
  const alle = ids.map((id) => ({ id, offen: true, endlos: true })); const orte = ['', 'wattrennen', 'zeitbande', ...ids, ...K.INSELN.flatMap((i) => i.tore.map((t) => t.id))]; const ziele = K.alleTore(K.erstelleKoerperwelt({ tore: alle, ziel: 'atemwege' })).map((t) => t.id); assert.equal(ziele.length, 16);
  for (const von of orte) for (const id of ziele) {
    const h = K.erstelleKoerperwelt({ tore: alle, ziel: 'atemwege', von }); const s = h.spieler; assert.ok(K.fuehreZu(h, id)); let e = null;
    for (let i = 0; i < 60 * 40 && !e; i += 1) { const p = K.wegspur(h, 7)[0] || h.zielort; h.blick = Math.atan2(p.x - s.x, p.z - s.z) + Math.PI; K.schritt(h, 1 / 60, { x: 0, y: -1 }); e = K.holeEreignisse(h).find((x) => x.art === 'tor'); }
    assert.equal(e?.id, id, `von ${von || 'Start'} nach ${id}: ${e?.id}, ${s.x.toFixed(1)}/${s.z.toFixed(1)}`);
  }
});
test('Zu einem verschlossenen Tor führt Calli nicht', () => { const h = neu(); assert.equal(K.fuehreZu(h, 'blut'), false); assert.equal(h.fuehrt, ''); });

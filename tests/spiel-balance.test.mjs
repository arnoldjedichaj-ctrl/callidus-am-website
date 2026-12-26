// Ein Testspieler spielt jede Stufe mehrfach durch: weicht aus, sammelt ein,
// holt Symbole (gut: nur grüne). Die Stufen laufen parallel in eigenen Prozessen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { availableParallelism } from 'node:os';
import { promisify } from 'node:util';
import * as R from '../src/scripts/spiel/regeln.js';

const lies = (n) => JSON.parse(readFileSync(new URL(`../src/data/${n}.json`, import.meta.url), 'utf8'));
const { erreger } = lies('spiel-erreger');
const { karten } = lies('spiel-karten');
const { welten } = lies('spiel-welten');
const RUNDEN = 6;

function spieleRunde({ region, stufe, koennen, saat, impfung = null }) {
  const w = R.erstelleWelt({ erreger, karten, stufe, saat, impfung, region });
  const marken = {};
  let richtung = { x: 0, y: 0 }; let max = 0;
  for (let i = 0; i < 30 * 330 && R.laeuft(w); i += 1) {
    if (i % (koennen === 'gut' ? 4 : 14) === 0) {
      const s = w.spieler; let x = -s.x / 900; let y = -s.y / 900;
      for (const g of w.gegner) {
        const d = Math.hypot(s.x - g.x, s.y - g.y) - g.r;
        const weit = g.boss ? 230 : 130;
        if (d < weit) { const f = ((weit - d) / weit) * 3; x += ((s.x - g.x) / (d + g.r)) * f; y += ((s.y - g.y) / (d + g.r)) * f; }
      }
      for (const k of w.kugeln) { const d = Math.hypot(s.x - k.x, s.y - k.y); if (d < 90) { const f = ((90 - d) / 90) * 2.5; x += ((s.x - k.x) / (d || 1)) * f; y += ((s.y - k.y) / (d || 1)) * f; } }
      for (const k of w.flecken) { const d = Math.hypot(s.x - k.x, s.y - k.y); if (d < k.r + 25) { x += ((s.x - k.x) / (d || 1)) * 2 + 0.3; y += ((s.y - k.y) / (d || 1)) * 2; } }
      const e = w.energie.reduce((b, o) => { const d = Math.hypot(o.x - s.x, o.y - s.y); return !b || d < b.d ? { o, d } : b; }, null);
      if (e && e.d > 1) { x += ((e.o.x - s.x) / e.d) * 1.1; y += ((e.o.y - s.y) / e.d) * 1.1; }
      const q = w.symbole.filter((o) => koennen !== 'gut' || !R.istRiskant(o.karte)).reduce((b, o) => { const d = Math.hypot(o.x - s.x, o.y - s.y); return !b || d < b.d ? { o, d } : b; }, null);
      if (q && q.d > 1) { x += ((q.o.x - s.x) / q.d) * 1.3; y += ((q.o.y - s.y) / q.d) * 1.3; }
      const l = Math.hypot(x, y) || 1; richtung = { x: x / l, y: y / l };
      if (koennen === 'still') richtung = { x: 0, y: 0 };
      if (koennen === 'gut') {
        if (w.antibiotika && w.gegner.filter((g) => erreger[g.typ].art === 'bakterium').length > 8) R.nutzeAntibiotikum(w);
        if (s.hp < s.maxHp * 0.6) R.nutzeStille(w);
      }
    }
    R.schritt(w, 1 / 30, richtung);
    max = Math.max(max, w.gegner.length);
    for (const e of R.holeEreignisse(w)) if (e.art === 'sicht') marken[e.stufe] = Math.round(w.zeit);
  }
  return { sieg: w.phase === 'gewonnen', zeit: Math.round(w.zeit), level: w.level, max, marken, xp: R.berechneXp(w) };
}

if (process.env.SPIEL_STUFE) {
  const stufe = process.env.SPIEL_STUFE;
  const region = welten.find((x) => x.id === process.env.SPIEL_WELT);
  const aus = {};
  for (const koennen of ['gut', 'mittel', 'still']) {
    const r = Array.from({ length: RUNDEN }, (_, i) => spieleRunde({ region, stufe, koennen, saat: i * 31 + 5 }));
    const m = (f) => Math.round(r.reduce((a, b) => a + f(b), 0) / r.length);
    aus[koennen] = { siege: r.filter((x) => x.sieg).length, zeit: m((x) => x.zeit), level: m((x) => x.level), gegner: m((x) => x.max), sicht2: m((x) => x.marken[2] || 0), sicht3: m((x) => x.marken[3] || 0), xp: m((x) => x.xp) };
  }
  process.stdout.write(JSON.stringify(aus));
} else {
  test('Jede Welt ist auf jeder Stufe zu gewinnen und zu verlieren', async () => {
    const lauf = promisify(execFile);
    const datei = fileURLToPath(import.meta.url);
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    const offen = welten.filter((x) => !x.spiel).flatMap((x) => Object.keys(R.STUFEN).map((stufe) => [x.id, stufe]));
    const zeilen = {};
    const arbeite = async () => {
      while (offen.length) {
        const [welt, stufe] = offen.shift();
        const { stdout } = await lauf(process.execPath, [datei], { env: { ...env, SPIEL_STUFE: stufe, SPIEL_WELT: welt } });
        const q = JSON.parse(stdout);
        zeilen[`${welt} ${stufe}`] = { gut: q.gut.siege, mittel: q.mittel.siege, still: q.still.siege, zeit: q.mittel.zeit, level: q.mittel.level, gegner: q.mittel.gegner, xp: q.mittel.xp };
      }
    };
    await Promise.all(Array.from({ length: Math.max(2, Math.min(6, availableParallelism() - 2)) }, arbeite));
    console.table(Object.fromEntries(Object.entries(zeilen).sort()));
    for (const [name, q] of Object.entries(zeilen)) {
      assert.ok(q.gut > 0, `${name} nicht gewinnbar`);
      assert.ok(q.still < RUNDEN, `${name} nicht verlierbar`);
    }
  });
}

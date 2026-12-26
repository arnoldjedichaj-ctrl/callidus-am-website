// Schärfe: nie gröber als die einfache Auflösung, und nur bei dauerhaft langsamen Geräten.
import test from 'node:test';
import assert from 'node:assert/strict';
import { erstelleTaktwaechter, pixel } from '../src/scripts/spiel/schaerfe.js';

test('Ein normaler Bildschirm bleibt immer voll scharf', () => { for (const g of [1, 0.75, 0.5]) { assert.equal(pixel(1, g), 1); assert.ok(pixel(1.5, g) >= 1); assert.ok(pixel(3, g) <= 2); } });
test('Laden und einzelne Hänger zählen nicht, dauerhaftes Ruckeln schon', () => {
  const zaehle = (f, n) => { const w = erstelleTaktwaechter(); let m = 0; for (let i = 0; i < n; i += 1) m += w(f(i)); return m; };
  assert.equal(zaehle((i) => (i < 60 ? 0.06 : 1 / 60), 1500), 0); assert.equal(zaehle((i) => (i > 500 && i < 590 ? 0.05 : 1 / 60), 1500), 0); assert.ok(zaehle(() => 0.05, 600) >= 1);
});

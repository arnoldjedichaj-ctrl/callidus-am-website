// Gruppe in der Spielwelt: Codes, Namen, Figur und Lage. Die Verbindung selbst prüft tests/netz-echt.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/scripts/spiel/gruppe.js';
import { pruefe, TEILE } from '../src/scripts/spiel/avatar.js';
import { INSELN, RADIUS } from '../src/scripts/spiel/koerperwelt.js';

test('Codes und Kennungen passen zu den Regeln der Datenbank', () => {
  for (let i = 0; i < 200; i += 1) { assert.ok(G.codeOk(G.neuerCode())); assert.match(G.neueKennung(), /^[a-z][a-z0-9]{15}$/); }
  assert.equal(G.saeubereCode(' ab-c23x '), 'ABC23'); assert.equal(G.codeOk('ABC1O'), false);
});
test('Spitznamen: kurz, ohne Adressen, nie leer', () => {
  assert.equal(G.saeubereName('  Jörg   3 '), 'Jörg 3'); assert.equal(G.saeubereName('<b>x</b>'), 'bxb'); assert.equal(G.saeubereName('https://a.de/x'), 'httpsadex'); assert.equal(G.saeubereName('💥'), 'Gast'); assert.equal(G.saeubereName(null), 'Gast'); assert.ok(G.saeubereName('x'.repeat(40)).length === 12);
});
test('Jede Figur übersteht den Versand, Unsinn wird zur Grundfigur', () => {
  for (const [teil, liste] of Object.entries(TEILE)) for (const x of liste) { const w = pruefe({ [teil]: x.id }); assert.match(G.packeFigur(w), /^[a-z]{1,12}(\.[a-z]{1,12}){3}$/); assert.deepEqual(G.lesFigur(G.packeFigur(w)), w); }
  assert.deepEqual(G.lesFigur('quatsch'), pruefe());
});
test('Lage: kurz genug, überall auf der Welt gültig, Unsinn fällt weg', () => {
  for (const p of [{ x: -RADIUS, z: RADIUS }, ...INSELN.map((i) => ({ x: i.x + i.r, z: i.z + i.r })), { x: -0.001, z: -91.123456 }]) { const t = G.packeLage({ ...p, y: 27.777, dreh: 500 }, true); assert.ok(t.length <= 48 && /^[-0-9.,]+$/.test(t), t); const l = G.lesLage(t); assert.ok(Math.abs(l.x - p.x) < 0.01 && l.spielt); }
  for (const t of ['', '1,2,3', '1,2,3,x,0', '999,0,0,0,0', null, 'NaN,0,0,0,0']) assert.equal(G.lesLage(t), null);
});
test('Zehn Emojis mit Namen', () => { assert.equal(G.EMOJIS.length, 10); assert.ok(G.EMOJIS.every((e) => e.name && e.zeichen)); });

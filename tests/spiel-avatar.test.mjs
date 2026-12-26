import test from 'node:test'; import assert from 'node:assert/strict';
import * as A from '../src/scripts/spiel/avatar.js'; import * as S from '../src/scripts/spiel/speicher.js';
const lager = (start = {}) => { const m = new Map(Object.entries(start)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
test('Ohne Wahl und bei Unsinn gilt die Grundfigur', () => { const g = { farbe: 'mint', gesicht: 'froh', hut: 'ohne', brille: 'ohne' }; for (const x of [undefined, null, {}, { farbe: 'pink', hut: 7 }, []]) assert.deepEqual(A.pruefe(x), g); });
test('Die Figur übersteht das Speichern, alte Spielstände bleiben erhalten', () => {
  const l = lager({ 'callidus.spiel.v1': JSON.stringify({ xp: 77 }) }); const s = S.lade(l); assert.equal(s.xp, 77); s.avatar = A.setze({ farbe: 'blau', gesicht: 'mutig', hut: 'kappe', brille: 'stern' }); S.sichere(l, s);
  assert.deepEqual(A.pruefe(S.lade(l).avatar), s.avatar); assert.deepEqual(A.aktuell(), s.avatar);
});
test('Zufall ergibt immer eine gültige, neue Figur', () => { let alt = A.pruefe(); for (let i = 0; i < 300; i += 1) { const neu = A.wuerfle(alt); assert.deepEqual(A.pruefe(neu), neu); assert.notDeepEqual(neu, alt); alt = neu; } });
test('Keine Farbe ist pink', () => { for (const { f, id } of A.FARBEN) { const [r, g, b] = [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16)); assert.ok(!(r > 200 && b > 120 && g < 170), id); } });

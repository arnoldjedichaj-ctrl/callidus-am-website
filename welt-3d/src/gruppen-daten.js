// Was in einer Gruppe verschickt wird und was davon gilt: nur Nummern, Plätze und Farben, nie freier Text. Ohne Netz und ohne Browser prüfbar.
export const EMOJIS = ['👋', '😀', '😂', '😍', '👍', '🎉', '🤔', '😴', '❤️', '🙏']; // höchstens 10 (Datenbankregel)
export const SAETZE = ['Hallo!', 'Komm mit!', 'Schau mal hier', 'Wartest du kurz?', 'Ich bin gleich da', 'Machst du mit?', 'Gute Idee!', 'Danke dir', 'Bis bald!']; // höchstens 9
export const PLAETZE = 8, STERNE = 23, NAMENLANG = 12;
export const nameRein = (n) => [...String(n ?? '').normalize('NFC').replace(/[^\p{L}\p{N} -]/gu, '').replace(/\s+/g, ' ').trim()].join('').slice(0, NAMENLANG).trim();

// Figur als vier Wörter aus Kleinbuchstaben: weltART.OBEN+HOSE.HAUT+HAAR.FRISUR, Farben als a bis p statt 0 bis f
const ARTEN = ['mensch', 'dot', 'keim', 'tropfen', 'wolke', 'stern', 'planet'], FRISUREN = ['kurz', 'lang', 'dutt', 'locken'];
const zuWort = (f) => (/^#[0-9a-f]{6}$/i.test(f) ? [...f.slice(1).toLowerCase()].map((z) => String.fromCharCode(97 + parseInt(z, 16))).join('') : 'zzzzzz'), zuFarbe = (w) => (/^[a-p]{6}$/.test(w) ? `#${[...w].map((z) => (z.charCodeAt(0) - 97).toString(16)).join('')}` : undefined);
export const packeFigur = (f = {}) => [`welt${ARTEN.includes(f.art) ? f.art : 'mensch'}`, zuWort(f.oben) + zuWort(f.hose), zuWort(f.haut) + zuWort(f.haar), FRISUREN.includes(f.frisur) ? f.frisur : 'kurz'].join('.');
export function lesFigur(t) { // null = kein Besucher der 3D-Welt (z. B. aus der LUCIDUS-Spielwelt)
  const [a, k, h, fr] = String(t ?? '').split('.'), art = a?.startsWith('welt') ? a.slice(4) : ''; if (!ARTEN.includes(art)) return null;
  return { art, oben: zuFarbe(k?.slice(0, 6)), hose: zuFarbe(k?.slice(6)), haut: zuFarbe(h?.slice(0, 6)), haar: zuFarbe(h?.slice(6)), frisur: FRISUREN.includes(fr) ? fr : 'kurz' };
}
// Lage: x, z in cm, y in dm, Blick in 1/100, Tempo in 1/10, Haltung (Sitz * 100 + Übung + 1), Suche, eigene Sterne. Höchstens 48 Zeichen.
const ganz = (n, a, b) => Math.round(Math.max(a, Math.min(b, Number.isFinite(n) ? n : 0)));
export const packeLage = ([x, y, z, blick, tempo, sitz, uebung], t = 0, maske = 0) => [ganz(x * 100, -20000, 20000), ganz(y * 10, -50, 200), ganz(z * 100, -20000, 20000), ganz(Math.atan2(Math.sin(blick), Math.cos(blick)) * 100, -315, 315), ganz(tempo * 10, 0, 99), ganz(sitz, 0, 2) * 100 + ganz(uebung, -1, 60) + 1, t, maske].map((n) => n || 0).join(',');
export function lesLage(s) {
  const q = String(s ?? '').split(',').map(Number); if (q.length !== 8 || !q.every(Number.isInteger)) return null; const [x, y, z, b, v, h, t, maske] = q;
  if (Math.abs(x) > 20000 || Math.abs(z) > 20000 || y < -50 || y > 200 || v < 0 || v > 99 || h < 0 || h > 261 || t < 0 || t > 999999 || maske < 0 || maske >= 2 ** STERNE) return null;
  return { o: [x / 100, y / 10, z / 100, b / 100, v / 10, Math.floor(h / 100), h % 100 - 1], t, maske };
}

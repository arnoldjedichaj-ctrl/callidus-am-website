// Gemeinsam in der Spielwelt: was verschickt wird und was davon gilt. Ohne Netz, ohne Bild und ohne Browser.
import { TEILE, pruefe } from './avatar.js';

export const ADRESSE = 'https://wattrennen-online-default-rtdb.europe-west1.firebasedatabase.app';
export const PLAETZE = 6;
export const EMOJIS = [['👋', 'Winken'], ['😀', 'Freude'], ['😂', 'Lachen'], ['😮', 'Staunen'], ['👍', 'Daumen hoch'], ['👏', 'Applaus'], ['❤️', 'Herz'], ['🎉', 'Feiern'], ['🏁', 'Zum Rennen'], ['👉', 'Komm mit']].map(([zeichen, name]) => ({ zeichen, name }));
const ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const zufallstext = (n, vorrat) => [...globalThis.crypto.getRandomValues(new Uint8Array(n))].map((b) => vorrat[b % vorrat.length]).join('');
export const neuerCode = () => zufallstext(5, ZEICHEN);
export const neueKennung = () => zufallstext(1, 'abcdefghijklmnopqrstuvwxyz') + zufallstext(15, 'abcdefghijklmnopqrstuvwxyz0123456789');
export const codeOk = (c) => /^[A-HJ-NP-Z2-9]{5}$/.test(c);
export const saeubereCode = (t) => String(t ?? '').toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 5);
// Nur Buchstaben, Ziffern, Leerzeichen und Bindestrich: keine Adressen, keine Links.
export const saeubereName = (t) => [...String(t ?? '').normalize('NFC').replace(/[^\p{L}\p{N} -]/gu, '').replace(/\s+/g, ' ').trim()].join('').slice(0, 12).trim() || 'Gast';

export const packeFigur = (wahl) => Object.keys(TEILE).map((t) => wahl[t]).join('.');
export const lesFigur = (t) => { const w = String(t ?? '').split('.'); return pruefe(Object.fromEntries(Object.keys(TEILE).map((k, i) => [k, w[i]]))); };
// Lage: Ort, Höhe, Blickrichtung und ob jemand gerade in einem Spiel ist.
export const packeLage = (s, spielt = false) => [s.x, s.y, s.z, Math.atan2(Math.sin(s.dreh), Math.cos(s.dreh))].map((n) => n.toFixed(2).replace(/^-0\.00$/, '0.00')).concat(spielt ? 1 : 0).join(',');
export function lesLage(t) {
  const q = String(t ?? '').split(',').map(Number); if (q.length !== 5 || q.some((n) => !Number.isFinite(n))) return null;
  const [x, y, z, dreh, spielt] = q; if (Math.abs(x) > 120 || Math.abs(z) > 120 || y < -1 || y > 60) return null; return { x, y, z, dreh, spielt: spielt === 1 };
}

// Figur aus einem Guss: Körper, Kleidung und Haare sind geschlossene Netze über einem gemeinsamen Skelett.
import * as THREE from 'three';
import { netz, smin, smax, ei, glied, strecke } from './netz.js';
import { leinwand, glanz, SANS, SERIF } from './bau.js';
import { UEBUNGEN } from './uebungen.js';
import { istAtem, haltung, takt } from './atem-uebungen.js';
import { Dot, DOTS, DOTFARBEN, istDot } from './dots.js';

export const AUSWAHL = {
  art: [...Object.entries(DOTS).map(([k, d]) => [k, d.name]), ['mensch', 'Mensch']],
  oben: ['#d8c3a0', '#8a5a44', '#838961', '#3f7f5a', '#3f5f7a', '#a8483c', '#c9993f'],
  hose: ['#3b4657', '#5b4636', '#2b2b2e', '#8b8168', '#6b4a50'],
  frisur: [['kurz', 'Kurz'], ['lang', 'Lang'], ['dutt', 'Dutt'], ['locken', 'Locken']],
  haut: ['#f3cdb0', '#dda883', '#a56f4a', '#6b452f'],
  haar: ['#241a16', '#5e3b24', '#c39a55', '#9a4a2c', '#b9b7b0'],
};
export { DOTS, DOTFARBEN, istDot };
export const NAMEN = { art: 'Figur', oben: 'Pullover', hose: 'Hose', frisur: 'Frisur', haut: 'Haut', haar: 'Haare' };
const STANDARD = { art: 'keim', oben: DOTS.keim.farbe, hose: '#3b4657', frisur: 'kurz', haut: '#dda883', haar: '#5e3b24' }, ORT = 'callidus-welt-figur3';
export function ladeFigur() { try { const f = JSON.parse(localStorage.getItem(ORT)); return f ? { ...STANDARD, art: 'mensch', ...f } : { ...STANDARD }; } catch { return { ...STANDARD }; } }
export function merkeFigur(f) { try { localStorage.setItem(ORT, JSON.stringify(f)); } catch { /* privat */ } }

/* ---------- Skelett ---------- */
const KN = { // Name: Eltern, Gelenk, Ende, Radius
  becken: [null, [0, .93, 0], [0, .87, 0], .14], bauch: ['becken', [0, 1.02, 0], [0, 1.14, 0], .135], brust: ['bauch', [0, 1.18, 0], [0, 1.36, 0], .15], hals: ['brust', [0, 1.43, -.01], [0, 1.5, -.005], .05], kopf: ['hals', [0, 1.51, 0], [0, 1.68, 0], .1],
};
for (const [n, s] of [['L', -1], ['R', 1]]) {
  KN['oberarm' + n] = ['brust', [s * .168, 1.395, 0], [s * .262, 1.135, 0], .055]; KN['unterarm' + n] = ['oberarm' + n, [s * .262, 1.135, 0], [s * .342, .905, .012], .045]; KN['hand' + n] = ['unterarm' + n, [s * .342, .905, .012], [s * .39, .77, .02], .03];
  KN['oberschenkel' + n] = ['becken', [s * .088, .9, 0], [s * .094, .5, 0], .078]; KN['wade' + n] = ['oberschenkel' + n, [s * .094, .5, 0], [s * .097, .1, -.008], .055]; KN['fuss' + n] = ['wade' + n, [s * .097, .09, -.008], [s * .105, .035, .11], .045];
}
const NAMENK = Object.keys(KN);

/* ---------- Formen ---------- */
const S = 1.13, KY = 1.49; // Kopf leicht vergrößert
const imKopf = (f) => (x, y, z) => f(x / S, (y - KY) / S + KY, z / S) * S;
const kopf = imKopf((x, y, z) => {
  const a = Math.abs(x); let d = smin(ei(x, y, z, 0, 1.632, -.012, .077, .092, .096), ei(x, y, z, 0, 1.572, .022, .053, .074, .069), .05);
  d = smin(d, ei(x, y, z, 0, 1.514, .056, .026, .02, .024), .035); d = smin(d, ei(a, y, z, .034, 1.577, .054, .024, .023, .028), .035);
  d = smax(d, -ei(a, y, z, .031, 1.606, .104, .024, .017, .02), .03);
  d = smin(d, glied(x, y, z, [0, 1.612, .088], [0, 1.58, .108], .0065, .0105), .016); d = smin(d, ei(a, y, z, .0105, 1.576, .099, .0065, .006, .008), .008);
  d = smin(d, ei(x, y - a * a * 13, z, 0, 1.548, .0825, .0235, .0042, .0085), .007); d = smin(d, ei(x, y - a * a * 13, z, 0, 1.5402, .082, .0195, .005, .0085), .007);
  return smin(d, smax(ei(a, y, z, .081, 1.598, -.008, .0105, .029, .018), -ei(a, y, z, .094, 1.6, -.002, .008, .018, .01), .006), .012);
});
const haut = (x, y, z) => smin(kopf(x, y, z), glied(x, y, z, [0, 1.38, -.014], [0, 1.53, -.006], .047, .041), .022);
const hand = (x, y, z) => { // lokale Achse entlang der Hand
  const s = [.342, .905, .012], u = [.322, -.946, .04]; const X = Math.abs(x) - s[0], Y = y - s[1], Z = z - s[2], l = X * u[0] + Y * u[1] + Z * u[2], q = X * .946 + Y * .322, t = Z; // l: Länge, q: Dicke, t: Breite
  let d = smin(glied(l, q, t, [-.03, 0, 0], [.02, 0, 0], .025, .025), ei(l, q, t, .058, .001, 0, .042, .0155, .036), .025);
  [[-.027, .068], [-.009, .078], [.009, .074], [.026, .058]].forEach(([b, L]) => { d = smin(d, Math.min(glied(l, q, t, [.085, 0, -b], [.085 + L * .5, -.004, -b * 1.04], .0092, .0088), glied(l, q, t, [.085 + L * .5, -.004, -b * 1.04], [.085 + L * .93, -.018, -b], .0088, .0074)), .007); });
  return smin(d, Math.min(glied(l, q, t, [.03, -.004, .026], [.066, -.012, .047], .0125, .0105), glied(l, q, t, [.066, -.012, .047], [.095, -.02, .049], .0105, .009)), .012);
};
const pulli = (x, y, z) => {
  const a = Math.abs(x); let d = smin(ei(x, y, z, 0, 1.265, -.004, .15, .195, .108), ei(x, y, z, 0, 1.03, .002, .153, .3, .118), .09); d = smin(d, glied(a, y, z, [0, 1.418, -.012], [.122, 1.368, -.004], .054, .054), .07);
  const falte = .0018 * Math.sin(y * 74 + a * 40) * Math.exp(-Math.pow((y - 1.13) / .06, 2)) + .003 * Math.sin(y * 95) * Math.exp(-Math.pow((y - .95) / .035, 2));
  const arm = smin(glied(a, y, z, [.147, 1.36, 0], [.262, 1.135, 0], .06, .05), glied(a, y, z, [.262, 1.135, 0], [.334, .928, .011], .05, .046), .03); d = smin(d, arm, .045) + falte;
  d = smin(d, glied(a, y, z, [.329, .943, .01], [.338, .917, .012], .045, .044), .008); // Bündchen
  d = smax(d, .905 - y, .012); { const [q] = strecke(a, y, z, [.262, 1.135, 0], [.345, .897, .012]); const l = (a - .262) * .33 + (1.135 - y) * .944; if (l > .1 && q < .09) d = smax(d, l - .251, .008); }
  d = smin(d, Math.abs(y - .925) < .05 ? smax(ei(x, y, z, 0, .925, .002, .154, .1, .12), Math.abs(y - .925) - .024, .012) : 9, .008);
  const kr = Math.hypot(Math.hypot(x, (z + .008) * 1.02) - .062, (y - 1.452 - z * -.18) * .8) - .0165; return smin(d, kr, .016);
};
const hose = (x, y, z) => { const a = Math.abs(x); let d = smin(ei(x, y, z, 0, .945, -.004, .14, .12, .1), ei(a, y, z, .06, .865, -.022, .084, .088, .078), .06); d = smin(d, smin(glied(a, y, z, [.084, .87, 0], [.094, .5, .004], .084, .066), glied(a, y, z, [.094, .5, .004], [.098, .05, -.008], .066, .06), .03), .035); d += .0014 * Math.sin(y * 82 + z * 30) * (Math.exp(-Math.pow((y - .5) / .05, 2)) + Math.exp(-Math.pow((y - .12) / .04, 2))); return smax(d, .072 - y, .01); };
const schuh = (x, y, z) => { const a = Math.abs(x); let d = smin(ei(a, y, z, .1, .04, .058, .047, .05, .112), glied(a, y, z, [.098, .06, -.03], [.098, .12, -.012], .05, .045), .04); return smax(smax(d, .022 - y, .008), y - .13, .008); };
const sohle = (x, y, z) => { const a = Math.abs(x) - .1; return smax(Math.hypot(a / .053, (z - .034) / .142) * .053 - .053, Math.abs(y - .014) - .013, .008); };
const straehne = (x, y, z, n, k) => k * Math.sin(Math.atan2(x, z + .01) * n + y * 34 + Math.sin(y * 60) * .6);
const haube = (x, y, z, dick) => { let d = ei(x, y, z, 0, 1.636, -.016, .08 + dick, .094 + dick, .1 + dick); d = smax(d, -ei(x, y, z, 0, 1.565, .098, .069, .093, .078), .014); return smax(d, -ei(Math.abs(x), y, z, .1, 1.57, .03, .03, .05, .042), .012); };
const HAAR = {
  kurz: (x, y, z) => { let d = haube(x, y, z, .011); d = smin(d, ei(x, y, z, .012, 1.706, .04, .066, .03, .052), .05); d = smax(d, 1.552 - y - Math.max(0, -z) * .2, .012); return d + straehne(x, y, z, 22, .0024); },
  lang: (x, y, z) => { const a = Math.abs(x); let d = haube(x, y, z, .012); d = smin(d, ei(x, y, z, 0, 1.53, -.066, .09, .17, .046), .04); d = smin(d, glied(a, y, z, [.079, 1.66, .012], [.083, 1.42, .018], .017, .021), .025); return smax(d, 1.385 + .012 * Math.sin(x * 60) - y, .02) + straehne(x, y, z, 24, .0026); },
  dutt: (x, y, z) => { let d = smax(haube(x, y, z, .009), 1.55 - y, .012); d = smin(d, ei(x, y, z, 0, 1.752, -.062, .041, .037, .041), .012); return d + straehne(x, y, z, 26, .002); },
  locken: (x, y, z) => { let d = haube(x, y, z, .026); d = smin(d, ei(x, y, z, 0, 1.6, -.05, .098, .1, .08), .03); return smax(d, 1.52 - y, .02) + .0085 * Math.sin(x * 105 + 1) * Math.sin(y * 98) * Math.sin(z * 101 + 2); },
};

/* Sportlicher Körper für den Trainer: freie Arme und Beine, Trikot, kurze Hose */
const arme = (x, y, z) => { const a = Math.abs(x); let d = smin(glied(a, y, z, [.178, 1.375, 0], [.262, 1.135, 0], .054, .043), glied(a, y, z, [.262, 1.135, 0], [.345, .897, .012], .043, .0275), .02); d = smin(d, ei(a, y, z, .222, 1.24, .026, .044, .07, .042), .018); d = smin(d, ei(a, y, z, .238, 1.25, -.022, .046, .08, .04), .018); d = smin(d, ei(a, y, z, .285, 1.07, .004, .044, .078, .046), .025); return smax(d, .14 - (a - .16) * .33 - (1.385 - y) * .944, .008); }; // die Schulter steckt im Ärmel
const beine = (x, y, z) => { const a = Math.abs(x); let d = smin(glied(a, y, z, [.088, .86, 0], [.094, .5, .002], .076, .05), glied(a, y, z, [.094, .5, .002], [.098, .09, -.008], .047, .032), .02); d = smin(d, ei(a, y, z, .098, .67, .024, .072, .145, .064), .03); d = smin(d, ei(a, y, z, .094, .497, .024, .044, .046, .038), .02); return smin(d, ei(a, y, z, .102, .355, -.024, .058, .105, .054), .025); };
const trikot = (x, y, z) => {
  const a = Math.abs(x); let d = smin(ei(x, y, z, 0, 1.285, -.004, .184, .15, .117), ei(x, y, z, 0, 1.06, .002, .138, .24, .102), .1); d = smin(d, ei(a, y, z, .07, 1.305, .062, .078, .058, .05), .035); d = smin(d, glied(a, y, z, [0, 1.42, -.014], [.15, 1.378, -.006], .05, .06), .06);
  const am = smax(glied(a, y, z, [.16, 1.385, 0], [.235, 1.21, 0], .072, .07), (a - .16) * .33 + (1.385 - y) * .944 - .165, .01); d = smin(d, am, .035); d = smax(d, .9 - y, .012);
  return smin(d, Math.hypot(Math.hypot(x, (z + .008) * 1.02) - .058, (y - 1.448 - z * -.2) * .9) - .009, .012) + .0012 * Math.sin(y * 60 + a * 50) * Math.exp(-Math.pow((y - 1.08) / .08, 2)); };
const shorts = (x, y, z) => { const a = Math.abs(x); let d = smin(ei(x, y, z, 0, .945, -.004, .142, .12, .103), ei(a, y, z, .062, .865, -.026, .088, .09, .082), .06); d = smin(d, glied(a, y, z, [.086, .86, .002], [.1, .56, .006], .09, .092), .035); return smax(d, .585 - y + .01 * Math.sin(x * 40 + z * 30), .01); };
const socken = (x, y, z) => { const a = Math.abs(x); return smax(glied(a, y, z, [.098, .24, -.012], [.098, .08, -.008], .043, .037), y - .215, .008); };
const baender = (x, y, z) => glied(Math.abs(x), y, z, [.323, .96, .009], [.336, .922, .011], .034, .033);

/* Neutrale Figur: ein ruhiger, glatter Körper ohne Alter, Geschlecht oder Hautfarbe */
/* ---------- Netze mit Gelenkgewichten, einmal berechnet und von allen Figuren geteilt ---------- */
function haengen(g, erlaubt) {
  const p = g.attributes.position, si = new Uint16Array(p.count * 4), sw = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = []; for (const n of erlaubt) { const e = n.at(-1); if (e === 'L' && x > .012 || e === 'R' && x < -.012) continue; const k = KN[n]; l.push([strecke(x, y, z, k[1], k[2])[0] - k[3], NAMENK.indexOf(n)]); }
    l.sort((a, b) => a[0] - b[0]); const b = l.slice(0, 4).map(([d, j]) => [Math.exp(-(d - l[0][0]) * 62), j]), s = b.reduce((a, q) => a + q[0], 0); b.forEach(([w, j], k) => { si[i * 4 + k] = j; sw[i * 4 + k] = w / s; });
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g;
}
function faerbe(g, f) { const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) a.set(f(p.getX(i), p.getY(i), p.getZ(i)), i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const beide = (a) => a.flatMap((n) => [n + 'L', n + 'R']), speicher = {};
const form = (n, bau) => (speicher[n] ||= bau());
const glocke = (d, b) => Math.exp(-d * d / (b * b));
const FORM = {
  haut: () => faerbe(haengen(netz(haut, [-.115, 1.37, -.135], [.115, 1.8, .15], .0066), ['hals', 'kopf', 'brust']), (x, y, z) => { // Lippen, Wangen und Nase leicht gerötet
    const Y = (y - KY) / S + KY, X = Math.abs(x) / S, Z = z / S, li = Z > .07 ? glocke((X) / 1.9, .0135) * glocke(Y - 1.5445, .0085) : 0, wa = Z > .02 ? glocke(Math.hypot(X - .042, Y - 1.568), .022) * .55 + glocke(Math.hypot(X, Y - 1.58), .016) * .35 : 0; const r = Math.min(1, li * 1.1), sp = Z > .07 && X < .023 ? glocke(Y - 1.5445 - X * X * 13, .0022) * .5 : 0; return [1 - r * .12 - sp, 1 - r * .4 - wa * .16 - sp, 1 - r * .36 - wa * .14 - sp]; }),
  hand: () => { const l = netz(hand, [.3, .72, -.05], [.45, .95, .085], .0066), r = l.clone(), p = r.attributes.position, n = r.attributes.normal; for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); } const ix = r.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; return [l, r].map((g) => faerbe(haengen(g, beide(['hand', 'unterarm'])), () => [1, .97, .96])); },
  pulli: () => faerbe(haengen(netz(pulli, [-.43, .87, -.16], [.43, 1.5, .17], .0135), ['becken', 'bauch', 'brust', ...beide(['oberarm', 'unterarm'])]), (x, y) => { const q = .9 + .1 * Math.min(1, Math.max(0, (y - .9) / .35)), b = Math.abs(y - .925) < .026 && Math.abs(x) < .2 || Math.abs(x) > .315 && y < .955 ? .88 : 1; return [q * b, q * b, q * b]; }),
  hose: () => faerbe(haengen(schmal(netz(hose, [-.2, .05, -.15], [.2, 1.08, .15], .0145)), ['becken', ...beide(['oberschenkel', 'wade'])]), (x, y) => { const q = Math.abs(x) < .03 && y < .86 ? .72 : 1; return [q, q, q]; }),
  schuh: () => faerbe(haengen(netz(schuh, [-.17, 0, -.11], [.17, .15, .19], .0095), beide(['fuss'])), () => [1, 1, 1]),
  sohle: () => faerbe(haengen(netz(sohle, [-.17, -.02, -.13], [.17, .05, .2], .0095), beide(['fuss'])), () => [1, 1, 1]),
};
const grau = (f) => { const c = new THREE.Color(f); return [c.r, c.g, c.b]; };
Object.assign(FORM, {
  arme: () => faerbe(haengen(netz(arme, [-.41, .85, -.09], [.41, 1.45, .09], .0095), ['brust', ...beide(['oberarm', 'unterarm'])]), () => [1, .985, .98]),
  beine: () => faerbe(haengen(netz(beine, [-.18, .04, -.1], [.18, .95, .1], .0105), ['becken', ...beide(['oberschenkel', 'wade'])]), () => [1, .985, .98]),
  trikot: () => { const g = grau('#3f7f5a'), h = grau('#f5f7e9'); return faerbe(haengen(netz(trikot, [-.31, .88, -.15], [.31, 1.49, .16], .0105), ['becken', 'bauch', 'brust', ...beide(['oberarm'])]), (x, y) => { const a = Math.abs(x), l = (a - .16) * .33 + (1.385 - y) * .944, s = a > .19 && y > 1.18 ? Math.min(1, Math.max(0, (l - .135) / .008)) : 0; return g.map((q, i) => q + (h[i] - q) * s); }); },
  shorts: () => { const g = grau('#2f3527'), h = grau('#f5f7e9'); return faerbe(haengen(schmal(netz(shorts, [-.22, .56, -.14], [.22, 1.08, .14], .0105)), ['becken', ...beide(['oberschenkel'])]), (x, y, z) => { const a = Math.abs(x), s = a > .13 && y < .9 ? Math.min(1, Math.max(0, (.026 - Math.abs(z - .004)) / .009)) : 0; return g.map((q, i) => q + (h[i] - q) * s); }); },
  socken: () => faerbe(haengen(netz(socken, [-.16, .03, -.07], [.16, .23, .05], .0095), beide(['wade', 'fuss'])), () => [1, 1, 1]),
  baender: () => faerbe(haengen(netz(baender, [-.39, .87, -.05], [.39, 1.01, .06], .0095), beide(['unterarm'])), () => [1, 1, 1]),
});
function schmal(g) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (p.getY(i) - .895) / .035)), q = 1 - .13 * t; p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); } return g; } // Hosenbund liegt sicher unter dem Pullover
const haarForm = (n) => form('haar' + n, () => faerbe(haengen(netz(imKopf(HAAR[n]), [-.14, 1.33, -.17], [.14, 1.86, .15], .0078), n === 'lang' ? ['kopf', 'hals'] : ['kopf']), (x, y, z) => { const q = .82 + .22 * Math.sin(Math.atan2(x, z) * 24 + y * 38) + Math.max(0, y - 1.7) * .9; return [q, q, q]; }));
const G = { auge: new THREE.SphereGeometry(.0182, 28, 20), lid: new THREE.SphereGeometry(.0194, 28, 12, 0, Math.PI * 2, 0, Math.PI * .5), braue: new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.016, -.0015, -.001), new THREE.Vector3(.002, .0065, .003), new THREE.Vector3(.018, -.005, -.009)), 12, .0036, 7) };
let _iris, _strick; const iris = () => (_iris ||= leinwand(256, 128, (g) => { g.fillStyle = '#f6f1ea'; g.fillRect(0, 0, 256, 128); const v = g.createRadialGradient(128, 64, 3, 128, 64, 21); v.addColorStop(0, '#0c0806'); v.addColorStop(.42, '#120c08'); v.addColorStop(.5, '#7a5230'); v.addColorStop(.85, '#54361f'); v.addColorStop(1, '#2a1a10'); g.fillStyle = v; g.beginPath(); g.ellipse(128, 64, 15, 21, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(123, 55, 3.4, 4.6, 0, 0, 7); g.fill(); }));
const strick = () => (_strick ||= (() => { const t = leinwand(128, 128, (g) => { g.fillStyle = '#555'; g.fillRect(0, 0, 128, 128); g.lineCap = 'round'; g.lineWidth = 7; for (let x = 0; x < 8; x++) for (let y = -1; y < 9; y++) { g.strokeStyle = '#d8d8d8'; g.beginPath(); g.moveTo(x * 16 + 3, y * 16); g.lineTo(x * 16 + 8, y * 16 + 11); g.lineTo(x * 16 + 13, y * 16); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.repeat.set(1.7, 1.7); return t; })());

export class Avatar {
  constructor(figur) {
    this.gruppe = new THREE.Group(); const M = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: .8, ...o });
    this.mat = { haut: M({ roughness: .56 }), oben: M({ roughness: .92, bumpMap: strick(), bumpScale: .7 }), hose: M({ roughness: .85 }), schuh: M({ color: '#5a3a26', roughness: .5 }), sohle: M({ color: '#e9dfcc', roughness: .8 }), haar: M({ roughness: .5 }), auge: new THREE.MeshStandardMaterial({ map: iris(), roughness: .12 }), lid: new THREE.MeshStandardMaterial({ roughness: .56 }), braue: new THREE.MeshStandardMaterial({ roughness: .7 }) };
    const k = this.kn = {}; for (const n of NAMENK) { const b = k[n] = new THREE.Bone(), [e, p] = KN[n], q = e ? KN[e][1] : [0, 0, 0]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); (e ? k[e] : this.gruppe).add(b); }
    this.gruppe.updateMatrixWorld(true); this.skelett = new THREE.Skeleton(NAMENK.map((n) => k[n]));
    this.saetze = {}; this.dots = {}; this.lider = []; this.augen = [];
    const sch = new THREE.Mesh(new THREE.PlaneGeometry(1.05, .95).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glanz(), color: '#1c0d04', transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); sch.position.y = .026; sch.renderOrder = 2; this.gruppe.add(sch); this.schatten = sch;
    this.uebung = null; this.runde = 0; this.lauf = 0; this.eile = 1; this.phase = 0; this.s = 0; this.zeit = Math.random() * 9; this.setze(figur);
  }
  // Körper je nach Art: Mensch, Trainer in Sportkleidung (sport) oder Dot-Figur (dots.js). Gebaut wird erst, was gebraucht wird.
  baue(art) {
    if (this.saetze[art]) return; const liste = this.saetze[art] = [], k = this.kn, M = (n, o) => (this.mat[n] ||= new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: .8, ...o }));
    const teil = (g, m) => { const n = new THREE.SkinnedMesh(g, this.mat[m]); n.bind(this.skelett, new THREE.Matrix4()); n.frustumCulled = false; this.gruppe.add(n); liste.push(n); return n; }, amKopf = (g, m, ...p) => { const n = new THREE.Mesh(g, m); n.position.set(...p); k.kopf.add(n); liste.push(n); return n; }, ko = (x, y, z) => [x * S, (y - KY) * S + KY - KN.kopf[1][1], z * S];
    if (istDot(art)) { const d = this.dots[art] = new Dot(art); this.gruppe.add(d.gruppe); liste.push(d.gruppe); this.augen.push(...d.augen); return; }
    teil(form('haut', FORM.haut), 'haut'); for (const h of form('hand', FORM.hand)) teil(h, 'haut');
    if (art === 'sport') {
      M('sport', { roughness: .72 }); M('weiss', { color: '#f5f7e9', roughness: .85 }); this.mat.schuh.color.set('#f1efe2'); this.mat.sohle.color.set('#3f7f5a');
      teil(form('arme', FORM.arme), 'haut'); teil(form('beine', FORM.beine), 'haut'); teil(form('trikot', FORM.trikot), 'sport'); teil(form('shorts', FORM.shorts), 'sport'); teil(form('socken', FORM.socken), 'weiss'); teil(form('baender', FORM.baender), 'weiss');
      this.mat.zug = new THREE.MeshStandardMaterial({ map: leinwand(512, 128, (g) => { g.fillStyle = '#f5f7e9'; g.font = `118px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('callidus', 256, 60); }), transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 });
      const z = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .048, 20, 1, true, -.48, .96), this.mat.zug); z.position.set(0, 1.335 - KN.brust[1][1], -.066); k.brust.add(z); liste.push(z);
    } else { teil(form('pulli', FORM.pulli), 'oben'); teil(form('hose', FORM.hose), 'hose'); }
    teil(form('schuh', FORM.schuh), 'schuh'); teil(form('sohle', FORM.sohle), 'sohle'); (this.frisuren ||= []).push(teil(haarForm('kurz'), 'haar'));
    for (const s of [-1, 1]) {
      const a = amKopf(G.auge, this.mat.auge, ...ko(s * .031, 1.605, .0708)); a.rotation.y = -Math.PI / 2 + s * .05; this.lider.push(amKopf(G.lid, this.mat.lid, ...a.position.toArray()));
      const b = amKopf(G.braue, this.mat.braue, ...ko(s * .033, 1.6315, .0885)); b.scale.x = s; b.rotation.y = s * .12; this.mat.braue.side = THREE.DoubleSide;
    }
  }
  blinzle() { const bl = this.zeit % 3.7, zu = bl < .16 ? Math.sin(bl / .16 * Math.PI) : 0; for (const l of this.lider) l.rotation.x = -.4 + zu * 1.5; for (const a of this.augen) a.scale.y = 1 - zu * .92; }
  setze(f) {
    f = { ...STANDARD, ...f }; if (!HAAR[f.frisur]) f.frisur = 'kurz'; if (f.art === 'neutral') f.art = 'dot'; if (!istDot(f.art) && f.art !== 'sport') f.art = 'mensch'; this.figur = f; this.baue(f.art); for (const [a, l] of Object.entries(this.saetze)) for (const n of l) n.visible = a === f.art; for (const h of this.frisuren || []) h.geometry = haarForm(f.frisur); const m = this.mat; this.dot = this.dots[f.art] || null; this.dot?.faerbe(f.oben); this.halteHanteln(); m.haut.color.set(f.haut); m.lid.color.set(f.haut).multiplyScalar(.93); m.oben.color.set(f.oben); m.hose.color.set(f.hose); m.haar.color.set(f.haar); m.braue.color.set(f.haar).multiplyScalar(.75);
  }
  /* Übungen: Haltung setzen, dann das Becken so verschieben, dass der Standfuß genau am Platz bleibt */
  mach(nr) { if (!UEBUNGEN[nr] && !istAtem(nr)) return; this.uebung = nr; this.runde = 0; this.lauf = 0; this.schatten.visible = true; const ha = !!UEBUNGEN[nr]?.hantel; if (ha) this.nimmHanteln(); if (this.hanteln) for (const h of this.hanteln) h.visible = ha; }
  lass() { this.uebung = null; if (this.hanteln) for (const h of this.hanteln) h.visible = false; for (const n of NAMENK) if (/bein|schenkel|arm|wade|fuss|hand/.test(n)) this.kn[n].rotation.y = 0; }
  halteHanteln() { this.hanteln?.forEach((h, i) => { const q = i ? 1 : -1; if (this.dot) { this.dot.haende[i].add(h); h.position.set(0, 0, 0); } else { this.kn[i ? 'handR' : 'handL'].add(h); h.position.set(q * .018, -.075, .004); } }); }
  nimmHanteln() {
    if (this.hanteln) return; const m = new THREE.MeshStandardMaterial({ color: '#2f3a3c', roughness: .45, metalness: .3 }), g = new THREE.MeshStandardMaterial({ color: '#c9a15a', roughness: .35, metalness: .7 });
    this.hanteln = [-1, 1].map(() => { const h = new THREE.Group(), st = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, .2, 12).rotateX(Math.PI / 2), g); h.add(st); for (const e of [-1, 1]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(.043, .043, .055, 20).rotateX(Math.PI / 2), m); k.position.z = e * .085; h.add(k); } return h; }); this.halteHanteln();
  }
  turne(dt, an) {
    const u = UEBUNGEN[this.uebung], k = this.kn; this.s = 0; if (u) { this.lauf += dt * this.eile / u.dauer; while (this.lauf >= 1) { this.lauf--; this.runde++; } }
    const h = u ? u.pose(this.lauf, this.runde) : haltung(this.uebung, Math.max(0, Date.now() / 1000 - (this.takt0 || 0))); for (const n of NAMENK) if (!n.startsWith('fuss')) { const w = h[n] || (n === 'hand' ? [0] : [0, 0, 0]); an(n, w[0] || 0, w[1] || 0, w[2] || 0); }
    const stand = h.stand || ['L', 'R'], z = new THREE.Vector3(), so = { x: 0, y: 0, z: 0 }; for (const [n, q] of [['L', -1], ['R', 1]]) { const r = k['fuss' + n].rotation, flach = -(k.becken.rotation.x + k['oberschenkel' + n].rotation.x + k['wade' + n].rotation.x); if (stand.includes(n)) { r.x = flach + (h.zeh || 0); r.z = -k['oberschenkel' + n].rotation.z; } else an('fuss' + n, h['fuss' + n]?.[0] || 0); void q; }
    this.gruppe.updateMatrixWorld(true); for (const n of stand) { const g = KN['fuss' + n][1]; this.gruppe.worldToLocal(k['fuss' + n].getWorldPosition(z)); so.x += (g[0] - z.x) / stand.length; so.y += (g[1] - z.y) / stand.length; so.z += (g[2] - z.z) / stand.length; }
    const zeh = h.zeh ? .125 * Math.sin(h.zeh) : 0; k.becken.position.x += so.x; k.becken.position.y += so.y + zeh + (h.hoch || 0); k.becken.position.z += so.z; this.versetzt = true;
    if (h.tipp) { const w = k['wade' + h.tipp], f = k['fuss' + h.tipp], y0 = KN['fuss' + h.tipp][1][1]; for (let i = 0; i < 5; i++) { this.gruppe.updateMatrixWorld(true); this.gruppe.worldToLocal(f.localToWorld(z.set(0, .012 - y0, .13))); w.rotation.x = Math.max(.02, Math.min(2.2, w.rotation.x - (z.y - .012 - h.heb) * 2)); } } // hintere Fußspitze auf den Boden setzen
    this.blinzle();
  }
  /* Namensschild über dem Kopf und Sprechblase mit Emoji oder kurzem Satz */
  nenne(name) {
    name = String(name || '').trim().slice(0, 16); if (name === this.name) return; this.name = name; if (this.schild) { this.gruppe.remove(this.schild); this.schild.material.map.dispose(); this.schild.material.dispose(); this.schild = null; } if (!name) return;
    const t = leinwand(512, 112, (g) => { g.font = `650 56px ${SANS}`; const w = Math.min(496, g.measureText(name).width + 60); g.fillStyle = 'rgba(46,52,32,.82)'; g.beginPath(); g.roundRect(256 - w / 2, 12, w, 88, 26); g.fill(); g.fillStyle = '#fff3dc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 256, 58, 460); });
    this.schild = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); this.schild.scale.set(1.05, .23, 1); this.schild.position.y = 2.02; this.schild.renderOrder = 20; this.gruppe.add(this.schild);
  }
  sage(text, emoji) {
    this.still(); const W = emoji ? 256 : 768, H = emoji ? 256 : 200, t = leinwand(W, H, (g) => { g.textAlign = 'center'; g.textBaseline = 'middle'; if (emoji) { g.font = '176px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.fillText(text, 128, 138); return; } g.font = `600 58px ${SANS}`; const w = Math.min(740, g.measureText(text).width + 80); g.fillStyle = '#fff8ea'; g.beginPath(); g.roundRect(384 - w / 2, 10, w, 128, 40); g.fill(); g.beginPath(); g.moveTo(360, 136); g.lineTo(384, 186); g.lineTo(412, 136); g.fill(); g.fillStyle = '#33231a'; g.fillText(text, 384, 76, 690); });
    this.blase = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); this.blase.userData = { t: 0, w: emoji ? .62 : 1.7, h: emoji ? .62 : 1.7 * H / W, emoji }; this.blase.renderOrder = 21; this.gruppe.add(this.blase);
  }
  still() { if (!this.blase) return; this.gruppe.remove(this.blase); this.blase.material.map.dispose(); this.blase.material.dispose(); this.blase = null; }
  schweb(dt) { // Schild und Blase mitführen, aus der Nähe kleiner
    const m = this.nah = Math.max(.42, Math.min(1, (this.abstand ?? 6) / 5.5)); this.schild?.scale.set(1.05 * m, .23 * m, 1);
    const o0 = this.dot ? this.dot.d.oben : 1.9, oben = this.sitzt ? this.sitzt + (this.dot ? o0 - .12 : 1.02) : o0 + .12 * m; if (this.schild) this.schild.position.y += (oben - this.schild.position.y) * Math.min(1, dt * 8); const b = this.blase; if (!b) return; const d = b.userData; d.t += dt; if (d.t > 4) return this.still();
    const s = Math.min(1, d.t * 5) * (1 + .12 * Math.max(0, 1 - d.t * 3)); b.scale.set(d.w * s * m, d.h * s * m, 1); b.position.y = oben + (this.schild ? .15 * m : 0) + d.h * m / 2 + (d.emoji ? Math.sin(d.t * 3) * .04 : 0); b.material.opacity = Math.min(1, (4 - d.t) * 2.5);
  }
  weg() { this.still(); this.gruppe.parent?.remove(this.gruppe); this.schild?.material.map.dispose(); this.schild?.material.dispose(); for (const d of Object.values(this.dots)) d.weg(); for (const m of Object.values(this.mat)) m.dispose(); this.skelett.dispose(); }
  bewege(dt, tempo, luft) { this.gelenke(dt, tempo, luft); if (!this.dot) return; this.atmung = istAtem(this.uebung) ? takt(this.uebung, Math.max(0, Date.now() / 1000 - (this.takt0 || 0))).w : undefined; this.dot.folge(this, dt); }
  gelenke(dt, tempo, luft) {
    this.schweb(dt);
    this.zeit += dt; const k = this.kn, s = this.s += (Math.min(tempo / 4.6, 1.35) - this.s) * Math.min(1, dt * 9); this.phase += dt * (tempo > .3 ? 2.9 + tempo * .95 : 2);
    const p = this.phase, w = Math.sin(p), at = Math.sin(this.zeit * 1.5), z = 1 - Math.exp(-dt * 13), an = (n, x, y = 0, q = 0) => { const r = k[n].rotation; r.x += (x - r.x) * z; r.y += (y - r.y) * z; r.z += (q - r.z) * z; };
    const seite = [['L', -1, w, p], ['R', 1, -w, p + Math.PI]]; let huefte = KN.becken[1][1] - Math.abs(w) * s * .028 + Math.abs(Math.cos(p)) * s * .012;
    if (this.uebung !== null && !(tempo > .3) && !this.sitzt) { this.turne(dt, an); return; }
    if (this.uebung !== null && tempo > .3) this.lass();
    if (this.versetzt) { const y = Math.min(1, dt * 12); k.becken.position.x -= k.becken.position.x * y; k.becken.position.z -= k.becken.position.z * y; if (Math.abs(k.becken.position.z) + Math.abs(k.becken.position.x) < .002) { k.becken.position.x = k.becken.position.z = 0; this.versetzt = false; } }
    if (this.sitzt) { huefte = this.sitzt; an('becken', -.06); an('bauch', -.04); an('brust', .06 + at * .012); for (const [n, q] of seite) { an('oberschenkel' + n, -1.46, q * .05, q * .06); an('wade' + n, 1.36); an('fuss' + n, .1); an('oberarm' + n, -.42, 0, -q * .2); an('unterarm' + n, -.72, q * -.45); an('hand' + n, .1); } }
    else {
      an('becken', s * .05, w * s * .1, 0); an('bauch', s * .03 + at * .006, -w * s * .07); an('brust', s * .02 + at * .012, -w * s * .12);
      for (const [n, q, sw, ph] of seite) {
        if (luft) { an('oberschenkel' + n, q > 0 ? -.35 : -.85); an('wade' + n, q > 0 ? .7 : 1.2); an('oberarm' + n, -.3, 0, q * .3); an('unterarm' + n, -.6); continue; }
        an('oberschenkel' + n, -sw * s * .56 - s * .04, 0, q * .012); an('wade' + n, Math.max(0, Math.sin(ph + 2.1)) * .95 * s + .04); an('fuss' + n, Math.sin(ph + .5) * .28 * s);
        if (this.winkt && n === 'R') continue;
        an('oberarm' + n, sw * s * .46 + .03, 0, -q * (.235 - s * .05 - at * .008)); an('unterarm' + n, -.16 - s * .55 - Math.max(0, -sw) * s * .2, 0, -q * .05); an('hand' + n, -.05, q * .12, 0);
      }
    }
    if (this.winkt) { an('oberarmR', -.35, 0, 1.25); an('unterarmR', -.25, 0, 1.55 + Math.sin(this.zeit * 4.6) * .28); an('handR', 0, 1.2, Math.sin(this.zeit * 4.6 - .5) * .15); }
    k.becken.position.y += (huefte - k.becken.position.y) * Math.min(1, dt * 16);
    const ruhe = 1 - Math.min(1, s); an('kopf', -.02 - s * .04 + Math.sin(this.zeit * .37) * .035 * ruhe, Math.sin(this.zeit * .43) * .16 * ruhe - w * s * .04, Math.sin(this.zeit * .31) * .025);
    this.blinzle();
  }
}

export const merkeName = (n) => { try { n ? localStorage.setItem('callidus-welt-name', n) : localStorage.removeItem('callidus-welt-name'); } catch { /* privat */ } };
export const ladeName = () => { try { return localStorage.getItem('callidus-welt-name') || ''; } catch { return ''; } };

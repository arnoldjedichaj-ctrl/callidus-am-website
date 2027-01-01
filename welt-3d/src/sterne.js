// Sternhimmel berechnen: Sterne, Sonne, Mond und die hellen Planeten für einen Ort und eine Zeit. Alles im Browser, ohne Abfrage im Netz.
// Planeten: Näherungsformeln der NASA/JPL (Standish, 1800 bis 2050), Mond: vereinfachte Reihe aus dem Astronomical Almanac.
import daten from './stern-daten.json';
const RAD = Math.PI / 180, dreh = (g) => ((g % 360) + 360) % 360;
export const STAEDTE = [['Berlin', 52.52, 13.41, 'Europe/Berlin'], ['Hamburg', 53.55, 9.99, 'Europe/Berlin'], ['Köln', 50.94, 6.96, 'Europe/Berlin'], ['München', 48.14, 11.58, 'Europe/Berlin'], ['Wien', 48.21, 16.37, 'Europe/Vienna'], ['Zürich', 47.38, 8.54, 'Europe/Zurich'], ['Palma', 39.57, 2.65, 'Europe/Madrid'], ['Reykjavík', 64.15, -21.94, 'Atlantic/Reykjavik'], ['New York', 40.71, -74.01, 'America/New_York'], ['Panama-Stadt', 8.98, -79.52, 'America/Panama'], ['Kapstadt', -33.92, 18.42, 'Africa/Johannesburg'], ['Kuala Lumpur', 3.14, 101.69, 'Asia/Kuala_Lumpur'], ['Tokio', 35.68, 139.69, 'Asia/Tokyo'], ['Sydney', -33.87, 151.21, 'Australia/Sydney']];
export const HIMMEL = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'], richtung = (az) => HIMMEL[Math.round(dreh(az) / 45) % 8];
let stadt = 0; try { stadt = Math.max(0, STAEDTE.findIndex((s) => s[0] === localStorage.getItem('callidus-welt-sternort'))); } catch { /* privat */ }
export const ort = () => STAEDTE[stadt]; export function waehleOrt(n) { stadt = Math.max(0, STAEDTE.findIndex((s) => s[0] === n)); try { localStorage.setItem('callidus-welt-sternort', ort()[0]); } catch { /* privat */ } }

const P = { // Halbachse, Exzentrizität, Neigung, mittlere Länge, Perihel, Knoten; jeweils mit Änderung je Jahrhundert
  Merkur: [.38709927, 3.7e-7, .20563593, 1.906e-5, 7.00497902, -.00594749, 252.2503235, 149472.67411175, 77.45779628, .16047689, 48.33076593, -.12534081],
  Venus: [.72333566, 3.9e-6, .00677672, -4.107e-5, 3.39467605, -.0007889, 181.9790995, 58517.81538729, 131.60246718, .00268329, 76.67984255, -.27769418],
  Erde: [1.00000261, 5.62e-6, .01671123, -4.392e-5, -.00001531, -.01294668, 100.46457166, 35999.37244981, 102.93768193, .32327364, 0, 0],
  Mars: [1.52371034, 1.847e-5, .0933941, 7.882e-5, 1.84969142, -.00813131, -4.55343205, 19140.30268499, -23.94362959, .44441088, 49.55953891, -.29257343],
  Jupiter: [5.202887, -1.1607e-4, .04838624, -1.3253e-4, 1.30439695, -.00183714, 34.39644051, 3034.74612775, 14.72847983, .21252668, 100.47390909, .20469106],
  Saturn: [9.53667594, -.0012506, .05386179, -5.0991e-4, 2.48599187, .00193609, 49.95424423, 1222.49362201, 92.59887831, -.41897216, 113.66242448, -.28867794],
};
export const PLANETEN = [['Merkur', '#d9c9b4', 'ist der sonnennächste Planet und immer nur kurz in der Dämmerung zu sehen.'], ['Venus', '#fff6dc', 'ist nach dem Mond das hellste Licht am Nachthimmel.'], ['Mars', '#ff9a6a', 'leuchtet rötlich, weil sein Boden voller Rost ist.'], ['Jupiter', '#ffe9c4', 'ist der größte Planet. Schon ein Fernglas zeigt vier seiner Monde.'], ['Saturn', '#f2dca4', 'hat die berühmten Ringe. Dafür braucht man ein Fernrohr.']];
function bahn(n, T) { // Ort um die Sonne, Ekliptik J2000
  const q = P[n], [a, e, I, L, w, O] = [0, 2, 4, 6, 8, 10].map((i) => q[i] + q[i + 1] * T), M = dreh(L - w) * RAD; let E = M; for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), o = (w - O) * RAD, k = O * RAD, i = I * RAD, c = Math.cos, s = Math.sin;
  return [(c(o) * c(k) - s(o) * s(k) * c(i)) * x + (-s(o) * c(k) - c(o) * s(k) * c(i)) * y, (c(o) * s(k) + s(o) * c(k) * c(i)) * x + (-s(o) * s(k) + c(o) * c(k) * c(i)) * y, s(o) * s(i) * x + c(o) * s(i) * y];
}
const EPS = 23.43928 * RAD, aequator = ([x, y, z]) => { const Y = y * Math.cos(EPS) - z * Math.sin(EPS), Z = y * Math.sin(EPS) + z * Math.cos(EPS); return [dreh(Math.atan2(Y, x) / RAD), Math.atan2(Z, Math.hypot(x, Y)) / RAD]; };
export function koerper(t) { // Rektaszension und Deklination in Grad
  const T = (t / 864e5 + 2440587.5 - 2451545) / 36525, e = bahn('Erde', T), o = {}; for (const [n] of PLANETEN) { const p = bahn(n, T); o[n] = aequator(p.map((v, i) => v - e[i])); } o.Sonne = aequator(e.map((v) => -v));
  const s = (a, b) => Math.sin((a + b * T) * RAD), c = (a, b) => Math.cos((a + b * T) * RAD);
  const l = 218.32 + 481267.881 * T + 6.29 * s(135, 477198.87) - 1.27 * s(259.3, -413335.36) + .66 * s(235.7, 890534.22) + .21 * s(269.9, 954397.74) - .19 * s(357.5, 35999.05) - .11 * s(186.5, 966404.03) - 1.397 * T, b = 5.13 * s(93.3, 483202.02) + .28 * s(228.2, 960400.89) - .28 * s(318.3, 6003.15) - .17 * s(217.6, -407332.21);
  o.Mond = aequator([Math.cos(b * RAD) * Math.cos(l * RAD), Math.cos(b * RAD) * Math.sin(l * RAD), Math.sin(b * RAD)]); o.parallaxe = .9508 + .0518 * c(135, 477198.87) + .0095 * c(259.3, -413335.36) + .0078 * c(235.7, 890534.22);
  const la = Math.atan2(-e[1], -e[0]) / RAD; o.alter = dreh(l - la); o.hell = (1 - Math.cos(o.alter * RAD) * Math.cos(b * RAD)) / 2; return o;
}
const sternzeit = (t, lon) => dreh(280.46061837 + 360.98564736629 * (t / 864e5 + 2440587.5 - 2451545) + lon - 1.28 * (t / 864e5 - 10957.5) / 36525); // letzte Zahl: Kreiselbewegung der Erde seit 2000, damit J2000-Orte passen
export function blick(t, lat, lon) { // liefert Umrechnung (RA, Dek) nach [Azimut ab Norden, Höhe]
  const st = sternzeit(t, lon), sp = Math.sin(lat * RAD), cp = Math.cos(lat * RAD);
  return (ra, dek) => { const h = (st - ra) * RAD, d = dek * RAD, sa = sp * Math.sin(d) + cp * Math.cos(d) * Math.cos(h); return [dreh(Math.atan2(-Math.cos(d) * Math.sin(h), Math.sin(d) * cp - Math.cos(d) * Math.cos(h) * sp) / RAD), Math.asin(Math.max(-1, Math.min(1, sa))) / RAD]; };
}
export const vektor = ([az, h]) => [-Math.sin(az * RAD) * Math.cos(h * RAD), Math.sin(h * RAD), Math.cos(az * RAD) * Math.cos(h * RAD)]; // Süden = -z, Westen = +x
export function himmel(t, [, lat, lon] = ort()) {
  const um = blick(t, lat, lon), k = koerper(t), o = { t, mond: um(...k.Mond), sonne: um(...k.Sonne), alter: k.alter, hell: k.hell, planeten: PLANETEN.map(([n, farbe, text]) => ({ n, farbe, text, o: um(...k[n]) })), um }; o.mond[1] -= k.parallaxe * Math.cos(o.mond[1] * RAD); return o;
}
export const phase = (a) => (a < 8 || a > 352 ? 'Neumond' : a < 82 ? 'Zunehmende Mondsichel' : a < 98 ? 'Halbmond, zunehmend' : a < 172 ? 'Zunehmender Mond' : a < 188 ? 'Vollmond' : a < 262 ? 'Abnehmender Mond' : a < 278 ? 'Halbmond, abnehmend' : 'Abnehmende Mondsichel');
export const uhr = (t, zone = ort()[3]) => new Date(t).toLocaleTimeString('de-DE', { timeZone: zone, hour: '2-digit', minute: '2-digit' });
export function nacht(jetzt = Date.now(), o = ort()) { // Sonnenuntergang und Sonnenaufgang der laufenden oder nächsten Nacht
  const h = (t) => blick(t, o[1], o[2])(...koerper(t).Sonne)[1], M = 6e5; let a = Math.floor(jetzt / M) * M, b; const dunkel = h(a) < -.8;
  if (dunkel) { b = a; for (let i = 0; i < 144 && h(a) < -.8; i++) a -= M; } else { for (let i = 0; i < 144 && h(a) >= -.8; i++) a += M; b = a + M; } for (let i = 0; i < 144 && h(b) < -.8; i++) b += M;
  return { von: a, bis: b, dunkel: h(jetzt) < -6, gut: dunkel && h(jetzt) < -6 ? jetzt : Math.min(a + 72e5, (a + b) / 2) };
}
export function heute(n = nacht(), o = ort()) { // wann steht was am besten?
  const l = {}; for (let t = n.von; t <= n.bis; t += 9e5) { const s = himmel(t, o); if (s.sonne[1] > -5) continue; for (const p of [...s.planeten, { n: 'Mond', o: s.mond }]) if (!l[p.n] || p.o[1] > l[p.n].h) l[p.n] = { t, h: p.o[1], az: p.o[0] }; }
  return ['Mond', ...PLANETEN.map((p) => p[0])].map((name) => ({ name, ...(l[name] || { h: -90 }) })).map((x) => ({ ...x, da: x.h > 7 }));
}
// Drehung der beleuchteten Mondseite: Winkel zur Sonne, 0 = rechts, 90° = oben
export function mondwinkel([a1, h1], [a2, h2]) { const d = (a2 - a1) * RAD, x = Math.sin(d) * Math.cos(h2 * RAD), y = Math.sin(h2 * RAD) * Math.cos(h1 * RAD) - Math.cos(h2 * RAD) * Math.sin(h1 * RAD) * Math.cos(d); return Math.atan2(y, x); }
export function malMond(q, x, y, r, alter, winkel) {
  q.save(); q.translate(x, y); q.rotate(-winkel); q.fillStyle = '#2b303a'; q.beginPath(); q.arc(0, 0, r, 0, 7); q.fill(); const c = Math.cos(alter * RAD); q.fillStyle = '#f6f0dc'; q.beginPath(); q.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); q.ellipse(0, 0, Math.abs(c) * r, r, 0, Math.PI / 2, -Math.PI / 2, c > 0); q.fill();
  if (r > 7) { q.beginPath(); q.arc(0, 0, r, 0, 7); q.clip(); q.rotate(winkel); q.fillStyle = 'rgba(120,120,130,.28)'; for (const [a, b, s] of [[-.35, -.35, .3], [.1, -.45, .2], [.38, -.2, .2], [.45, .12, .17], [-.5, .1, .28], [-.2, .35, .16]]) { q.beginPath(); q.ellipse(a * r, b * r, s * r, s * r * .8, .4, 0, 7); q.fill(); } } q.restore();
}
export const sternfarbe = (bv) => (bv < 0 ? '#b9d0ff' : bv < .4 ? '#e6eeff' : bv < .8 ? '#fffaf0' : bv < 1.3 ? '#ffe0b0' : '#ffc08a');
export { daten };

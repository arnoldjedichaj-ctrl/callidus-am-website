// Fünf Räume zum Entdecken: Globusraum, Körperraum, Sternwarte, Atemgarten und Gewächshaus. Sie stehen für sich, der Weg führt durch Tore.
// Die Vollansichten laufen im eigenen Rahmen (weltkugel-sauber und koerper-atlas), solange pausiert die Welt.
import * as THREE from 'three';
import * as W from './welt.js';
import { sternwarte, atemgarten } from './himmelsraeume.js';
import { gewaechshaus } from './gewaechshaus.js';
import { leinwand, bildTextur, F, SERIF, SANS } from './bau.js';
import { infopoint } from './infopoint.js';

export const NEBEN = [[0, 120], [120, 120], [0, 180], [120, 180], [-120, 120]]; // Mittelpunkte, Orte Nummer 18 bis 22; 120 = HX in welt.js (hier beim Laden noch nicht verfügbar)
const KUGEL = `${import.meta.env.BASE_URL}globus/`, ATLAS = '/welt-atlas/', BILDER = '/assets/welt/', DATEN = `${import.meta.env.BASE_URL}daten/`;
const VOLL = import.meta.env.DEV; // Körper-Atlas nur zu Hause: Texte fachlich ungeprüft
const ART = [
  ['Globusraum', F.blau, { wand: '#8fa9b8', boden: 'dielen:#b89272', teppich: '#2f4f68', fenster: 2 }, globus, 'Die Erde mit Tag und Nacht, Raumstation, Erdbeben und Weltzeit'],
  ['Körperraum', F.koralle, { wand: '#dcc4ae', boden: 'dielen:#cfae8c', teppich: '#7f3f38', fenster: 0 }, koerper, 'Skelett, Organe und Muskeln als drehende 3D-Modelle'],
  ['Sternwarte', '#a9c4ff', { wand: '#4a5578', boden: 'dielen:#9c7a5e', teppich: '#2d3a66', fenster: 2, offen: true, ein: [-1.9, 2.6], tor: ['Sternenhalle', 0, F.gold] }, sternwarte((...a) => oeffne(...a)), 'Der echte Himmel heute Nacht mit Planeten, Mond und Sternbildern'],
  ['Atemgarten', '#ffb3a6', { holz: 'putz:#838961', wand: '#e9ecd5', boden: 'gruen:#a3aa9a', teppich: '#838961', fenster: 2, offen: true, info: [[-4, 3.2], [-3.5, 3], [-4.5, 3.5]], ein: [-2.7, 3.9], blick: Math.PI - .3 }, atemgarten, 'Neun Atemübungen zum Mitmachen: ruhig, mit Bewegung oder anstrengend'],
  ['Gewächshaus', '#a9cf7a', { holz: 'putz:#838961', wand: '#eef0dc', boden: 'dielen:#c3aa88', teppich: '#838961', fenster: 2, offen: true, grund: .66, ein: [.35, 3.4], tor: ['Küche', 14, F.gold] }, gewaechshaus, 'Deine eigene Pflanze wächst mit jeder erledigten Tagesaufgabe'],
];
export function plan(b) {
  b.neben = ART.map(([name, farbe, art, einrichten, was], i) => { const r = b.rahmen(...NEBEN[i]); Object.assign(r, { farbe, art, name }); const o = { name, neben: true, x: r.x, z: r.z, r: 5, farbe, eingang: r.welt(art.ein?.[0] || 0, 0, art.ein?.[1] || 3.2), blick: art.blick || Math.PI, was }; b.orte.push(o); return { r, einrichten, o }; });
}
export const schritte = (b) => b.neben.map(({ r, einrichten, o }) => () => {
  b.stueck = r.name; W.raum(r, r.art); const z = W.TIEF / 2;
  r.kiste('holz:#7b5a3f', 6.7, 3.7, .1, 0, 0, z + .02); for (let i = -3; i <= 3; i++) r.kiste('holz:#6a4b34', .05, 3.6, .04, i * .92, 0, z - .05); W.rahmenHolz(r, z - .17, 3.2, 2, 1.5, .4); r.sperre(11, 5, .3, 0, 0, z, { wand: true });
  W.tor(b, r.x + 4.1, r.z + 5.05, Math.PI + .35, ...(r.art.tor || ['Gartenhaus', 9, F.mint])); einrichten(b, r, o); infopoint(b, r, o, r.art.info); const g = b.grund; b.grund = r.art.grund || g; b.fertig(r.name); b.grund = g;
});

/* ---------- Vollansicht ---------- */
export function oeffne(b, pfad, titel) {
  const k = document.querySelector('#entdecker'), f = document.createElement('iframe'); f.src = pfad; f.title = titel; f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture';
  k.querySelector('b').textContent = titel; k.append(f); k.hidden = false; b.pause = true; f.focus();
  const zu = () => { f.remove(); k.hidden = true; b.pause = false; document.activeElement?.blur(); }; k.querySelector('button').onclick = zu;
}

/* ---------- Globusraum ---------- */
const RAD = Math.PI / 180, R = 1.3, aufKugel = (lat, lon, r) => { const p = (lon + 180) * RAD, t = lat * RAD; return new THREE.Vector3(-Math.cos(p) * Math.cos(t), Math.sin(t), Math.sin(p) * Math.cos(t)).multiplyScalar(r); };
const sternzeit = (t) => (280.46061837 + 360.98564736629 * (t / 86400000 + 2440587.5 - 2451545)) % 360, rund = (g) => ((g + 540) % 360 + 360) % 360 - 180;
function sonne(t) { const n = t / 86400000 + 2440587.5 - 2451545, g = (357.528 + .9856003 * n) * RAD, l = (280.46 + .9856474 * n + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, e = 23.439 * RAD; return aufKugel(Math.asin(Math.sin(e) * Math.sin(l)) / RAD, rund(Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / RAD - sternzeit(t)), 1); }
const uhr = (zone) => new Date().toLocaleTimeString('de-DE', { timeZone: zone, hour: '2-digit', minute: '2-digit' });
function globus(b, r, ort) {
  const auf = () => oeffne(b, KUGEL, 'Die Welt, jetzt'), y = 2.02, z = -.9; W.sockel(r, 0, z, r.farbe); W.teppich(r, 0, z, 4.2, r.art.teppich);
  // Gestell: Fuß, Halbbogen, Achse
  r.zylinder('holz:#78563c', .16, .3, .3, 0, .25, z, 32); r.reif('gold', R + .16, .035, 0, y, z, 0, 0); for (const s of [-1, 1]) r.zylinder('gold', .03, .03, .16, 0, s > 0 ? y + R : y - R - .16, z, 12);
  const g = new THREE.Group(), tag = bildTextur(BILDER + 'tag.jpg'), nacht = bildTextur(BILDER + 'nacht.jpg'), so = { value: sonne(Date.now()) };
  g.add(new THREE.Mesh(new THREE.SphereGeometry(R, 72, 48), new THREE.ShaderMaterial({ uniforms: { t: { value: tag }, n: { value: nacht }, so }, vertexShader: 'varying vec2 u;varying vec3 p,v,w;void main(){u=uv;p=normalize(position);vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);w=normalize(normalMatrix*normal);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec2 u;varying vec3 p,v,w;uniform sampler2D t,n;uniform vec3 so;void main(){float h=smoothstep(-.12,.2,dot(normalize(p),so));vec3 c=mix(texture2D(n,u).rgb*1.5+texture2D(t,u).rgb*.12,texture2D(t,u).rgb*1.25,h);c+=vec3(.25,.5,.9)*pow(1.-max(0.,dot(normalize(w),normalize(v))),3.)*.7;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })));
  const iss = new THREE.Mesh(new THREE.SphereGeometry(.035, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffffff' })), beben = new THREE.Group(); iss.visible = false; g.add(iss, beben); r.haenge(g, 0, y, z, -1.75); b.tippbar.push({ o: g.children[0], auf });
  r.lampe(0, 3.1, z + 1.6, 1.4, '#cfe4ff', 0); r.rund(R + .1, 3, 0, 0, z); r.ding(0, 1.6, z, 'Weltkugel öffnen', auf, 3.6);
  // Tafel an der Wand: was gerade los ist
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 800; const q = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  let bahn = [], liste = null, wetter = {}, stand = 0, vom = 0, fehler = false;
  const wo = () => { const t = Date.now(), i = bahn.findIndex((p) => p[0] > t); if (i < 1) return null; const a = bahn[i - 1], c = bahn[i], k = (t - a[0]) / (c[0] - a[0]), v = [1, 2, 3].map((j) => { const d = (c[0] - a[0]) / 1000, h = k * k * k, m = k * k; return (2 * h - 3 * m + 1) * a[j] + (h - 2 * m + k) * d * a[j + 3] + (-2 * h + 3 * m) * c[j] + (h - m) * d * c[j + 3]; }), l = Math.hypot(...v); return { lat: Math.asin(v[2] / l) / RAD, lon: rund(Math.atan2(v[1], v[0]) / RAD - sternzeit(t)) }; };
  const mal = () => {
    q.fillStyle = '#14303f'; q.fillRect(0, 0, 1200, 800); q.fillStyle = '#ffe9c0'; q.font = `74px ${SERIF}`; q.fillText('Gerade jetzt', 60, 110);
    [['Berlin', 'Europe/Berlin', 'EDDB'], ['New York', 'America/New_York', 'KJFK'], ['Tokio', 'Asia/Tokyo', 'RJTT'], ['Sydney', 'Australia/Sydney', 'YSSY']].forEach(([n, zo, st], i) => { q.fillStyle = '#fff'; q.font = `600 62px ${SANS}`; q.fillText(uhr(zo), 60 + i * 280, 230); q.fillStyle = '#a9c9d8'; q.font = `34px ${SANS}`; q.fillText(wetter[st] === undefined ? n : `${n}, ${Math.round(wetter[st]) || 0} °C`, 60 + i * 280, 280, 265); });
    const p = wo(), stark = liste && [...liste].sort((a, c) => c.mag - a.mag)[0], grad = (n, a, c) => `${Math.abs(Math.round(n))}° ${n < 0 ? c : a}`, zeile = (h, t, y0) => { q.fillStyle = '#a9c9d8'; q.font = `34px ${SANS}`; q.fillText(h, 60, y0); q.fillStyle = '#fff'; q.font = `600 44px ${SANS}`; q.fillText(t, 60, y0 + 58, 1080); };
    zeile('Raumstation ISS fliegt über', p ? `${grad(p.lat, 'Nord', 'Süd')}, ${grad(p.lon, 'Ost', 'West')}` : fehler ? 'Gerade nicht erreichbar' : 'Wird geladen …', 380);
    zeile('Stärkstes Erdbeben der letzten 24 Stunden', stark ? `${stark.mag.toLocaleString('de-DE', { maximumFractionDigits: 1 })} · ${stark.ort}` : liste ? 'Keins gemeldet' : fehler ? 'Gerade nicht erreichbar' : 'Wird geladen …', 510);
    q.fillStyle = '#a9c9d8'; q.font = `28px ${SANS}`; q.fillText('Rote Punkte auf der Kugel: Erdbeben. Weißer Punkt: Raumstation.', 60, 690); q.fillText(`Quellen: NASA, U.S. Geological Survey, NOAA. Erdbilder: NASA Earth Observatory.${vom ? ` Stand: ${new Date(vom).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr.` : ''}`, 60, 735, 1080); tex.needsUpdate = true;
    if (p) { iss.position.copy(aufKugel(p.lat, p.lon, R * 1.07)); iss.visible = true; } so.value.copy(sonne(Date.now()));
  };
  const hol = async () => {
    if (Date.now() - stand < 300000) return; stand = Date.now(); const j = async (n) => { const a = await fetch(`${DATEN}${n}.json`, { signal: AbortSignal.timeout(30000) }); if (!a.ok) throw new Error(n); const d = await a.json(); if (n === 'beben') vom = d.zeit; return d.daten; }, [i, e, w] = await Promise.allSettled([j('iss'), j('beben'), j('wetter')]); if (w.value) wetter = Object.fromEntries(w.value.filter((s) => Date.now() - s.zeit < 6 * 36e5).map((s) => [s.id, s.temp])); fehler = i.status !== 'fulfilled' || e.status !== 'fulfilled'; if (fehler) stand = Date.now() - 240000;
    if (i.value) bahn = i.value; if (e.value) { liste = e.value.filter((x) => Date.now() - x.zeit < 864e5); beben.children.forEach((m) => m.geometry.dispose()); beben.clear(); for (const x of liste) { const m = new THREE.Mesh(new THREE.SphereGeometry(.012 + Math.max(0, x.mag - 2) * .007, 10, 8), rot); m.position.copy(aufKugel(x.lat, x.lon, R * 1.005)); beben.add(m); } } mal();
  }, rot = new THREE.MeshBasicMaterial({ color: '#ff5a3c' });
  mal(); { const [x, zz, a] = W.seite(-1, .5, .12); W.bild(r, tex, 3.9, 2.6, x, 2.35, zz, a); } ort.beim = hol;
  let takt = 0; b.laufend.push((t, dt, kam) => { if (Math.hypot(kam.x - r.x, kam.z - r.z) > 14) return; g.rotation.y += dt * .07; if ((takt += dt) > 5) { takt = 0; hol(); mal(); } });
  W.pult(r, 2.9, 1.9, -.45, 'Weltkugel öffnen', auf); W.sofa(b, r, 6.4, -2.4, -Math.PI / 2 - .39, '#3f6474', 2.4, '#e3c48f'); W.sessel(b, r, -5.6, -4.3, Math.PI / 3, '#b5673f');
  W.stehlampe(r, -7.6, -5.2, 2.4); W.stehlampe(r, 7.9, -5.1, 2.4); W.pflanze(r, -4.6, 4.6, 1.3, 2); W.tisch(r, 4.4, -4.6); W.stapel(r, 4.35, .51, -4.6, 3, .4); { const [x, zz, a] = W.seite(1, .42, .3); W.regal(r, x, zz, a, 2.2); }
  for (const [x, zz] of [[-3.4, 2.8], [3.4, 2.8]]) W.haengelampe(r, x, zz, 3.1, 2.4); r.lampe(0, 3.4, 3.6, 1.3, '#ffcf94', 0); r.lampe(-5, 2.8, -2, 1.3, '#ffdcb0', 0); r.lampe(5, 2.8, -2, 1.3, '#ffdcb0', 0);
}

/* ---------- Körperraum ---------- */
async function figur(datei) {
  const a = await fetch(BILDER + datei); if (!a.ok) throw new Error(datei); const d = await a.arrayBuffer(), [n, i] = new Uint32Array(d, 0, 2), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(d, 8, n * 3), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(d, 8 + n * 12, i), 1)); const roh = new Uint8Array(d, 8 + n * 12 + i * 4, n * 4), f = new Float32Array(n * 3), c = new THREE.Color(); for (let k = 0; k < n; k++) { c.setRGB(roh[k * 4] / 255, roh[k * 4 + 1] / 255, roh[k * 4 + 2] / 255, THREE.SRGBColorSpace); f.set([c.r, c.g, c.b], k * 3); } g.setAttribute('color', new THREE.BufferAttribute(f, 3)); g.computeVertexNormals(); return g;
}
function koerper(b, r, ort) {
  const auf = (h) => () => oeffne(b, ATLAS + (h ? '#' + h : ''), 'Körper-Atlas'), z = -.7; W.teppich(r, 0, z, 4.4, r.art.teppich);
  const paare = [['figur-organe.bin', -2.1, 'Skelett und Organe', 'skelett,organe,gefaesse'], ['figur-muskeln.bin', 2.1, 'Muskeln', 'muskeln,skelett']].map(([datei, x, name, h]) => {
    W.sockel(r, x, z, r.farbe); if (VOLL) r.ding(x, 1.5, z, `${name} ansehen`, auf(h), 2.5); r.schrift(name, 2, .3, x, 2.4, z, { fg: '#5a2015', schein: 'rgba(255,240,215,.9)' }); r.lampe(x, 2.6, z + 1.4, 1.2, '#ffe6c8', 0);
    const p = r.haenge(new THREE.Group(), x, .256 + .862, z); return { datei, p };
  });
  let da = false; ort.beim = () => { if (da) return; da = true; Promise.all(paare.map(async ({ datei, p }) => { const m = new THREE.Mesh(await figur(datei), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide })); m.scale.setScalar(.001); p.add(m); })).catch(() => { da = false; }); };
  b.laufend.push((t, dt, kam) => { if (Math.hypot(kam.x - r.x, kam.z - r.z) < 14) for (const { p } of paare) p.rotation.y = Math.sin(t * .22) * .9; });
  if (VOLL) { W.pult(r, -1.5, -3.5, .2, 'Quiz starten', auf('skelett,muskeln,quiz')); W.pult(r, -4.6, -2.4, .5, 'Schlagendes Herz', auf('herz')); W.pult(r, 4.6, -2.4, -.5, 'Reise mit dem Blut', auf('blutreise')); W.pult(r, 1.5, -3.5, -.2, 'Was passiert beim Essen?', auf('verdauung')); }
  const tafel = leinwand(1200, 800, (q) => { q.fillStyle = '#f7ecd6'; q.fillRect(0, 0, 1200, 800); q.fillStyle = '#4a2418'; q.font = `74px ${SERIF}`; q.fillText('Dein Körper in 3D', 60, 115); q.font = `600 42px ${SANS}`; [['#e9dfc7', 'Skelett'], ['#b5473f', 'Muskeln'], ['#d8433c', 'Herz und Gefäße'], ['#d98a5b', 'Organe'], ['#e8c65a', 'Gehirn, Nerven, Augen'], ['#d9a184', 'Haut']].forEach(([f, n], i) => { const x = 90 + (i % 2) * 520, y = 220 + Math.floor(i / 2) * 105; q.fillStyle = f; q.strokeStyle = '#4a2418'; q.lineWidth = 3; q.beginPath(); q.arc(x, y - 14, 22, 0, 7); q.fill(); q.stroke(); q.fillStyle = '#4a2418'; q.fillText(n, x + 46, y); }); q.font = `32px ${SANS}`; q.fillText('Zum Lernen gedacht, ersetzt keinen ärztlichen Rat.', 60, 580); q.font = `26px ${SANS}`; q.fillText('3D-Modelle, verändert: BodyParts3D, © The Database Center for Life Science', 60, 690); q.fillText('licensed under CC Attribution 4.0 International', 60, 728); });
  { const [x, zz, a] = W.seite(-1, .5, .12); W.bild(r, tafel, 3.9, 2.6, x, 2.35, zz, a); } { const [x, zz, a] = W.seite(1, .45, .3); W.regal(r, x, zz, a, 2.4); }
  W.sofa(b, r, 0, -5.4, 0, '#7f3f38', 2.4, '#e3c48f'); W.sessel(b, r, 6.2, -4.2, -Math.PI / 3, '#838961'); W.stehlampe(r, -2.2, -5.7, 2.4); W.stehlampe(r, 7.8, -5.2, 2.2); W.pflanze(r, -4.6, 4.6, 1.3, 1); W.pflanze(r, -8.4, -5.4, 1.6, 2);
  for (const [x, zz] of [[-3.4, 2.8], [3.4, 2.8], [0, -3.8]]) W.haengelampe(r, x, zz, 3.1, 2.4); r.lampe(-6, 2.7, -2, 1.7, '#ffcf94', 0); r.lampe(6, 2.7, -2, 1.7, '#ffcf94', 0); r.lampe(0, 3.4, 3.6, 1.3, '#ffcf94', 0);
}

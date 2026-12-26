// Die Körperwelt in 3D: eine Insel, auf der jede Körperregion ein Tor in ihr Spiel hat.
import {
  BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide,
  Euler, ExtrudeGeometry, Fog, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, PerspectiveCamera, PlaneGeometry,
  Quaternion, RepeatWrapping, RingGeometry, Scene, Shape, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { baueCalli, bewegeCalli, raeumeAuf, umgebung } from './calli3d.js';
import { erregerForm } from './raum.js';
import { zeichneSzene } from './szenen.js';
import { baueBallon, zeichneBallonbild } from './ballonform.js';
import { speiseForm, zeichneTellerbild } from './speisen.js';
import { VORSCHAU } from './vorschau.js';
import { baueRenntor } from './renntor.js';
import { BRUECKE, ENDLOS, FIGUR, GIPFEL, INSELN, RICHTUNG, brueckenhoehe, PLATTEN, RADIUS, RENNTOR, SOCKEL, TORE, TRAMPOLINE, TURM } from '../koerperwelt.js';

import rennbild from '../../../assets/spiel/wattrennen-tafel.webp';

const atem = () => new Promise((weiter) => { setTimeout(weiter, 12); });
const faerbe = (geo, farbe) => {
  const g = geo.index ? geo.toNonIndexed() : geo; const f = new Color(farbe); const n = g.attributes.position.count; const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) { a[i * 3] = f.r; a[i * 3 + 1] = f.g; a[i * 3 + 2] = f.b; }
  g.setAttribute('color', new BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
};
const leinwandbild = (b, h, male) => { const l = Object.assign(document.createElement('canvas'), { width: b, height: h }); male(l.getContext('2d'), l); const t = new CanvasTexture(l); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t; };
const misch = (a, b, t) => new Color(a).lerp(new Color(b), t);
const wuerfel = (saat) => { let s = saat; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

function herzForm() {
  const s = new Shape(); s.moveTo(0, -1.15); s.bezierCurveTo(-0.35, -0.75, -1.25, -0.25, -1.25, 0.45); s.bezierCurveTo(-1.25, 1.1, -0.4, 1.25, 0, 0.6); s.bezierCurveTo(0.4, 1.25, 1.25, 1.1, 1.25, 0.45); s.bezierCurveTo(1.25, -0.25, 0.35, -0.75, 0, -1.15);
  return new ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.28, bevelSegments: 6, curveSegments: 18 }).translate(0, 0, -0.25);
}

// Die Abwehrzelle als kleine Figur mit Gesicht, Händen und Füßen.
export function baueZelle() {
  const g = new Group(); const rumpf = new Group(); g.add(rumpf);
  const haut = new MeshStandardMaterial({ color: '#4fe3b0', emissive: '#0c5a41', roughness: 0.28 }); const dunkel = new MeshBasicMaterial({ color: '#06302f' }); const weiss = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
  const glatt = new IcosahedronGeometry(0.82, 6); glatt.deleteAttribute('uv'); glatt.deleteAttribute('normal'); const kugel = mergeVertices(glatt, 0.001); const p = kugel.attributes.position; const v = new Vector3();
  for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); v.addScaledVector(n, (Math.sin(n.x * 6) * Math.cos(n.y * 5) * Math.sin(n.z * 6 + 1)) * 0.028); p.setXYZ(i, v.x, v.y, v.z); }
  kugel.computeVertexNormals(); const setze = (eltern, geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); eltern.add(m); return m; };
  setze(rumpf, kugel, haut); const huelle = setze(rumpf, kugel, new MeshBasicMaterial({ color: '#ffffff', side: BackSide })); huelle.scale.setScalar(1.05);
  const augen = [-1, 1].map((s) => { const a = new Group(); a.position.set(s * 0.27, 0.14, 0.72); a.rotation.y = s * 0.3; rumpf.add(a); setze(a, new SphereGeometry(1, 18, 14).scale(0.19, 0.23, 0.09), weiss); setze(a, new SphereGeometry(1, 14, 10).scale(0.1, 0.13, 0.05), dunkel, -s * 0.02, 0, 0.065); setze(a, new SphereGeometry(0.035, 8, 6), new MeshBasicMaterial({ color: '#fff' }), 0.03, 0.05, 0.115); return a; });
  setze(rumpf, new TorusGeometry(0.17, 0.035, 8, 18, Math.PI).rotateZ(Math.PI), dunkel, 0, -0.14, 0.8);
  const haende = [-1, 1].map((s) => setze(rumpf, new SphereGeometry(0.2, 16, 12), haut, s * 0.98, -0.12, 0.1));
  const fuesse = [-1, 1].map((s) => setze(g, new SphereGeometry(1, 16, 12).scale(0.24, 0.17, 0.33), new MeshStandardMaterial({ color: '#0f8a68', roughness: 0.4 }), s * 0.34, 0.16, 0.05));
  rumpf.position.y = 1.02; return { g, rumpf, augen, haende, fuesse };
}

export async function erstelleKoerperweltbild(leinwand, h, { welten, inseln, erreger, buch, sterne, rekord, ruhig }) {
  const r = new WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' }); await atem();
  const szene = new Scene(); szene.fog = new Fog('#ffe2b0', 65, 185); szene.environment = umgebung(r); szene.environmentIntensity = 0.42; const kamera = new PerspectiveCamera(58, 1, 0.1, 400);
  szene.add(new HemisphereLight('#f4fbff', '#8fa978', 1.15)); const sonne = new DirectionalLight('#fff0d8', 1.9); sonne.position.set(-14, 30, 18); szene.add(sonne);
  const zufall = wuerfel(4711); const beweglich = []; const plastik = (extra) => new MeshStandardMaterial({ roughness: 0.48, ...extra }); const netz = (geo, mat, x = 0, y = 0, z = 0, eltern = szene) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); eltern.add(m); return m; };
  const teile = []; const bau = (geo, farbe, x = 0, y = 0, z = 0) => { teile.push(faerbe(geo.translate(x, y, z), farbe)); };
  // Stellt ein Bauteil in den Raum eines Tores: vor, neben oder hinter ihm.
  const amTor = (i, x, z) => { const t = TORE[i]; return [t.x + Math.cos(t.dreh) * x + Math.sin(t.dreh) * z, t.z - Math.sin(t.dreh) * x + Math.cos(t.dreh) * z]; };

  // Himmel: Nachtblau über Türkis zu warmem Licht am Horizont mit weichen Zellen, wie im Inneren eines Körpers.
  netz(new SphereGeometry(190, 32, 20), new MeshBasicMaterial({ side: BackSide, fog: false, map: leinwandbild(1024, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#0b1f5c'); g.addColorStop(0.24, '#1457a8'); g.addColorStop(0.4, '#28b0c4'); g.addColorStop(0.48, '#ffe2a6'); g.addColorStop(0.53, '#ffd08a'); g.addColorStop(1, '#ffe2b0'); c.fillStyle = g; c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 70; i += 1) { const x = zufall() * 1024; const y = zufall() * 215; const m = 8 + zufall() * 34; c.fillStyle = `rgba(255,255,255,${0.04 + zufall() * 0.09})`; for (const o of [-1024, 0, 1024]) { c.beginPath(); c.arc(x + o, y, m, 0, 7); c.fill(); c.beginPath(); c.arc(x + o, y, m * 0.4, 0, 7); c.fill(); } }
  }) }));

  // Boden: vier Landschaften, die ineinander übergehen, dazu helle Wege vom Platz zu den Toren.
  const zellmuster = leinwandbild(512, 512, (c) => { c.fillStyle = '#d9d9d9'; c.fillRect(0, 0, 512, 512); for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) { const px = x * 64 + (y % 2) * 32; const py = y * 64 + 32; for (const o of [-512, 0, 512]) { const g = c.createRadialGradient(px + o - 7, py - 7, 3, px + o, py, 34); g.addColorStop(0, '#ffffff'); g.addColorStop(0.8, '#efefef'); g.addColorStop(1, 'rgba(217,217,217,0)'); c.fillStyle = g; c.beginPath(); c.arc(px + o, py, 34, 0, 7); c.fill(); } } });
  zellmuster.wrapS = zellmuster.wrapT = RepeatWrapping;
  const zone = welten.map((w, i) => (i ? misch(w.farben.zelle, w.farben.rand, 0.35) : new Color('#58b4f2'))); const wiese = new Color('#58d69a'); 
  const bodenfarbe = (x, z) => {
    const f = wiese.clone(); const winkel = Math.atan2(x, 6 - z) * 180 / Math.PI; const weit = Math.hypot(x, z - 6);
    [-68, -25, 25, 68].forEach((g, i) => { const nah = Math.max(0, 1 - Math.abs(winkel - g) / 30); f.lerp(zone[i], Math.min(1, nah * 2.4) * Math.min(1, Math.max(0, (weit - 9) / 6))); });
    return f;
  };
  { // Ringe mit Eckfarben: fein genug für klare Wege, trotzdem nur ein Zeichenaufruf.
    const ringe = 84; const ecken = 200; const pos = []; const far = []; const uv = []; const nr = [];
    for (let i = 0; i <= ringe; i += 1) for (let k = 0; k <= ecken; k += 1) { const m = i / ringe * RADIUS; const a = k / ecken * Math.PI * 2; const x = Math.cos(a) * m; const z = Math.sin(a) * m; const f = bodenfarbe(x, z); pos.push(x, m > RADIUS - 1 ? -0.35 : 0, z); far.push(f.r, f.g, f.b); uv.push(x / 13, z / 13); }
    for (let i = 0; i < ringe; i += 1) for (let k = 0; k < ecken; k += 1) { const a = i * (ecken + 1) + k; const b = a + ecken + 1; nr.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(far), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(nr); g.computeVertexNormals();
    netz(g, new MeshStandardMaterial({ map: zellmuster, vertexColors: true, roughness: 0.8 })).renderOrder = -5;
  }
  { // Wege als eigene helle Flächen mit sauberem, rundem Rand.
    const flaechen = [[7.4, 1.95, '#f2bd4a', 1], [7, 1.6, '#fff0cf', 2]]; const mustern = (g) => { const p = g.attributes.position; const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i += 1) { uv[i * 2] = p.getX(i) / 7; uv[i * 2 + 1] = p.getZ(i) / 7; } g.setAttribute('uv', new BufferAttribute(uv, 2)); return g; };
    for (const [platz, breite, f, lage] of flaechen) { const stuecke = [new CircleGeometry(platz, 64).rotateX(-Math.PI / 2).translate(0, 0, 6)]; for (const t of TORE) stuecke.push(new PlaneGeometry(breite * 2, 27).rotateX(-Math.PI / 2).rotateY(t.dreh).translate(t.x / 2, 0, (t.z + 6) / 2), new CircleGeometry(breite * 1.9, 40).rotateX(-Math.PI / 2).translate(t.x, 0, t.z)); const auf = (i, l) => [i.dir.x * l, i.dir.z * l]; for (const [ax, az, bx, bz] of INSELN.flatMap((i) => [[0, 6, ...auf(i, 38)], [...auf(i, 60), i.eingang.x, i.eingang.z], ...i.tore.map((t) => [i.eingang.x, i.eingang.z, t.x, t.z])])) stuecke.push(new PlaneGeometry(breite * 2, Math.hypot(bx - ax, bz - az)).rotateX(-Math.PI / 2).rotateY(Math.atan2(bx - ax, bz - az)).translate((ax + bx) / 2, 0, (az + bz) / 2)); for (const i of INSELN) { stuecke.push(new CircleGeometry(breite, 32).rotateX(-Math.PI / 2).translate(i.eingang.x, 0, i.eingang.z)); for (const t of i.tore) stuecke.push(new CircleGeometry(breite * 2.6, 40).rotateX(-Math.PI / 2).translate(t.x, 0, t.z)); } const m = netz(mustern(mergeGeometries(stuecke)), new MeshStandardMaterial({ color: f, map: zellmuster, roughness: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -lage * 2, polygonOffsetUnits: -lage * 4 }), 0, 0.01 * lage, 0); m.renderOrder = -3 + lage; }
  }
  bau(new CylinderGeometry(RADIUS + 0.05, RADIUS * 0.8, 7, 64, 1, true), '#c98a45', 0, -3.8); bau(new ConeGeometry(RADIUS * 0.8, 26, 64, 1, true).rotateX(Math.PI), '#7d4f2a', 0, -20.3);
  bau(new TorusGeometry(RADIUS - 0.1, 0.5, 10, 100).rotateX(Math.PI / 2), '#fff0cf', 0, 0.05); await atem();

  // Atemwege: Bronchienbäume mit Lungenbläschen, dahinter eine große Lunge.
  const baum = (x, z, m) => { bau(new CylinderGeometry(0.2 * m, 0.34 * m, 2.6 * m, 8), '#eaf6ff', x, 1.3 * m, z); for (let k = 0; k < 9; k += 1) { const a = k * 2.4; const q = k < 1 ? 0 : 0.95 * m; bau(new SphereGeometry((0.72 + (k % 3) * 0.12) * m, 12, 9), k % 2 ? '#4aa8f0' : '#9fd6ff', x + Math.cos(a) * q, (2.9 + (k % 3) * 0.55) * m, z + Math.sin(a) * q); } };
  for (const [x, z, m] of [[-6.5, -1, 1.1], [6.5, -2, 1], [-7.6, 3.4, 0.8], [8.6, 5.5, 0.8], [-5, -7, 1.35], [6, -8, 1.3]]) baum(...amTor(0, x, z), m);
  { const g = new Group(); const [x, z] = amTor(0, 0, -13); g.position.set(x, 8, z); g.rotation.y = TORE[0].dreh; szene.add(g); const m = plastik({ color: '#f0866a' }); for (const v of [-1, 1]) { const f = netz(new SphereGeometry(1, 28, 20).scale(3.1, 5.4, 2.4), m, v * 3.7, 0, 0, g); f.rotation.z = v * 0.16; } netz(new CylinderGeometry(0.75, 0.75, 7, 16), plastik({ color: '#fff1dc' }), 0, 6, 0, g); for (const v of [-1, 1]) netz(new CapsuleGeometry(0.5, 3, 6, 12).rotateZ(v * 0.95), plastik({ color: '#fff1dc' }), v * 1.6, 1.7, 1.1, g); beweglich.push((t) => { const q = 1 + Math.sin(t * 1.3) * 0.045; g.scale.set(q, 1 + Math.sin(t * 1.3) * 0.025, q); }); }
  // Kleine Inseln: Grund, Wolkenkranz und Brücke sind gleich gebaut, die Farben und der Garten sind eigen.
  const drueben = (i, l, q) => [i.x + i.dir.x * l - i.dir.z * q, i.z + i.dir.z * l + i.dir.x * q]; const laternen = [];
  const INSELFARBE = { ballon: ['#7fb0ff', '#8f9fd8', '#5a68a8'], teller: ['#a9e05a', '#c98a45', '#8a5a2c'], puls: ['#ffb070', '#d0602c', '#8a3a18'], labor: ['#ffe48a', '#d9a63c', '#8a6420'], murmel: ['#8ff0e4', '#1fa3b0', '#0d5f70'] };
  for (const ins of INSELN) {
    const [wiesenton, rand, unten] = INSELFARBE[ins.id]; const d = ins.dir;
    const g = new CircleGeometry(ins.r, 72).rotateX(-Math.PI / 2); const p = g.attributes.position; const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i += 1) { uv[i * 2] = p.getX(i) / 13; uv[i * 2 + 1] = p.getZ(i) / 13; } g.setAttribute('uv', new BufferAttribute(uv, 2)); netz(g, new MeshStandardMaterial({ map: zellmuster, color: wiesenton, roughness: 0.8 }), ins.x, 0, ins.z).renderOrder = -5;
    bau(new CylinderGeometry(ins.r, ins.r * 0.78, 4, 56, 1, true), rand, ins.x, -2.05, ins.z); bau(new ConeGeometry(ins.r * 0.78, 13, 56, 1, true).rotateX(Math.PI), unten, ins.x, -10.5, ins.z); bau(new TorusGeometry(ins.r - 0.1, 0.45, 10, 80).rotateX(Math.PI / 2), '#fff0cf', ins.x, 0.05, ins.z);
    for (let k = 0; k < 34; k += 1) { const a = k / 34 * 6.283; const m = 1.6 + zufall() * 1.6; bau(new SphereGeometry(m, 12, 9).scale(1.3, 0.75, 1.3), k % 3 ? '#ffffff' : '#e3ecff', ins.x + Math.cos(a) * (ins.r + 1.2), -3.2 - zufall() * 1.6, ins.z + Math.sin(a) * (ins.r + 1.2)); }
    const n = 26; for (let k = 0; k <= n; k += 1) { const l = BRUECKE.von + (BRUECKE.bis - BRUECKE.von) * k / n; const [x, z] = [d.x * l, d.z * l]; const y = brueckenhoehe(x, z); bau(new BoxGeometry(0.86, 0.22, BRUECKE.halb * 2.2).rotateY(-d.winkel), k % 2 ? '#fff6e2' : '#ffe0a0', x, y - 0.12, z); for (const v of [-1, 1]) { const q = v * BRUECKE.halb * 1.08; const [px, pz] = [x - d.z * q, z + d.x * q]; bau(new SphereGeometry(0.17, 8, 6), '#e6ad3c', px, y + 1.05, pz); if (k % 3 === 0) { bau(new CylinderGeometry(0.09, 0.09, 1.1, 8), '#ffffff', px, y + 0.5, pz); laternen.push([px, y + 1.75, pz, 0.24]); } } }
  }
  { // Geist & Seele: Seerosenteich, blaue Bäume, schwebende Laternen, ein wartender Ballon.
    const [tx, tz] = drueben(INSELN[0], -4, 10.2); bau(new TorusGeometry(4.2, 0.35, 10, 48).rotateX(Math.PI / 2), '#fff6e2', tx, 0.1, tz); netz(new CircleGeometry(4.1, 48).rotateX(-Math.PI / 2), plastik({ color: '#2a7fe0', roughness: 0.12, metalness: 0.2 }), tx, 0.09, tz);
    [[-1.7, 0.6, 1], [1.4, 1.5, 0.8], [0.5, -1.8, 1.15], [2.4, -0.9, 0.65]].forEach(([x, z, m]) => { bau(new CylinderGeometry(0.95 * m, 0.95 * m, 0.08, 20), '#2fae74', tx + x, 0.17, tz + z); for (let k = 0; k < 8; k += 1) { const a = k / 8 * 6.283; bau(new SphereGeometry(0.34 * m, 10, 7).scale(0.55, 1.15, 0.3).rotateX(-0.55).rotateY(a), '#ffffff', tx + x + Math.sin(a) * 0.3 * m, 0.45, tz + z + Math.cos(a) * 0.3 * m); } bau(new SphereGeometry(0.17 * m, 10, 8), '#ffc53a', tx + x, 0.45, tz + z); });
    for (const [l, q, m] of [[-10.5, -6.5, 1], [0.8, 14.2, 0.95], [13.6, 0, 1.15], [-11, 6.4, 0.75], [1.6, -13.6, 1]]) { const [x, z] = drueben(INSELN[0], l, q); bau(new CylinderGeometry(0.18 * m, 0.32 * m, 3.2 * m, 10), '#fff1d8', x, 1.6 * m, z); for (let k = 0; k < 7; k += 1) { const a = k * 2.4; const w = k ? 1 : 0; bau(new SphereGeometry(1.05 * m, 14, 10), k % 2 ? '#4c86f0' : '#8fb8ff', x + Math.cos(a) * w * m, (3.6 + (k % 3) * 0.5) * m, z + Math.sin(a) * w * m); } }
    for (let k = 0; k < 14; k += 1) { const [x, z] = drueben(INSELN[0], -12 + zufall() * 24, (k % 2 ? 1 : -1) * (4 + zufall() * 9)); if (Math.hypot(x - INSELN[0].x, z - INSELN[0].z) < 15) laternen.push([x, 2.4 + zufall() * 4, z, 0.36]); }
  }
  const wartend = baueBallon(); { const [x, z] = drueben(INSELN[0], -4.6, -10); wartend.g.position.set(x, 6.4, z); wartend.g.scale.setScalar(1.75); szene.add(wartend.g); beweglich.push((t) => { wartend.g.position.y = 6.6 + Math.sin(t * 0.8) * 0.35; wartend.g.rotation.y = t * 0.12; }); }
  { // Ernährung: riesiges Gemüse im Beet, Apfelbäume und ein gedeckter Tisch.
    const ins = INSELN[1]; const essbar = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }); const riesig = (art, l, q, m, y = 0.36) => { const [x, z] = drueben(ins, l, q); const g = netz(speiseForm(art), essbar, x, y * m, z); g.scale.setScalar(m); g.rotation.y = l + q; return g; };
    for (const [l, q] of [[-6, 9.6], [0.4, 12.7]]) { const [x, z] = drueben(ins, l, q); bau(new CylinderGeometry(3.4, 3.6, 0.35, 32), '#8a5a2c', x, 0.15, z); } // Beete
    for (const [l, q, m] of [[-6, 9.6, 1], [-7.7, 8.4, 0.7], [-4.3, 10.9, 0.75], [-4.6, 8.2, 0.6]]) { const [x, z] = drueben(ins, l, q); bau(new ConeGeometry(0.85 * m, 2.2 * m, 18).rotateX(Math.PI), '#ff8a24', x, 1 * m, z); bau(new SphereGeometry(0.85 * m, 18, 12).scale(1, 0.5, 1), '#ff9a3a', x, 2.1 * m, z); for (let k = 0; k < 6; k += 1) bau(new CapsuleGeometry(0.11 * m, 1.3 * m, 4, 8).translate(0, 0.8 * m, 0).rotateZ(0.42).rotateY(k * 1.05), '#35b04a', x, 2.3 * m, z); }
    const huepfer = [riesig('tomate', -0.6, 11.9, 1.6), riesig('paprika', 1.9, 13.6, 1.25), riesig('brokkoli', -9.5, -8, 2.3), riesig('brokkoli', -7, -12.4, 1.4)]; beweglich.push((t) => huepfer.forEach((g, i) => { const q = Math.sin(t * 2 + i * 1.4) * 0.05; g.scale.y = g.scale.x * (1 + q); }));
    const [tx, tz] = drueben(ins, -1.6, -10.6); bau(new CylinderGeometry(3.4, 3.4, 0.3, 40), '#ffffff', tx, 1.7, tz); bau(new CylinderGeometry(3.45, 3.45, 0.16, 40), '#25b0a8', tx, 1.6, tz); bau(new CylinderGeometry(0.4, 0.9, 1.6, 16), '#a8682f', tx, 0.8, tz); bau(new CylinderGeometry(2, 1.4, 0.25, 36), '#fff6e2', tx, 2, tz);
    const turm = new Group(); turm.position.set(tx, 2.15, tz); szene.add(turm); ['brot', 'tomate', 'kaese', 'gurke', 'ei', 'brokkoli', 'apfel'].forEach((art, i) => netz(speiseForm(art), essbar, 0, (i + 0.5) * 0.72, 0, turm)); turm.scale.setScalar(1.35); beweglich.push((t) => { turm.children.forEach((g, i) => { g.position.x = Math.sin(t * 1.6) * 0.035 * i; g.rotation.y = i + t * 0.15; }); });
    for (const [l, q, m] of [[13.4, 0, 1.15], [12.4, 9.4, 0.8], [-12, 4.8, 0.8], [12.4, -9.4, 0.8], [-11.8, -4.6, 0.75]]) { const [x, z] = drueben(ins, l, q); bau(new CylinderGeometry(0.24 * m, 0.38 * m, 2.8 * m, 10), '#9a6a3a', x, 1.4 * m, z); for (let k = 0; k < 6; k += 1) { const a = k * 2.4; const w = k ? 1 : 0; bau(new SphereGeometry(1.15 * m, 14, 10), k % 2 ? '#3fa648' : '#58bf52', x + Math.cos(a) * w * m, (3.4 + (k % 3) * 0.5) * m, z + Math.sin(a) * w * m); } for (let k = 0; k < 10; k += 1) { const a = k * 2.4; bau(new SphereGeometry(0.21 * m, 10, 8), '#f0402a', x + Math.cos(a) * 1.95 * m, (3 + (k % 4) * 0.45) * m, z + Math.sin(a) * 1.95 * m); } }
  }
  { // Sport & Energie: rote Laufbahn, Hanteln, Hürden, Siegertreppchen und Fahnen.
    const ins = INSELN[2]; const o = (l, q) => drueben(ins, l, q); const kipp = -ins.dir.winkel; const setz = (geo, f, l, q, y = 0) => { const [x, z] = o(l, q); bau(geo.rotateY(kipp), f, x, y, z); };
    for (const [m, f] of [[14.9, '#ffffff'], [14.7, '#e2552b'], [13.75, '#ffffff'], [13.6, '#e2552b'], [12.65, '#ffffff']]) bau(new RingGeometry(m - (f === '#ffffff' ? 0.16 : 0.92), m, 72).rotateX(-Math.PI / 2), f, ins.x, 0.05, ins.z);
    const hantel = (l, q, m, dreh, f) => { const [x, z] = o(l, q); for (const g of [[new CylinderGeometry(0.16, 0.16, 5.2, 12).rotateZ(Math.PI / 2), '#eef2f8'], ...[-1, 1].flatMap((v) => [[new CylinderGeometry(1.15, 1.15, 0.42, 30).rotateZ(Math.PI / 2).translate(v * 1.75, 0, 0), f], [new CylinderGeometry(0.85, 0.85, 0.36, 28).rotateZ(Math.PI / 2).translate(v * 2.16, 0, 0), '#ffc53a']])]) bau(g[0].scale(m, m, m).rotateY(dreh), g[1], x, 1.15 * m, z); }; hantel(-3.6, 9.4, 1.15, 0.4, '#e8321f'); hantel(-7.4, -8, 0.85, 1.4, '#3f8cff');
    for (const [q, h, f] of [[-9.9, 1.9, '#ffc53a'], [-12.1, 1.3, '#dfe6f0'], [-7.7, 0.95, '#d98a4a']]) { setz(new BoxGeometry(2, h, 2.15), '#ffffff', -1.4, q, h / 2); setz(new BoxGeometry(2.05, 0.2, 2.18), f, -1.4, q, h); } { const [x, z] = o(-1.4, -9.9); const g = new MeshStandardMaterial({ color: '#ffc21a', metalness: 0.7, roughness: 0.25, emissive: '#7a4a00', emissiveIntensity: 0.4 }); const pokal = netz(mergeGeometries([new CylinderGeometry(0.75, 0.3, 1.1, 24).translate(0, 1.3, 0), new CylinderGeometry(0.12, 0.12, 0.6, 12).translate(0, 0.55, 0), new CylinderGeometry(0.5, 0.6, 0.28, 24).translate(0, 0.16, 0), ...[-1, 1].map((v) => new TorusGeometry(0.34, 0.08, 8, 18).translate(v * 0.8, 1.4, 0))]), g, x, 2, z); beweglich.push((t) => { pokal.rotation.y = t * 0.9; pokal.position.y = 2.05 + Math.sin(t * 2) * 0.08; }); }
    for (const [l, q] of [[-9.8, 9.1], [2.2, 13.3], [13.4, 0]]) { const a = Math.atan2(q, l); for (const v of [-1, 1]) setz(new CylinderGeometry(0.07, 0.07, 1.3, 8), '#dfe6ee', l + Math.cos(a) * v * 1.1, q + Math.sin(a) * v * 1.1, 0.65); setz(new BoxGeometry(2.4, 0.3, 0.14).rotateY(-a), '#1565b0', l, q, 1.25); }
    for (let k = 0; k < 7; k += 1) { const a = 0.5 + k * 0.88; const l = Math.cos(a) * 16.2; const q = Math.sin(a) * 16.2; if (l < -12.5) continue; setz(new CylinderGeometry(0.08, 0.08, 4.6, 8), '#ffffff', l, q, 2.3); const [x, z] = o(l, q); const f = netz(new BoxGeometry(1.7, 1, 0.06).translate(0.88, 0, 0), plastik({ color: ['#e8321f', '#ffc53a', '#3f8cff'][k % 3] }), x, 4, z); beweglich.push((t) => { f.rotation.y = 0.5 + Math.sin(t * 1.8 + k) * 0.35; }); }
  }
  { // Zukunft der Gesundheit: weiße Kuppeln, Erbgut-Spirale, Satellitenschüssel und ein Roboter.
    const ins = INSELN[3]; const o = (l, q) => drueben(ins, l, q); const setz = (geo, f, l, q, y = 0) => { const [x, z] = o(l, q); bau(geo.rotateY(-ins.dir.winkel), f, x, y, z); };
    for (const [l, q, m] of [[1.5, 11, 3], [-6.5, 10.2, 2], [12.8, -6.6, 2.2]]) { setz(new SphereGeometry(m, 28, 14, 0, 6.283, 0, 1.571), '#ffffff', l, q); setz(new TorusGeometry(m, 0.2, 8, 40).rotateX(Math.PI / 2), '#e6ad3c', l, q, 0.1); for (let k = 0; k < 6; k += 1) { const a = k * 1.047; setz(new SphereGeometry(m * 0.17, 12, 9).scale(1, 1.3, 1), '#4fc4ff', l + Math.cos(a) * m * 0.86, q + Math.sin(a) * m * 0.86, m * 0.45); } setz(new SphereGeometry(0.28, 12, 9), '#ff8a3d', l, q, m + 0.15); }
    const [hx, hz] = o(-2.4, -10.2); setz(new CylinderGeometry(2.2, 2.5, 0.6, 36), '#ffffff', -2.4, -10.2, 0.3); const helix = new Group(); helix.position.set(hx, 0.9, hz); szene.add(helix); const kette = []; for (let k = 0; k < 17; k += 1) { const a = k * 0.52; for (const v of [0, Math.PI]) kette.push(faerbe(new SphereGeometry(0.34, 14, 10).translate(Math.cos(a + v) * 1.35, k * 0.44, Math.sin(a + v) * 1.35), v ? '#ffb52e' : '#25b0d8')); kette.push(faerbe(new CylinderGeometry(0.09, 0.09, 2.5, 8).rotateZ(Math.PI / 2).rotateY(-a).translate(0, k * 0.44, 0), '#ffffff')); } netz(mergeGeometries(kette), new MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }), 0, 0, 0, helix); beweglich.push((t) => { helix.rotation.y = t * 0.5; });
    const [sx, sz] = o(12.4, 6.4); setz(new CylinderGeometry(0.3, 0.6, 2.6, 14), '#dfe6ee', 12.4, 6.4, 1.3); const schuessel = netz(mergeGeometries([faerbe(new SphereGeometry(2, 28, 12, 0, 6.283, 0, 0.95).rotateX(Math.PI).translate(0, 2, 0), '#ffffff'), faerbe(new CylinderGeometry(0.06, 0.06, 1.7, 8).translate(0, 1, 0), '#e6ad3c'), faerbe(new SphereGeometry(0.22, 12, 9).translate(0, 1.9, 0), '#ff8a3d')]), new MeshStandardMaterial({ vertexColors: true, roughness: 0.4, side: DoubleSide }), sx, 2.8, sz); schuessel.rotation.order = 'YXZ'; beweglich.push((t) => { schuessel.rotation.set(0.75, t * 0.3, 0); });
    const [rx, rz] = o(-7.6, -5.4); const robo = new Group(); robo.position.set(rx, 0, rz); robo.rotation.y = ins.tor.dreh; szene.add(robo); netz(mergeGeometries([[new BoxGeometry(1.9, 1.35, 1.2), '#ffffff', 0, 2.8, 0], [new BoxGeometry(1.6, 0.95, 0.1), '#10233c', 0, 2.8, 0.6], [new CapsuleGeometry(0.6, 0.6, 8, 18), '#dfe8f4', 0, 1.35, 0], ...[-1, 1].flatMap((v) => [[new SphereGeometry(0.18, 12, 9), '#5cf0ff', v * 0.4, 2.88, 0.64], [new CylinderGeometry(0.25, 0.25, 0.25, 18).rotateZ(Math.PI / 2), '#ffc53a', v * 1.05, 2.8, 0], [new CapsuleGeometry(0.15, 0.7, 5, 10).rotateZ(v * 0.45), '#c8d4e4', v * 0.95, 1.5, 0], [new SphereGeometry(0.3, 14, 10), '#ffc53a', v * 0.35, 0.3, 0.1]]), [new CylinderGeometry(0.05, 0.05, 0.5, 8), '#9fb0c4', 0, 3.7, 0], [new SphereGeometry(0.17, 12, 9), '#ff8a3d', 0, 4, 0]].map(([g, f, x, y, z]) => faerbe(g.index ? g.toNonIndexed().translate(x, y, z) : g.translate(x, y, z), f))), new MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }), 0, 0, 0, robo); beweglich.push((t) => { robo.position.y = Math.abs(Math.sin(t * 2.4)) * 0.18; robo.rotation.z = Math.sin(t * 2.4) * 0.05; });
  }
  { // Abenteuer: schwebende Inselchen, eine Kugelbahn, ein Ringturm und Bergspitzen.
    const ins = INSELN[4]; const o = (l, q) => drueben(ins, l, q);
    for (const [l, q, m] of [[14, 6.4, 1.2], [14.4, -6, 1], [12.6, 9.4, 0.75], [12.4, -9.8, 0.8]]) { const [x, z] = o(l, q); bau(new ConeGeometry(2.4 * m, 5.6 * m, 7), '#2f8f9c', x, 2.8 * m, z); bau(new ConeGeometry(1.05 * m, 2.45 * m, 7), '#ffffff', x, 4.42 * m, z); }
    const inselchen = [[-7, -12.6, 2.2, 1.5], [-3.4, -14.4, 4, 1.2], [0.6, -14.6, 5.8, 1.05]].map(([l, q, y, m], i) => { const [x, z] = o(l, q); const g = netz(mergeGeometries([faerbe(new CylinderGeometry(m, m * 0.95, 0.4, 24), '#62c83f'), faerbe(new CylinderGeometry(m * 0.92, m * 0.7, 0.5, 24).translate(0, -0.42, 0), '#c98a4a'), faerbe(new ConeGeometry(m * 0.7, 1.4 * m, 12).rotateX(Math.PI).translate(0, -0.66 - 0.7 * m, 0), '#a86c36')]), new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), x, y, z); beweglich.push((t) => { g.position.y = y + Math.sin(t * 1.3 + i * 1.6) * 0.25; }); return g; }); inselchen[2].add(new Mesh(new OctahedronGeometry(0.5).translate(0, 1.2, 0), new MeshStandardMaterial({ color: '#ffc400', emissive: '#e07a00', emissiveIntensity: 0.5 })));
    { const [x, z] = o(-6.6, 12.8); bau(new CylinderGeometry(0.5, 0.5, 6.4, 16), '#ffe2a8', x, 3.2, z); const farben = ['#ffd02e', '#4c86f5', '#62c83f', '#ff8a3d']; const ringe = farben.map((f, i) => netz(new CylinderGeometry(1.9, 1.9, 0.3, 32, 1, false, 0, 5.1), new MeshStandardMaterial({ color: f, roughness: 0.4, side: DoubleSide }), x, 1.1 + i * 1.5, z)); const ball = netz(new SphereGeometry(0.42, 20, 14), new MeshStandardMaterial({ color: '#4fe3b0', emissive: '#0c5a41', roughness: 0.3 }), x, 6, z); beweglich.push((t) => { ringe.forEach((m, i) => { m.rotation.y = t * (i % 2 ? 0.7 : -0.6) + i; }); ball.position.set(x, 6.35 + Math.abs(Math.sin(t * 3)) * 1.2, z); }); }
  }
  // Darm: Zotten, und dahinter die Darmschlingen als großes Rohr.
  for (let i = 0; i < 44; i += 1) { const v = i % 2 ? 1 : -1; const [x, z] = amTor(1, v * (5 + zufall() * 4.5), -9 + zufall() * 17); if (Math.hypot(x - TURM.x, z - TURM.z) < 8.5) continue; const l = 0.7 + zufall() * 1.3; bau(new CapsuleGeometry(0.36, l, 6, 12), i % 3 ? '#ff9a3c' : '#ffc267', x, l / 2 + 0.3, z); }
  { const [x, z] = amTor(1, -1, -13); const punkte = Array.from({ length: 8 }, (_, i) => [new Vector3(-7, i * 1.75, (i % 2) * 1.2), new Vector3(7, i * 1.75 + 0.5, (i % 2) * 1.2)]).flatMap(([a, b], i) => (i % 2 ? [b, a] : [a, b])); const g = netz(new TubeGeometry(new CatmullRomCurve3(punkte), 150, 1.05, 12), plastik({ color: '#ff8a2a' }), x, 1, z); g.rotation.y = TORE[1].dreh; beweglich.push((t) => { g.scale.y = 1 + Math.sin(t * 1.1) * 0.02; }); }
  // Haut: Hautschichten als Terrassen mit Haaren.
  for (const [x, z, m] of [[-6.8, -3, 1.2], [7, -2, 1.1], [8.5, 5, 0.8], [-8.5, 4, 0.8]]) { const [px, pz] = amTor(2, x, z); if (Math.hypot(px - TURM.x, pz - TURM.z) < 8) continue; ['#ff8f7a', '#ffb491', '#ffd9b8'].forEach((f, k) => bau(new CylinderGeometry((2.2 - k * 0.35) * m, (2.4 - k * 0.35) * m, 0.65 * m, 22), f, px, (0.32 + k * 0.62) * m, pz)); for (let k = 0; k < 4; k += 1) { const a = k * 1.7; bau(new ConeGeometry(0.09, 3.2 * m, 6).rotateZ(0.25), '#4a2a28', px + Math.cos(a) * 0.8 * m, 3.2 * m, pz + Math.sin(a) * 0.8 * m); } }
  { const [x, z] = amTor(2, 0, -13); const g = new Group(); g.position.set(x, 0, z); g.rotation.y = TORE[2].dreh; szene.add(g); [['#e8505e', 3], ['#ff9f86', 3], ['#ffc7a2', 2.6], ['#ffe2c4', 1.4]].reduce((y, [f, d]) => { netz(new CapsuleGeometry(d / 2, 17, 8, 16).rotateZ(Math.PI / 2).scale(1, 1, 1.3), plastik({ color: f }), 0, y + d / 2, 0, g); return y + d * 0.82; }, 0); for (let k = 0; k < 7; k += 1) { const s = netz(new ConeGeometry(0.2, 5.5, 7), plastik({ color: '#4a2a28' }), -7.5 + k * 2.5, 10.4, 0, g); beweglich.push((t) => { s.rotation.z = 0.22 + Math.sin(t * 1.2 + k * 0.6) * 0.09; }); } }
  // Blutbahn: das große Herz schlägt, rote Blutkörperchen schweben.
  { const [x, z] = amTor(3, 0, -12.5); const g = netz(herzForm(), plastik({ color: '#f0183c', roughness: 0.3 }), x, 8.2, z); g.rotation.y = TORE[3].dreh; beweglich.push((t) => { const s = t % 1.15; const q = 4.3 * (1 + 0.09 * Math.exp(-s * 9) + 0.06 * (s > 0.24 ? Math.exp(-(s - 0.24) * 9) : 0)); g.scale.setScalar(q); }); }
  const koerperchen = mergeGeometries([faerbe(new TorusGeometry(0.62, 0.32, 10, 20), '#f0203c'), faerbe(new CylinderGeometry(0.6, 0.6, 0.3, 20).rotateX(Math.PI / 2), '#c01030')]);
  const bunt = new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }); const m4 = new Matrix4(); const pos = new Vector3(); const quat = new Quaternion(); const gr = new Vector3(); const eul = new Euler();
  const stelle = (m, i, x, y, z, s = 1, rx = 0, ry = 0, rz = 0, sy = s) => { m.setMatrixAt(i, m4.compose(pos.set(x, y, z), quat.setFromEuler(eul.set(rx, ry, rz)), gr.set(s, sy, s))); m.instanceMatrix.needsUpdate = true; };
  const viele = (geo, mat, n) => { const m = new InstancedMesh(geo, mat, n); m.frustumCulled = false; szene.add(m); return m; };
  const rot = viele(koerperchen, bunt, 16); const rotplatz = Array.from({ length: 16 }, (_, i) => { const [x, z] = amTor(3, (i % 2 ? 1 : -1) * (5 + zufall() * 5), -8 + zufall() * 17); return [x, 1.3 + zufall() * 4.5, z, zufall() * 6]; }).map(([x, y, z, v]) => { const quer = z - 6 - x * (RICHTUNG.z * 38 - 6) / (RICHTUNG.x * 38); return quer > -4.5 ? [x, y, z - quer - 5 - v * 0.5, v] : [x, y, z, v]; }); // Der Weg zur Brücke bleibt frei.
  // Flimmerhärchen wiegen sich am Weg zu den Atemwegen, gute Bakterien hüpfen im Darm.
  const haar = viele(new CapsuleGeometry(0.1, 1.5, 4, 8).translate(0, 0.85, 0), plastik({ color: '#dff2ff' }), 70); const haarplatz = Array.from({ length: 70 }, (_, i) => amTor(0, (i % 2 ? 1 : -1) * (3.2 + zufall() * 6), 1 + zufall() * 11)).filter(([x, z]) => Math.hypot(x - ENDLOS[0].x, z - ENDLOS[0].z) > 2.4 && z < 2.6 - x * 0.104); haar.count = haarplatz.length;
  const gute = viele(new CapsuleGeometry(0.42, 0.6, 8, 14).rotateZ(Math.PI / 2), plastik({ color: '#35d04a' }), 9); const guteplatz = Array.from({ length: 9 }, (_, i) => amTor(1, (i % 2 ? 1 : -1) * (3 + zufall() * 2.4), 1 + i * 1.3));
  const lampen = viele(new SphereGeometry(1, 14, 10), new MeshStandardMaterial({ color: '#ffe08a', emissive: '#ffb52e', emissiveIntensity: 0.9, roughness: 0.4 }), laternen.length); beweglich.push((t) => laternen.forEach(([x, y, z, m], i) => stelle(lampen, i, x, y + Math.sin(t * 0.9 + i * 1.7) * (m > 0.3 ? 0.35 : 0.04), z, m)));
  await atem();

  // Kletterpfad, Trampoline und Statuengarten.
  const plattenfarben = ['#ff7a3d', '#ffb02e', '#25c9d0', '#5a8bff']; const platten = PLATTEN.map((p, i) => netz(new CylinderGeometry(p.r, p.r * 0.72, 0.6, 28), plastik({ color: plattenfarben[i % 4] }), p.x, p.y - 0.3, p.z)); platten.forEach((p, i) => netz(new TorusGeometry(PLATTEN[i].r, 0.13, 8, 32).rotateX(Math.PI / 2), plastik({ color: '#ffffff' }), 0, 0.28, 0, p));
  bau(new CylinderGeometry(GIPFEL.r, 0.9, 1.6, 32), '#ffd54a', GIPFEL.x, GIPFEL.y - 0.8, GIPFEL.z); bau(new CylinderGeometry(0.55, 1.5, GIPFEL.y - 1.4, 16), '#fff6e2', TURM.x, (GIPFEL.y - 1.4) / 2, TURM.z);
  const krone = new Group(); { const gold = new MeshStandardMaterial({ color: '#ffc21a', metalness: 0.7, roughness: 0.25, emissive: '#7a4a00', emissiveIntensity: 0.5 }); netz(new CylinderGeometry(0.95, 0.85, 0.6, 24, 1, true), Object.assign(gold, { side: DoubleSide }), 0, 0, 0, krone); for (let i = 0; i < 6; i += 1) { const a = i / 6 * 6.283; netz(new ConeGeometry(0.28, 0.85, 4), gold, Math.cos(a) * 0.9, 0.6, Math.sin(a) * 0.9, krone); netz(new SphereGeometry(0.13, 10, 8), new MeshStandardMaterial({ color: '#ff2f6a', roughness: 0.2 }), Math.cos(a) * 0.9, 1.1, Math.sin(a) * 0.9, krone); } szene.add(krone); }
  const matten = TRAMPOLINE.map((t) => { netz(new TorusGeometry(t.r, 0.3, 12, 36).rotateX(Math.PI / 2), plastik({ color: '#ffffff' }), t.x, 0.25, t.z); const m = netz(new SphereGeometry(t.r * 0.97, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.24, 1), plastik({ color: '#1f7fd6', emissive: '#063a7a' }), t.x, 0.12, t.z); netz(new RingGeometry(0.55, 0.85, 3, 1, Math.PI / 6).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#ffe94d' }), 0, 0.51, 0, m); return m; });
  const arten = Object.keys(erreger); const statuen = arten.slice(0, SOCKEL.length).map((typ, i) => {
    const s = SOCKEL[i]; const kennt = Boolean(buch[typ]); bau(new CylinderGeometry(s.r * 0.9, s.r, 1.1, 24), '#fff3da', s.x, 0.55, s.z); bau(new TorusGeometry(s.r * 0.9, 0.12, 8, 28).rotateX(Math.PI / 2), kennt ? '#ffc21a' : '#b9a9c4', s.x, 1.1, s.z);
    const m = netz(erregerForm(typ, 0.92, kennt ? erreger[typ].farbe : '#6d6078'), new MeshStandardMaterial(kennt ? { vertexColors: true, roughness: 0.4 } : { color: '#574a63', roughness: 0.9 }), s.x, 2.5, s.z); return { m, kennt };
  });
  const tafel = (male, b, x, y, z, breit = 512, hoch = 200) => { const m = new Sprite(new SpriteMaterial({ map: leinwandbild(breit, hoch, male), depthWrite: false, fog: false })); m.renderOrder = 3; m.scale.set(b, b * hoch / breit, 1); m.position.set(x, y, z); szene.add(m); return m; };
  const schildbild = (farbe, zeilen) => (c, l) => { c.fillStyle = farbe; c.strokeStyle = '#ffffff'; c.lineWidth = 12; c.beginPath(); c.roundRect(8, 8, l.width - 16, l.height - 16, 44); c.fill(); c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; zeilen.forEach(([text, groesse, y, f]) => { c.fillStyle = f || '#ffffff'; let m = groesse; do { c.font = `900 ${m}px system-ui,"Segoe UI",sans-serif`; m -= 4; } while (c.measureText(text).width > l.width - 60 && m > 20); c.fillText(text, l.width / 2, y); }); };
  tafel(schildbild('#12304f', [['Abwehrbuch', 76, 100]]), 5.6, (SOCKEL[3].x + SOCKEL[4].x) / 2, 5.6, (SOCKEL[3].z + SOCKEL[4].z) / 2 + 0.5);

  // Tore: goldener Bogen mit Säulen und Leuchtkugeln. Im Ring läuft eine kleine Vorschau des Spiels.
  const LICHT = ['#6fd0ff', '#ffb648', '#5ff0dc', '#ff5a4a']; const TAFEL = ['#1565b0', '#a83c00', '#056579', '#96001e'];
  const goldton = new MeshStandardMaterial({ color: '#e6ad3c', metalness: 0.78, roughness: 0.24, envMapIntensity: 1.9, emissive: '#5a3500', emissiveIntensity: 0.35 }); const stein = plastik({ color: '#fff6e4', roughness: 0.55 }); const blei = plastik({ color: '#a7a9b4', roughness: 0.6 });
  const wirbel = leinwandbild(512, 512, (c) => { c.translate(256, 256); for (let k = 0; k < 9; k += 1) { c.rotate(Math.PI * 2 / 9); for (let i = 0; i < 26; i += 1) { const a = i * 0.045; const m = 250 - i * 2.7; c.fillStyle = `rgba(255,255,255,${0.5 * (1 - i / 26)})`; c.beginPath(); c.arc(Math.cos(a) * m, Math.sin(a) * m, 9 - i * 0.25, 0, 7); c.fill(); } } const g = c.createRadialGradient(0, 0, 175, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.8)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 256, 0, 7); c.fill(); });
  const bogen = (() => { // Feste Teile des Bogens in einem Stück, je einmal für Gold und Stein.
    const gold = [new TorusGeometry(3.42, 0.24, 14, 64).translate(0, 3.5, 0), new TorusGeometry(2.72, 0.09, 10, 56).translate(0, 3.5, 0.3)]; const hell = [new CylinderGeometry(4.6, 4.9, 0.07, 48).translate(0, 0.03, 0.3)];
    for (let k = 0; k < 16; k += 1) { const a = k / 16 * Math.PI * 2; gold.push(new SphereGeometry(0.17, 12, 8).translate(Math.cos(a) * 3.42, 3.5 + Math.sin(a) * 3.42, 0.2)); }
    for (const v of [-1, 1]) { hell.push(new CylinderGeometry(0.42, 0.5, 5.2, 20).translate(v * 4.15, 2.9, 0)); for (let k = 0; k < 8; k += 1) { const a = k / 8 * Math.PI * 2; hell.push(new CylinderGeometry(0.09, 0.1, 5.1, 6).translate(v * 4.15 + Math.cos(a) * 0.45, 2.9, Math.sin(a) * 0.45)); } gold.push(new CylinderGeometry(0.72, 0.82, 0.35, 24).translate(v * 4.15, 0.2, 0), new CylinderGeometry(0.78, 0.55, 0.42, 24).translate(v * 4.15, 5.6, 0), new TorusGeometry(0.42, 0.1, 8, 20).rotateX(Math.PI / 2).translate(v * 4.15, 5.95, 0)); }
    return [mergeGeometries(gold), mergeGeometries(hell)];
  })();
  const torglut = mergeGeometries([new TorusGeometry(3.04, 0.26, 14, 56).translate(0, 3.5, 0), ...[-1, 1].map((v) => new SphereGeometry(0.46, 20, 16).translate(v * 4.15, 6.4, 0))]);
  const tore = welten.map((w, i) => {
    const t = TORE[i]; const { offen, endlos } = h.tore[i]; const g = new Group(); g.position.set(t.x, 0, t.z); g.rotation.y = t.dreh; szene.add(g); const licht = offen ? LICHT[i] : '#8b8e9c';
    netz(bogen[0], offen ? goldton : blei, 0, 0, 0, g); netz(bogen[1], offen ? stein : blei, 0, 0, 0, g);
    const glut = new MeshStandardMaterial({ color: licht, emissive: licht, emissiveIntensity: offen ? 0.55 : 0, roughness: 0.25 }); netz(new TorusGeometry(3.04, 0.26, 14, 56), glut, 0, 3.5, 0, g); for (const v of [-1, 1]) netz(new SphereGeometry(0.46, 20, 16), glut, v * 4.15, 6.4, 0, g);
    const stern = netz(new OctahedronGeometry(0.55), new MeshStandardMaterial({ color: licht, emissive: licht, emissiveIntensity: offen ? 0.5 : 0, roughness: 0.1, flatShading: true }), 0, 7.05, 0.25, g);
    const l = Object.assign(document.createElement('canvas'), { width: 600, height: 440 }); const schau = i ? w : { ...w, farben: { ...w.farben, nacht: '#06224a', boden: '#0f4f94', zelle: '#2f86d6', rand: '#9fd8ff' } }; zeichneSzene(l, schau, erreger, 0.8); if (!offen) { const c = l.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgba(28,36,56,.8)'; c.fillRect(0, 0, 600, 440); c.font = '170px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🔒', 300, 226); }
    const map = new CanvasTexture(l); map.colorSpace = SRGBColorSpace; map.repeat.x = 440 / 600; map.offset.x = (1 - 440 / 600) / 2; netz(new CircleGeometry(2.85, 48), new MeshBasicMaterial({ map, side: DoubleSide, fog: false }), 0, 3.5, 0, g);
    let sog = null; let kranz = null;
    if (offen) { sog = netz(new CircleGeometry(2.82, 48), new MeshBasicMaterial({ map: wirbel, color: licht, transparent: true, depthWrite: false, fog: false }), 0, 3.5, 0.06, g); kranz = netz(mergeGeometries(Array.from({ length: 12 }, (_, k) => new SphereGeometry(k % 3 ? 0.08 : 0.15, 10, 8).translate(Math.cos(k / 12 * 6.283) * 3.86, Math.sin(k / 12 * 6.283) * 3.86, 0))), new MeshBasicMaterial({ color: '#fff3b8' }), 0, 3.5, 0.1, g); }
    const st = sterne(w.id); const boss = i && !offen ? erreger[welten[i - 1].boss].boss.name : '';
    tafel(schildbild(offen ? TAFEL[i] : '#565c6e', [[w.name, 84, offen ? 74 : 70], offen ? [[0, 1, 2].map((n) => (st[n] ? '★' : '☆')).join(' '), 62, 150, '#ffe94d'] : [`Erst besiegen: ${boss}`, 44, 146]]), 6.2, t.x, 9, t.z);
    if (endlos) { const e = ENDLOS[i]; const k = new Group(); k.position.set(e.x, 0, e.z); k.rotation.y = e.dreh; szene.add(k); netz(new TorusGeometry(1.45, 0.17, 12, 40), goldton, 0, 1.75, 0, k); netz(new CylinderGeometry(1.7, 1.85, 0.07, 32), stein, 0, 0.03, 0, k); netz(new CircleGeometry(1.35, 40), new MeshBasicMaterial({ color: TAFEL[i], side: DoubleSide }), 0, 1.75, 0, k); const dreh = netz(new CircleGeometry(1.33, 40), new MeshBasicMaterial({ map: wirbel, color: licht, transparent: true, depthWrite: false }), 0, 1.75, 0.04, k); beweglich.push((q) => { dreh.rotation.z = q * 0.9; });
      const r2 = rekord(w.id); tafel(schildbild(TAFEL[i], r2 ? [['∞ Endlos', 84, 72], [`Rekord ${Math.floor(r2 / 60)}:${String(r2 % 60).padStart(2, '0')}`, 54, 148, '#ffe94d']] : [['∞ Endlos', 92, 100]]), 3.1, e.x, 4.3, e.z); }
    return { g, l, map, w: schau, offen, sog, kranz, stern };
  });
  // Tore der kleinen Inseln, immer offen. Am Platz weist je ein Mast mit Schildern den Weg.
  const INSELART = { ballon: { licht: '#7fb4ff', glut: '#5a96ff', zeichen: '🎈', platz: 4.4, hoch: 3.85 }, teller: { licht: '#a6ec62', glut: '#5fc42e', zeichen: '🥦', platz: -4.4, hoch: 3.85 }, puls: { licht: '#ff9a5a', glut: '#ff6a1f', zeichen: '🏃', platz: -4.4, hoch: 2.75, zurueck: '↙' }, labor: { licht: '#ffe07a', glut: '#ffb52e', zeichen: '🤖', platz: 4.4, hoch: 2.75, zurueck: '↘' }, murmel: { licht: '#5cf0e0', glut: '#1fc4c8', zeichen: '🏔️', platz: 4.4, hoch: 1.65, zurueck: '↓' } };
  const MALER = { ballon: zeichneBallonbild, teller: zeichneTellerbild, ...VORSCHAU }; for (const v of [-4.4, 4.4]) bau(new CylinderGeometry(0.1, 0.13, 3.9, 10), '#fff6e2', v, 1.95, 0.25);
  const inseltore = INSELN.flatMap((ins) => {
    const { licht, glut: gl, zeichen, platz, hoch, zurueck } = INSELART[ins.id]; const erste = inseln.find((x) => x.id === ins.id); const glut = new MeshStandardMaterial({ color: licht, emissive: gl, emissiveIntensity: 0.6, roughness: 0.25 });
    tafel(schildbild(erste.torfarbe, [[zurueck ? `${zurueck} ${zeichen} ${erste.kurz || erste.insel}` : `${zeichen} ${erste.insel}`, 70, 100]]), 2.7, platz, hoch, 0.8);
    const x = ins.dir.x * 38; const z = ins.dir.z * 38; for (const v of [-1, 1]) { const px = x - ins.dir.z * v * 3; const pz = z + ins.dir.x * v * 3; bau(new CylinderGeometry(0.3, 0.38, 5.4, 16), '#fff6e2', px, 2.7, pz); bau(new SphereGeometry(0.5, 16, 12), gl, px, 5.8, pz); } tafel(schildbild(erste.torfarbe, [[erste.insel, 78, 100]]), 6, x, 6.6, z);
    return ins.tore.map((t) => {
      const insel = inseln.find((q) => q.id === t.id); const male = MALER[t.id]; const g = new Group(); g.position.set(t.x, 0, t.z); g.rotation.y = t.dreh; szene.add(g); netz(bogen[0], goldton, 0, 0, 0, g); netz(bogen[1], stein, 0, 0, 0, g); netz(torglut, glut, 0, 0, 0, g); const stern = netz(new OctahedronGeometry(0.55), glut, 0, 7.05, 0.25, g);
      const l = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }); male(l, 1.6); const map = new CanvasTexture(l); map.colorSpace = SRGBColorSpace; netz(new CircleGeometry(2.85, 48), new MeshBasicMaterial({ map, side: DoubleSide, fog: false }), 0, 3.5, 0, g);
      const st = sterne(t.id); tafel(schildbild(insel.torfarbe, [[insel.name, 84, 74], [[0, 1, 2].map((n) => (st[n] ? '★' : '☆')).join(' '), 62, 150, '#ffe94d']]), 6.2, t.x, 9, t.z); return { l, map, stern, t, male };
    });
  });
  { const tor = baueRenntor({ faerbe, leinwandbild, bild: rennbild.src }); tor.g.position.set(RENNTOR.x, 0, RENNTOR.z); tor.g.rotation.y = RENNTOR.dreh; szene.add(tor.g); beweglich.push(tor.bewege); }
  const pfeil = netz(new ConeGeometry(0.75, 1.5, 4).rotateX(Math.PI), new MeshStandardMaterial({ color: '#ffe94d', emissive: '#c08a00', roughness: 0.3 }), 0, 0, 0);
  const statisch = netz(mergeGeometries(teile), bunt); statisch.matrixAutoUpdate = false; await atem();

  // Lichtfunken, Schatten, schwebende Zellen, Staub beim Laufen.
  const funken = viele(new OctahedronGeometry(0.42), new MeshStandardMaterial({ color: '#ffc400', emissive: '#e07a00', emissiveIntensity: 0.55, metalness: 0.35, roughness: 0.2, flatShading: true }), h.funken.length);
  const schatten = viele(new CircleGeometry(1, 24).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#20304a', transparent: true, opacity: 0.34, depthWrite: false }), 2 + 9);
  const blasen = viele(new SphereGeometry(1, 16, 12), new MeshStandardMaterial({ color: '#d6f4ff', transparent: true, opacity: 0.4, roughness: 0.2 }), 26); const blasenort = Array.from({ length: 26 }, () => { const a = zufall() * 6.283; const m = 50 + zufall() * 70; return [Math.cos(a) * m, -8 + zufall() * 46, Math.sin(a) * m, 1.5 + zufall() * 5]; }).map((b) => (INSELN.some((i) => b[0] * i.dir.x + b[2] * i.dir.z > 32) ? [b[0], b[1] + 34, b[2], b[3]] : b));
  const staubzahl = 60; const staub = viele(new IcosahedronGeometry(0.2, 0), new MeshBasicMaterial({ color: '#ffffff' }), staubzahl); const koerner = []; const bunte = ['#ffe94d', '#ff8a3d', '#25e0d0', '#ffffff']; const farbe = new Color();
  for (let i = 0; i < staubzahl; i += 1) staub.setColorAt(i, farbe.set('#ffffff'));
  const wirf = (x, y, z, n, kraft, art) => { for (let i = 0; i < n && koerner.length < staubzahl; i += 1) { const a = zufall() * 6.283; koerner.push({ x, y, z, vx: Math.cos(a) * kraft * zufall(), vy: kraft * (0.4 + zufall()), vz: Math.sin(a) * kraft * zufall(), rest: 0.8, f: art ? bunte[i % 4] : '#fff3dc' }); } };

  const held = baueZelle(); szene.add(held.g); const calli = baueCalli(); calli.g.scale.setScalar(0.92); szene.add(calli.g);
  const auge = new Vector3(); const blickziel = new Vector3(); const soll = new Vector3(); let anflug = ruhig ? 1 : 0; let zuletzt = 0; let laufzeit = 0; let bild = 0; let hochkant = false; let gross = 1;
  const kameraSoll = () => { const s = h.spieler; const weit = hochkant ? 10.5 : 9.2; soll.set(s.x + Math.sin(h.blick) * weit, Math.max(1.2, s.y + (hochkant ? 5.6 : 4.4)), s.z + Math.cos(h.blick) * weit); };
  await r.compileAsync(szene, kamera);

  return {
    groesse(b, hoehe, dpr) { r.setPixelRatio(Math.min(dpr, 2) * gross); r.setSize(b, hoehe, false); kamera.aspect = b / hoehe; hochkant = b < hoehe; kamera.fov = hochkant ? 66 : 54; kamera.updateProjectionMatrix(); },
    // Schwache Geräte zeichnen gröber, statt zu ruckeln. Zurück kommt false, wenn das schon geschehen ist.
    vereinfache() { if (gross <= 0.5) return false; gross -= 0.25; return true; },
    setze(neu) { h = neu; anflug = 1; zuletzt = 0; kameraSoll(); auge.copy(soll); blickziel.set(h.spieler.x, h.spieler.y + 1.9, h.spieler.z); },
    ereignis(e) {
      const s = h.spieler; if (e.art === 'funke') { const f = h.funken[e.i]; wirf(f.x, f.y, f.z, 14, 5, true); } if (e.art === 'landung') wirf(s.x, s.y + 0.1, s.z, 7, 2.2); if (e.art === 'feder') wirf(s.x, 0.6, s.z, 12, 5, true); if (e.art === 'krone' || e.alle) wirf(s.x, s.y + 1.5, s.z, 46, 9, true);
    },
    zeichne(zeit) {
      const dt = Math.min(0.05, Math.max(0.001, zeit - zuletzt || 0.016)); zuletzt = zeit; bild += 1; const s = h.spieler; const t = ruhig ? 0 : zeit; for (const f of beweglich) f(t);
      const tempo = Math.hypot(s.vx, s.vz); laufzeit += dt * tempo * 1.25; const gang = Math.min(1, tempo / 7) * (s.steht ? 1 : 0); const w1 = Math.sin(laufzeit); const stauch = s.steht ? 1 - s.federt * 0.18 + Math.sin(t * 3) * 0.015 : 1 + Math.min(0.16, Math.abs(s.vy) * 0.012);
      held.g.position.set(s.x, s.y, s.z); held.g.rotation.y = s.dreh; held.g.scale.set(FIGUR / Math.sqrt(stauch), FIGUR * stauch, FIGUR / Math.sqrt(stauch)); held.rumpf.position.y = 1.02 + Math.abs(Math.cos(laufzeit)) * 0.1 * gang; held.rumpf.rotation.set(gang * 0.13, 0, w1 * 0.07 * gang);
      held.fuesse.forEach((f, i) => { const v = i ? 1 : -1; f.position.set(v * 0.34, s.steht ? 0.16 + Math.max(0, w1 * v) * 0.3 * gang : 0.08, 0.05 - Math.cos(laufzeit) * v * 0.42 * gang); }); held.haende.forEach((f, i) => { const v = i ? 1 : -1; f.position.set(v * 0.98, s.steht ? -0.12 + Math.abs(w1) * 0.08 * gang : 0.55, 0.1 + Math.cos(laufzeit) * v * 0.45 * gang); });
      const lid = t % 4.1 < 0.12 ? 0.1 : 1; held.augen.forEach((a) => { a.scale.y = lid; }); if (gang > 0.6 && bild % 9 === 0) wirf(s.x, s.y + 0.1, s.z, 1, 1.1);
      const c = h.calli; calli.g.position.set(c.x, 1.44 + c.y, c.z); calli.g.rotation.y = c.dreh; const z = h.zielort; const neig = Math.sin(Math.atan2(z.x - c.x, z.z - c.z) - c.dreh); bewegeCalli(calli, dt, { zeit: t, pose: c.pose, seite: c.seite, nadel: -neig * 0.8, blick: [c.pose === 'zeigt' && t % 4 < 1.6 ? neig * 0.9 : 0, 0.15] });
      for (const q of tore) { q.stern.rotation.y = t * 1.1; if (q.sog) { q.sog.rotation.z = -t * 0.55; q.kranz.rotation.z = t * 0.35; } }
      for (const q of inseltore) { q.stern.rotation.y = t * 1.1; if (!ruhig && bild % 3 === 0 && Math.hypot(q.t.x - s.x, q.t.z - s.z) < 40) { q.male(q.l, t); q.map.needsUpdate = true; } }
      pfeil.position.set(z.x, 11.8 + Math.sin(t * 3.4) * 0.45, z.z); pfeil.rotation.y = t * 1.6;

      h.funken.forEach((f, i) => { const m = f.weg ? 0 : 1; const y = f.y + Math.sin(t * 2.6 + i) * 0.16; stelle(funken, i, f.x, y, f.z, m, 0, t * 2 + i, 0, m * 1.3); });
      rotplatz.forEach(([x, y, q, v], i) => stelle(rot, i, x, y + Math.sin(t * 0.9 + v) * 0.6, q, 1, v + t * 0.25, v * 2 + t * 0.3, 0)); haarplatz.forEach(([x, q], i) => stelle(haar, i, x, 0, q, 1, Math.sin(t * 2.1 + x * 0.5) * 0.28, 0, Math.cos(t * 2.1 + q * 0.5) * 0.18));
      guteplatz.forEach(([x, q], i) => { const y = Math.abs(Math.sin(t * 2.6 + i)) * 0.7; stelle(gute, i, x, 0.45 + y, q, 1, 0, i + Math.sin(t + i) * 0.5, Math.sin(t * 5 + i) * 0.12); stelle(schatten, 2 + i, x, 0.03, q, 0.6 - y * 0.25); }); blasenort.forEach(([x, y, q, m], i) => stelle(blasen, i, x, y + Math.sin(t * 0.35 + i) * 2.4, q, m));
      const grund = h.grund || 0; stelle(schatten, 0, s.x, grund + 0.04, s.z, Math.max(0.35, 0.95 - (s.y - grund) * 0.07)); stelle(schatten, 1, c.x, c.y + 0.035, c.z, 0.85 - calli.jetzt.y * 0.4);
      platten.forEach((p, i) => { p.rotation.y = t * 0.25 * (i % 2 ? 1 : -1); }); krone.visible = !h.krone || h.jubel > h.zeit; krone.scale.setScalar(h.krone ? 0.62 : 1); krone.position.set(GIPFEL.x, h.krone ? s.y + held.rumpf.position.y + 0.98 : GIPFEL.y + 1.5 + Math.sin(t * 2) * 0.2, GIPFEL.z); if (h.krone) { krone.position.x = s.x; krone.position.z = s.z; } krone.rotation.y = t * 1.3;
      matten.forEach((m, i) => { const q = h.zeit - (h.trampoline[i].takt ?? -9); m.scale.y = q < 0.7 ? 1 - Math.cos(q * 20) * Math.exp(-q * 6) * 0.9 : 1; }); statuen.forEach(({ m, kennt }, i) => { m.rotation.y = kennt ? t * 0.7 : i; m.position.y = 2.5 + (kennt ? Math.sin(t * 1.7 + i) * 0.14 : 0); });
      let nah = 0; let weite = 99; tore.forEach((q, i) => { const d = Math.hypot(TORE[i].x - s.x, TORE[i].z - s.z); if (d < weite) { weite = d; nah = i; } }); const vor = tore[ruhig ? -1 : nah]; if (vor?.offen && bild % 4 === 0 && weite < 34) { zeichneSzene(vor.l, vor.w, erreger, t); vor.map.needsUpdate = true; }
      for (let i = koerner.length - 1; i >= 0; i -= 1) { const k = koerner[i]; k.rest -= dt; k.vy -= 14 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt; if (k.rest <= 0) koerner.splice(i, 1); } koerner.forEach((k, i) => { stelle(staub, i, k.x, k.y, k.z, k.rest * 1.3, k.rest * 9, k.rest * 7); staub.setColorAt(i, farbe.set(k.f)); }); staub.count = koerner.length; if (staub.instanceColor) staub.instanceColor.needsUpdate = true;

      // Zu Beginn begrüßen einen beide aus der Nähe, dann fährt die Kamera zurück und zeigt die Welt.
      kameraSoll(); if (anflug < 1) { anflug = Math.min(1, anflug + dt / 3.4); const e = Math.max(0, (anflug - 0.35) / 0.65); const q = e * e * (3 - 2 * e); const m = hochkant ? 6.6 : 5.2; auge.set(s.x + 1.1 + Math.sin(h.blick) * m, s.y + 2, s.z + Math.cos(h.blick) * m).lerp(soll, q); }
      const nahe = 1 - Math.exp(-dt * 8); auge.lerp(soll, nahe); if (anflug < 1) blickziel.set(s.x + 1.1 * (1 - anflug), s.y + 1.4 + anflug * 0.8, s.z - 2.4 * anflug); else blickziel.lerp(pos.set(s.x - Math.sin(h.blick) * 2.4, s.y + (hochkant ? 2.4 : 2.2), s.z - Math.cos(h.blick) * 2.4), 1 - Math.exp(-dt * 5)); kamera.position.copy(auge); kamera.lookAt(blickziel);
      sonne.position.set(s.x + Math.sin(h.blick - 0.6) * 20, 30, s.z + Math.cos(h.blick - 0.6) * 20); sonne.target.position.set(s.x, 0, s.z); sonne.target.updateMatrixWorld();
      r.render(szene, kamera);
    },
    ort(x, y, z) { pos.set(x, y, z).project(kamera); return [(pos.x + 1) / 2, (1 - pos.y) / 2]; },
    zerstoere() { for (const t of Object.values(calli.muender)) t.dispose(); raeumeAuf(szene, r); },
  };
}

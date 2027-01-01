// Baukasten: Materialien, Hindernisse und feste Teile, die zu wenigen Zeichenaufrufen verschmelzen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const c = new THREE.Color();
const lader = new THREE.TextureLoader();
export function bildTextur(url, fertig) { const t = lader.load(url, (x) => fertig?.(x)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export function leinwand(w, h, mal) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; mal(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
export const SERIF = 'Baskerville,"Baskerville Old Face",Georgia,serif', SANS = 'Inter,"Segoe UI",system-ui,sans-serif';
export const F = { gold: '#e6b85c', creme: '#efe8d4', nacht: '#0a1a20', mint: '#8fd9ae', blau: '#8fc4ea', koralle: '#f0906f', violett: '#bba6e6' };

let _glanz; export const glanz = () => (_glanz ||= leinwand(128, 128, (g) => { const v = g.createRadialGradient(64, 64, 0, 64, 64, 64); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(.25, 'rgba(255,255,255,.42)'); v.addColorStop(.6, 'rgba(255,255,255,.09)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 128, 128); }));

function kachel(meter, malen, farbraum = true) {
  const t = leinwand(1024, 1024, malen); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData.meter = meter; if (!farbraum) t.colorSpace = THREE.NoColorSpace; return t;
}
export class Bau {
  constructor(szene) {
    this.szene = szene; this.eimer = new Map(); this.hindernisse = []; this.dinge = []; this.orte = []; this.laufend = []; this.karussells = []; this.lampen = []; this.grund = .5;
    const S = (o) => new THREE.MeshStandardMaterial({ envMapIntensity: 1, ...o }), M = ({ roughness, metalness, ...o }) => new THREE.MeshBasicMaterial(o); // matte Flächen: das Licht ist schon eingerechnet
    this.mat = {
      plain: M({ vertexColors: true, roughness: .62 }),
      metall: S({ vertexColors: true, roughness: .3, metalness: .85 }),
      leucht: new THREE.MeshBasicMaterial({ vertexColors: true }),
      dielen: M({ vertexColors: true, map: kachel(4, (g) => { g.fillStyle = '#cdb08c'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 16; i++) { const y = i * 64, v = Math.floor(rnd() * 1024); for (const [x, w] of [[v, 560], [v + 560, 464]]) for (const o of [-1024, 0, 1024]) { g.fillStyle = ['rgba(120,70,30,.20)', 'rgba(255,214,150,.13)', 'rgba(150,92,46,.14)', 'rgba(255,226,170,.05)'][(i * 3 + (w > 500 ? 1 : 0)) % 4]; g.fillRect(x + o, y, w, 64); g.fillStyle = 'rgba(58,30,12,.6)'; g.fillRect(x + o, y, 2.5, 64); } for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(${k % 3 ? '92,50,20' : '255,220,160'},${.05 + rnd() * .1})`; g.lineWidth = .8 + rnd() * 1.4; const y2 = y + 3 + rnd() * 58; g.beginPath(); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y2 + Math.sin(x * 6.283 / 1024 * 2 + k) * 2); g.stroke(); } g.fillStyle = 'rgba(52,26,10,.62)'; g.fillRect(0, y, 1024, 2.5); } }), roughness: .72 }),
      holz: M({ vertexColors: true, map: kachel(2.4, (g) => { g.fillStyle = '#cbb190'; g.fillRect(0, 0, 1024, 1024); for (let y = 0; y < 1024; y += 4) { const w = Math.sin(y * 6.283 / 1024 * 3) * 14; g.strokeStyle = `rgba(${rnd() > .45 ? '104,62,28' : '255,226,178'},${.05 + rnd() * .16})`; g.lineWidth = 1 + rnd() * 3; g.beginPath(); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + w * Math.sin(x * 6.283 / 1024)); g.stroke(); } }), roughness: .55 }),
      putz: M({ vertexColors: true, map: kachel(3, (g) => { g.fillStyle = '#f4ece0'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? 'rgba(120,90,60,.035)' : 'rgba(255,255,255,.07)'; g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 1024, 4 + rnd() * 26, 2 + rnd() * 7, rnd() * 3, 0, 7); g.fill(); } }), roughness: .95 }),
      stoff: M({ vertexColors: true, map: kachel(.6, (g) => { g.fillStyle = '#d8d2c8'; g.fillRect(0, 0, 1024, 1024); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { g.fillStyle = (x + y) % 2 ? `rgba(255,255,255,${.3 + rnd() * .3})` : `rgba(80,66,52,${.12 + rnd() * .13})`; g.fillRect(x * 16 + 1, y * 16 + 1, 14, 14); } }), roughness: 1 }),
      gruen: M({ vertexColors: true, map: kachel(2.5, (g) => { g.fillStyle = '#8a985c'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 9000; i++) { g.strokeStyle = ['rgba(40,70,30,.28)', 'rgba(190,212,120,.25)', 'rgba(96,130,66,.4)'][i % 3]; g.lineWidth = 2; const x = rnd() * 1024, y = rnd() * 1024; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 16 - 8, y - 8 - rnd() * 14); g.stroke(); } }), roughness: 1 }),
      stein: M({ vertexColors: true, map: kachel(3, (g) => { g.fillStyle = '#6f6153'; g.fillRect(0, 0, 1024, 1024); for (let y = 0; y < 8; y++) for (let x = -1; x < 6; x++) { const w = 204.8, X = x * w + (y % 2) * w / 2, f = 150 + rnd() * 70; for (const o of [0, 1024]) { g.fillStyle = `rgb(${f + 22},${f + 6},${f - 16})`; if (X + o < 1024 + w) { g.beginPath(); g.roundRect(X + 5 + (x < 0 ? 0 : 0), y * 128 + 5, w - 10, 118, 22); g.fill(); } if (x >= 0) break; } } for (let i = 0; i < 4000; i++) { g.fillStyle = i % 2 ? 'rgba(60,44,30,.08)' : 'rgba(255,240,220,.07)'; g.beginPath(); g.arc(rnd() * 1024, rnd() * 1024, 2 + rnd() * 8, 0, 7); g.fill(); } }), roughness: .92 }),
      blatt: M({ vertexColors: true, roughness: .7, side: THREE.DoubleSide }),
      gold: S({ vertexColors: true, color: '#d9a95a', roughness: .32, metalness: .9 }),
      fleck: new THREE.MeshBasicMaterial({ map: glanz(), color: '#1c0d04', transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
      fels: M({ vertexColors: true, map: kachel(14, (g) => { g.fillStyle = '#4a4a49'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 5200; i++) { const r = rnd() * 9 + 1; g.fillStyle = i % 2 ? 'rgba(18,24,28,.16)' : 'rgba(190,182,164,.09)'; g.beginPath(); g.arc(rnd() * 1024, rnd() * 1024, r, 0, 7); g.fill(); } }), roughness: .95 }),
      glas: S({ color: '#ffe9c8', roughness: .06, metalness: .1, transparent: true, opacity: .06, side: THREE.DoubleSide, depthWrite: false }),
    };
  }
  lege(name, geo, matrix) {
    let farbe = '#ffffff'; // '#..' Farbe, '*' leuchtend, '%' metallisch, 'stoff:#..' getönter Stoff
    if (name[0] === '#') { farbe = name; name = 'plain'; } else if (name[0] === '*') { farbe = name.slice(1); name = 'leucht'; } else if (name[0] === '%') { farbe = name.slice(1); name = 'metall'; } else if (name.includes(':')) [name, farbe] = name.split(':');
    geo = geo.index ? geo.toNonIndexed() : geo.clone(); const n = geo.attributes.position.count;
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k); if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    c.set(farbe); const f = new Float32Array(n * 3); for (let i = 0; i < n; i++) { f[i * 3] = c.r; f[i * 3 + 1] = c.g; f[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(f, 3));
    geo.applyMatrix4(matrix);
    const k = `${name}|${this.stueck || 0}`; if (!this.eimer.has(k)) this.eimer.set(k, []); this.eimer.get(k).push(geo); // je Ort getrennt, damit Unsichtbares wegfällt
  }
  // Lampenlicht wird je Raum einmal in die Farben gerechnet: warmes Licht ohne laufende Kosten
  backe(g, ort, name) {
    const st = name === 'gold' || name === 'metall' ? 1 : 1.02, l = this.lampen.filter((x) => x.ort === ort), p = g.attributes.position.array, n = g.attributes.normal.array, f = g.attributes.color.array;
    for (let i = 0; i < p.length; i += 3) { const h = this.grund * (.86 + .2 * n[i + 1] + .26 * Math.max(0, n[i] * .3 + n[i + 1] * .8 + n[i + 2] * .4)); let r = h, q = h * .97, b = h * .94; for (const k of l) { const x = k.x - p[i], y = k.y - p[i + 1], z = k.z - p[i + 2], d = x * x + y * y + z * z, w = Math.max(0, .3 + .7 * (x * n[i] + y * n[i + 1] + z * n[i + 2]) / Math.sqrt(d + .01)) * k.kraft / (1 + d * .32); r += w * k.f.r; q += w * k.f.g; b += w * k.f.b; } f[i] *= Math.min(r, 2.1) * st; f[i + 1] *= Math.min(q, 2.1) * st; f[i + 2] *= Math.min(b, 2.1) * st; }
  }
  fertig(nur) {
    for (const [k, liste] of [...this.eimer]) {
      const [name, ort] = k.split('|'); if (nur && ort !== nur) continue; this.eimer.delete(k);
      const n = new THREE.Mesh(mergeGeometries(liste), this.mat[name]); liste.forEach((x) => x.dispose());
      if (!['leucht', 'glas', 'fleck'].includes(name)) this.backe(n.geometry, ort, name); n.geometry.computeBoundingSphere(); n.userData.stueck = k; n.userData.ort = ort; n.matrixAutoUpdate = false; n.receiveShadow = !['leucht', 'glas', 'fleck'].includes(name); n.castShadow = false; if (name === 'glas') n.renderOrder = 5; if (name === 'fleck') n.renderOrder = 1;
      this.szene.add(n);
    }
  }
  rahmen(x, z, th = 0) { return new Rahmen(this, x, z, th); }
}

class Rahmen {
  constructor(bau, x, z, th) { this.bau = bau; this.x = x; this.z = z; this.th = th; this.basis = new THREE.Matrix4().makeRotationY(th).setPosition(x, 0, z); }
  welt(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.basis); }
  form(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { this.bau.lege(mat, geo, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z).premultiply(this.basis)); return this; }
  // Freie Fläche, fein genug unterteilt für das eingerechnete Licht; nach = Punkt, zu dem sie zeigt
  feld(mat, f, nu, nv, nach) {
    const p = [], u = [], ix = [], t = this.bau.mat[mat.split(':')[0]]?.map?.userData.meter || 1; let weg = 0;
    for (let j = 0; j <= nv; j++) { let vor = null; weg = 0; for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); if (vor) weg += Math.hypot(q[0] - vor[0], q[2] - vor[2]); vor = q; p.push(...q); u.push(q, weg); } }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b + 1, a, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const n = g.attributes.normal, m = Math.floor(n.count / 2);
    if (n.getX(m) * (nach[0] - p[m * 3]) + n.getY(m) * (nach[1] - p[m * 3 + 1]) + n.getZ(m) * (nach[2] - p[m * 3 + 2]) < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.computeVertexNormals(); }
    const uv = new Float32Array(n.count * 2), flach = Math.abs(g.attributes.normal.getY(m)) > .6; for (let i = 0; i < n.count; i++) { uv[i * 2] = (flach ? p[i * 3] : u[i * 2 + 1]) / t; uv[i * 2 + 1] = (flach ? p[i * 3 + 2] : p[i * 3 + 1]) / t; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return this.form(mat, g);
  }
  fleck(x, z, rx, rz = rx, ry = 0) { return this.form('fleck', new THREE.PlaneGeometry(rx * 2, rz * 2).rotateX(-Math.PI / 2), x, .018, z, 0, ry); }
  lampe(x, y, z, kraft = 1, farbe = '#ffb469', schein = 1.5, op = .5) { const p = this.welt(x, y, z); this.bau.lampen.push({ x: p.x, y: p.y, z: p.z, kraft, f: new THREE.Color(farbe).lerp(new THREE.Color('#fff1dd'), .62), ort: String(this.bau.stueck || 0) }); if (schein) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glanz(), color: farbe, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.copy(p); s.scale.setScalar(schein); s.renderOrder = 7; s.userData.ort = String(this.bau.stueck || 0); this.bau.szene.add(s); } return this; }
  kiste(mat, w, h, d, x, y, z, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d), t = this.bau.mat[mat.split(':')[0]]?.map;
    if (t) { const s = t.userData.meter, uv = g.attributes.uv, dim = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const [a, b] = dim[i >> 2]; uv.setXY(i, uv.getX(i) * a / s + x * .13, uv.getY(i) * b / s + y * .17); } }
    this.form(mat, g, x, y + h / 2, z, 0, o.ry || 0); if (o.fest) this.sperre(w, h, d, x, y, z, o); return this;
  }
  zylinder(mat, r1, r2, h, x, y, z, seg = 32, fest) { this.form(mat, new THREE.CylinderGeometry(r1, r2, h, seg), x, y + h / 2, z); if (fest) this.rund(Math.max(r1, r2), h, x, y, z); return this; }
  scheibe(mat, r, y, r0 = 0, x = 0, z = 0) {
    const g = r0 ? new THREE.RingGeometry(r0, r, 96) : new THREE.CircleGeometry(r, 96), m = this.bau.mat[mat.split(':')[0]]?.map?.userData.meter;
    if (m) { const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / m + this.x * .01, p.getY(i) / m); }
    return this.form(mat, g, x, y, z, -Math.PI / 2);
  }
  reif(mat, r, dick, x, y, z, rx = Math.PI / 2, ry = 0, bogen = Math.PI * 2) { return this.form(mat, new THREE.TorusGeometry(r, dick, dick < .06 ? 5 : 10, Math.max(24, Math.min(96, Math.round(r * 7))), bogen), x, y, z, rx, ry); }
  rohr(mat, punkte, dick, teile = 40, seiten = dick < .06 ? 4 : 9) { return this.form(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte.map((p) => new THREE.Vector3(...p))), teile, dick, seiten)); }
  // Hindernisse: gedrehte Kästen oder Kreise
  sperre(w, h, d, x, y, z, { ry = 0, wand = false } = {}) { const p = this.welt(x, y, z), a = this.th + ry; this.bau.hindernisse.push({ x: p.x, z: p.z, w: w / 2, d: d / 2, c: Math.cos(a), s: Math.sin(a), y0: y, y1: y + h, wand }); }
  rund(r, h, x, y, z) { const p = this.welt(x, y, z); this.bau.hindernisse.push({ x: p.x, z: p.z, r, y0: y, y1: y + h }); }
  haenge(o, x, y, z, ry = 0) { o.userData.ort ??= String(this.bau.stueck || 0); o.position.copy(this.welt(x, y, z)); o.rotation.y = this.th + ry; this.bau.szene.add(o); return o; }
  // Leuchtende Schrift ohne Schildkasten
  schrift(text, w, h, x, y, z, { fg = '#fff1cf', ry = 0, serif = true, klein = '', schein = F.gold } = {}) {
    const px = Math.min(2048, Math.round(w * 220)), py = Math.round(px * h / w);
    const t = leinwand(px, py, (g) => {
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
      const zeile = (txt, my, s, art) => { g.font = `${s}px ${art}`; const b = g.measureText(txt).width; if (b > px * .9) { s *= px * .9 / b; g.font = `${s}px ${art}`; } g.shadowColor = schein; g.shadowBlur = s * .28; g.fillText(txt, px / 2, my); g.shadowBlur = 0; g.fillText(txt, px / 2, my); };
      if (klein) { zeile(text, py * .38, py * .5, serif ? SERIF : SANS); zeile(klein, py * .82, py * .2, SANS); } else zeile(text, py * .5, py * .66, serif ? SERIF : SANS);
    });
    const n = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide })); n.renderOrder = 6; return this.haenge(n, x, y, z, ry);
  }
  ding(x, y, z, name, auf, r = 2.4) { this.bau.dinge.push({ p: this.welt(x, y, z), name, auf, r }); }
}

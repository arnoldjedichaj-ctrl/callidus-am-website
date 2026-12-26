// Stufe 3 „Klarheit“: dieselbe Welt in echtem 3D. Wird erst bei Bedarf geladen.
import {
  AdditiveBlending, AmbientLight, BackSide, BufferAttribute, CanvasTexture, CapsuleGeometry, CircleGeometry, Color, ConeGeometry,
  CylinderGeometry, DirectionalLight, DynamicDrawUsage, Fog, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh,
  Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, PerspectiveCamera, PointLight, Quaternion,
  RepeatWrapping, RingGeometry, Scene, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, Vector3, WebGLRenderer, Euler,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { helferPositionen, naechsteGefahr, WELT_RADIUS, artErkennbar } from '../regeln.js';
import { symbolbild, symbolzustand } from './symbole.js';
import { zeichneGesicht } from './weich.js';
import { baueCalli as baueFigur, bewegeCalli } from './calli3d.js';

const faerbe = (geo, farbe) => {
  const g = geo.index ? geo.toNonIndexed() : geo; const f = new Color(farbe); const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) a.set([f.r, f.g, f.b], i * 3);
  g.setAttribute('color', new BufferAttribute(a, 3)); g.deleteAttribute('uv');
  return g;
};
const heller = (f, t) => `#${new Color(f).lerp(new Color('#ffffff'), t).getHexString()}`;

// Gleichmäßig verteilte Richtungen auf der Kugel (Fibonacci-Spirale).
const richtungen = (n) => Array.from({ length: n }, (_, i) => {
  const y = 1 - (2 * i + 1) / n; const r = Math.sqrt(1 - y * y); const a = i * 2.39996;
  return new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
});
const stelle = (geo, richtung, weite) => {
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), richtung);
  return geo.applyMatrix4(new Matrix4().compose(richtung.clone().multiplyScalar(weite), q, new Vector3(1, 1, 1)));
};

export function erregerForm(typ, r, f, fein = 1) {
  const teile = [];
  if (typ === 'rhino') {
    teile.push(faerbe(new IcosahedronGeometry(r * 0.85, 1), f));
    richtungen(14).forEach((d) => teile.push(faerbe(stelle(new SphereGeometry(r * 0.24, 7, 5), d, r * 0.8), heller(f, 0.3))));
  } else if (typ === 'influenza') {
    teile.push(faerbe(new SphereGeometry(r * 0.82, 14 * fein, 10 * fein), f));
    richtungen(fein > 1 ? 70 : 20).forEach((d, i) => {
      const spitze = i % 4 === 0 ? '#84d7ff' : heller(f, 0.45);
      const d1 = r * (fein > 1 ? 0.045 : 0.09);
      teile.push(faerbe(stelle(new CylinderGeometry(d1 * 0.6, d1, r * 0.34, 5), d, r * 0.95), spitze));
      teile.push(faerbe(stelle(new SphereGeometry(d1 * 1.5, 6, 4), d, r * 1.14), spitze));
    });
  } else if (typ === 'rota') {
    teile.push(faerbe(new SphereGeometry(r * 0.8, 12, 9), f), faerbe(new TorusGeometry(r * 0.84, r * 0.13, 6, 18).rotateX(Math.PI / 2), heller(f, 0.6)));
    richtungen(18).forEach((d) => teile.push(faerbe(stelle(new CylinderGeometry(r * 0.09, r * 0.06, r * 0.34, 5), d, r * 0.92), heller(f, 0.45))));
  } else if (typ === 'noro') {
    teile.push(faerbe(new IcosahedronGeometry(r * 0.86, 2), f));
    richtungen(fein > 1 ? 32 : 14).forEach((d) => teile.push(faerbe(stelle(new CylinderGeometry(r * 0.2, r * 0.14, r * 0.18, 7), d, r * 0.88), '#0a6f7a')));
  } else if (typ === 'campylo') {
    for (let i = 0; i < 11; i += 1) { const t = i / 10 - 0.5; const g = new SphereGeometry(r * 0.3, 8, 6); g.translate(t * r * 2.1, Math.sin(t * 9) * r * 0.36, Math.cos(t * 9) * r * 0.36); teile.push(faerbe(g, i % 2 ? f : heller(f, 0.2))); }
  } else if (typ === 'staph' || typ === 'mrsa') {
    richtungen(11).forEach((d, i) => { const g = new SphereGeometry(r * 0.42, 10 * fein, 8 * fein); g.translate(d.x * r * 0.62, d.y * r * 0.62, d.z * r * 0.62); teile.push(faerbe(g, i % 3 ? f : heller(f, 0.25))); });
    if (typ === 'mrsa') richtungen(20).forEach((d) => teile.push(faerbe(stelle(new ConeGeometry(r * 0.1, r * 0.5, 5), d, r * 1.12), '#ffd6ff')));
  } else if (typ === 'pilz') {
    teile.push(faerbe(new IcosahedronGeometry(r * 0.42, 1), f));
    richtungen(fein > 1 ? 22 : 11).forEach((d, i) => { const h = i % 2 ? f : heller('#8f7bff', 0.45); teile.push(faerbe(stelle(new CylinderGeometry(r * 0.09, r * 0.14, r * 0.8, 5), d, r * 0.6), h), faerbe(stelle(new SphereGeometry(r * 0.2, 7, 5), d, r * 1.02), h)); });
  } else if (typ === 'pneumo') {
    [-1, 1].forEach((v) => { const g = new SphereGeometry(r * 0.6, 12, 9); g.scale(1.1, 0.95, 0.95); g.translate(v * r * 0.52, 0, 0); teile.push(faerbe(g, v < 0 ? f : heller(f, 0.18))); });
  } else {
    const g = new CapsuleGeometry(r * 0.48, r * 1.15, 5, 10); g.rotateZ(Math.PI / 2); teile.push(faerbe(g, f));
    richtungen(9).forEach((d) => { const h = new ConeGeometry(r * 0.05, r * 0.4, 4); teile.push(faerbe(stelle(h, d, r * 0.6), heller(f, 0.4))); });
  }
  const g = mergeGeometries(teile); g.computeVertexNormals();
  return g;
}

function bodenbild(farben) {
  const alpha = (hex, a) => `${hex}${Math.round(Math.min(1, a) * 255).toString(16).padStart(2, '0')}`; const licht = heller(farben.zelle, 0.22);
  const l = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }); const c = l.getContext('2d');
  c.fillStyle = farben.boden; c.fillRect(0, 0, 512, 512);
  let saat = 9; const z = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
  for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) {
    const px = x * 64 + (y % 2) * 32; const py = y * 64 + 32; const t = z() * 0.2;
    for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
      const g = c.createRadialGradient(px + ox - 8, py + oy - 8, 3, px + ox, py + oy, 36);
      g.addColorStop(0, alpha(licht, 0.55 + t)); g.addColorStop(0.75, alpha(farben.zelle, 0.38 + t)); g.addColorStop(1, alpha(farben.boden, 0));
      c.fillStyle = g; c.beginPath(); c.arc(px + ox, py + oy, 36, 0, 7); c.fill();
    }
  }
  const t = new CanvasTexture(l); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(5, 5); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Derselbe Calli wie in der Körperwelt. Hier gibt es keine Spiegelumgebung, darum weniger Metall.
function baueCalli() {
  const figur = baueFigur(); const g = new Group(); figur.g.scale.setScalar(15); g.add(figur.g);
  figur.g.traverse((o) => { if (o.material?.metalness > 0.3) { o.material.metalness = 0.12; o.material.roughness = 0.4; } });
  // Der Zeiger liegt als flacher Pfeil unter Calli und weist die Richtung am Boden.
  const nadel = new Group();
  const rot = new Mesh(new ConeGeometry(5, 26, 4).rotateX(Math.PI / 2).translate(0, 0, 46), new MeshBasicMaterial({ color: '#ff2a1f', depthTest: false }));
  rot.scale.y = 0.25; rot.renderOrder = 5; nadel.add(rot);
  return { g, nadel, figur };
}

// Baut in kleinen Schritten auf, damit die laufende Runde dabei nicht stehen bleibt.
const atem = () => new Promise((weiter) => { setTimeout(weiter, 20); });

export async function erstelleRaum(leinwand, welt) {
  const r = new WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' });
  await atem();
  const { farben } = welt.region; const bossart = welt.region.boss; const bd = welt.erreger[bossart].boss; const markiert = {};
  const szene = new Scene(); szene.background = new Color(farben.nacht); szene.fog = new Fog(farben.nacht, 700, 1400);
  const kamera = new PerspectiveCamera(46, 1, 10, 2200);
  szene.add(new HemisphereLight('#ffffff', farben.boden, 1.9), new AmbientLight('#ffffff', 0.25));
  const sonne = new DirectionalLight('#fff0dd', 2.2); sonne.position.set(-0.6, 1, 0.5); szene.add(sonne);
  const licht = new PointLight('#a8ffd8', 5200, 330, 1.7); szene.add(licht);

  const boden = new Mesh(new CircleGeometry(WELT_RADIUS, 72).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: bodenbild(farben), roughness: 0.75 }));
  szene.add(boden);
  const wand = new Mesh(new TorusGeometry(WELT_RADIUS + 26, 46, 14, 90).rotateX(Math.PI / 2), new MeshStandardMaterial({ color: farben.rand, roughness: 0.6 })); szene.add(wand);
  // Flimmerhärchen am Rand der Atemwege.
  const haare = new InstancedMesh(new ConeGeometry(5, 74, 5).translate(0, 37, 0), new MeshStandardMaterial({ color: heller(farben.rand, 0.35), roughness: 0.7 }), 150);
  szene.add(haare);
  await atem();

  const m4 = new Matrix4(); const pos = new Vector3(); const quat = new Quaternion(); const gr = new Vector3(); const euler = new Euler(); const farbe = new Color();
  const setze = (mesh, i, x, y, z, s = 1, rx = 0, ry = 0, rz = 0, sy = s) => {
    m4.compose(pos.set(x, y, z), quat.setFromEuler(euler.set(rx, ry, rz)), gr.set(s, sy, s)); mesh.setMatrixAt(i, m4);
  };
  const viele = (geo, mat, n, ordnung = 0) => { const m = new InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.renderOrder = ordnung; szene.add(m); return m; };
  const fertig = (m, n) => { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };

  const koerper = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.02 });
  const formen = {};
  for (const [typ, d] of Object.entries(welt.erreger)) { formen[typ] = viele(erregerForm(typ, d.radius, d.farbe), koerper(), 160); await atem(); }
  const boss = new Mesh(erregerForm(bossart, 64, '#ffffff', 2), koerper()); boss.visible = false; szene.add(boss);
  await atem();
  const zellen = viele(new SphereGeometry(30, 20, 14).scale(1, 0.62, 1), new MeshStandardMaterial({ roughness: 0.35, transparent: true, opacity: 0.86 }), 20);
  const kerne = viele(new SphereGeometry(11, 12, 8), new MeshStandardMaterial({ color: '#8d2f63', roughness: 0.5 }), 20);
  const flach = (geo, f, o = 0.9) => viele(geo.rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: f, transparent: true, opacity: o, depthWrite: false }), 160, 1);
  const schatten = flach(new CircleGeometry(1, 16), '#26051f', 0.38);
  const kreise = flach(new RingGeometry(0.88, 1, 24), '#ffe28c'); const dreiecke = flach(new RingGeometry(0.86, 1.05, 3, 1, Math.PI / 2), '#ffa0c8');
  markiert.virus = dreiecke; markiert.bakterium = kreise; markiert.pilz = flach(new RingGeometry(0.88, 1.08, 4, 1, Math.PI / 4), '#5dffa0');
  const geflecht = flach(new CircleGeometry(1, 28), '#ece6ff', 0.5); const warnung = flach(new RingGeometry(0.9, 1, 32), '#ffffff', 0.85);
  const kugeln = viele(new SphereGeometry(11, 10, 8), new MeshBasicMaterial({ color: '#1a0026' }), 160);
  const blase = new Mesh(new SphereGeometry(1, 24, 16), new MeshBasicMaterial({ color: '#e6c8ff', transparent: true, opacity: 0.4, depthWrite: false })); blase.visible = false; szene.add(blase);
  const schilde = viele(new IcosahedronGeometry(1, 1), new MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.55 }), 160);
  const schuesse = viele(new SphereGeometry(5, 8, 6), new MeshBasicMaterial({ color: '#d8fff0' }), 220);
  const tropfen = viele(new OctahedronGeometry(6), new MeshStandardMaterial({ color: '#ffd069', emissive: '#a86a10', roughness: 0.25 }), 400);
  const funken = viele(new SphereGeometry(1, 6, 5), new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending }), 260);
  const helfer = viele(new SphereGeometry(12, 14, 10), new MeshStandardMaterial({ color: '#84d7ff', roughness: 0.3 }), 6);
  const ringe = Array.from({ length: 8 }, () => { const m = new Mesh(new RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), new MeshBasicMaterial({ transparent: true, depthWrite: false })); m.visible = false; szene.add(m); return m; });

  const schilder = new Map();
  for (const k of welt.karten) {
    const map = new CanvasTexture(symbolbild(k)); map.colorSpace = SRGBColorSpace;
    const m = new Sprite(new SpriteMaterial({ map, depthTest: false, fog: false })); m.visible = false; m.renderOrder = 4; szene.add(m); schilder.set(k.id, m);
  }
  await atem();
  const glatt = new IcosahedronGeometry(18, 6); glatt.deleteAttribute('uv'); glatt.deleteAttribute('normal');
  const spielerGeo = mergeVertices(glatt, 0.01); const p = spielerGeo.attributes.position;
  for (let i = 0; i < p.count; i += 1) { pos.fromBufferAttribute(p, i); const n = pos.clone().normalize(); pos.addScaledVector(n, Math.sin(n.x * 6) * Math.cos(n.y * 5) * Math.sin(n.z * 6 + 1) * 3); p.setXYZ(i, pos.x, pos.y, pos.z); }
  spielerGeo.computeVertexNormals();
  const spieler = new Group();
  spieler.add(new Mesh(spielerGeo, new MeshStandardMaterial({ color: '#8ff5c8', emissive: '#1c5e45', roughness: 0.3, transparent: true, opacity: 0.8 })));
  [[-5, 1, 3], [5, 2, 4], [1, -2, -5]].forEach(([x, y, z]) => { const k = new Mesh(new SphereGeometry(6.5, 10, 8), new MeshStandardMaterial({ color: '#2f7f8c' })); k.position.set(x, y, z); spieler.add(k); });
  const huelle = new Mesh(spielerGeo, new MeshBasicMaterial({ color: '#ffffff', side: BackSide })); huelle.scale.setScalar(1.13); spieler.add(huelle); spieler.scale.setScalar(1.45);
  const gb = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }); const gx = gb.getContext('2d'); gx.translate(64, 64); zeichneGesicht(gx, 60);
  const gt = new CanvasTexture(gb); gt.colorSpace = SRGBColorSpace; const gesicht = new Sprite(new SpriteMaterial({ map: gt, depthTest: false })); gesicht.scale.setScalar(44); gesicht.renderOrder = 6;
  szene.add(spieler, gesicht);
  const calli = baueCalli(); szene.add(calli.g, calli.nadel);

  for (let i = 0; i < 150; i += 1) { const a = (i / 150) * 6.283; setze(haare, i, Math.cos(a) * (WELT_RADIUS + 6), 26, Math.sin(a) * (WELT_RADIUS + 6), 0.7 + (i % 5) * 0.12, Math.sin(a) * -0.45, 0, Math.cos(a) * 0.45); }
  fertig(haare, 150);
  const blickpunkt = new Vector3(welt.spieler.x, 0, welt.spieler.y); let anflug = 0; let zuletzt = 0;
  let hoch = 640; let zurueck = 430;
  // Farben je Figur vorab anlegen, sonst müsste die Grafikkarte später neu übersetzen.
  for (const m of [...Object.values(formen), zellen, schuesse, funken, tropfen]) m.setColorAt(0, farbe.set('#ffffff'));
  await atem();
  await r.compileAsync(szene, kamera);
  r.initTexture(boden.material.map); for (const m of schilder.values()) r.initTexture(m.material.map);
  await atem();

  return {
    groesse(b, h, dpr) {
      r.setPixelRatio(Math.min(dpr, 1.75)); r.setSize(b, h, false);
      kamera.aspect = b / h; const q = Math.max(1, Math.min(1.35, 0.95 / kamera.aspect));
      hoch = 455 * q; zurueck = 335 * q; kamera.updateProjectionMatrix();
    },
    zeichne(w, { effekte, zeit }) {
      const dt = Math.min(0.05, zeit - zuletzt || 0.016); zuletzt = zeit;
      const s = w.spieler;
      // Kamerafahrt: erst senkrecht wie in 2D, dann kippt der Blick in den Raum.
      anflug = Math.min(1, anflug + dt / 1.6); const t = anflug * anflug * (3 - 2 * anflug);
      blickpunkt.lerp(pos.set(s.x, 0, s.y), 1 - Math.exp(-dt * 9));
      const wa = effekte.wackeln() * 9;
      kamera.position.set(blickpunkt.x + (Math.random() - 0.5) * wa, 760 + (hoch - 760) * t, blickpunkt.z + 1 + zurueck * t + (Math.random() - 0.5) * wa);
      kamera.lookAt(blickpunkt.x, 0, blickpunkt.z - 20 * t);

      let nS = 0; let nR = 0; const n = Object.fromEntries(Object.keys(formen).map((typ) => [typ, 0])); const nM = { virus: 0, bakterium: 0, pilz: 0 };
      const kenntlich = artErkennbar(w);
      boss.visible = false; blase.visible = false;
      for (const g of w.gegner) {
        const { art } = w.erreger[g.typ]; const virus = art === 'virus'; const gross = g.r / w.erreger[g.typ].radius; const hoehe = g.r * 1.05 + Math.sin(zeit * 3 + g.id) * 3;
        if (g.boss) {
          boss.visible = true; boss.position.set(g.x, g.r * 1.15 + Math.sin(zeit * 2) * 8, g.y); boss.rotation.set(zeit * 0.35, g.dreh * 0.6, 0);
          if (g.schild > 0) { blase.visible = true; blase.position.copy(boss.position); blase.scale.setScalar(g.r * 1.45); }
          boss.scale.setScalar(1 + (g.treffer > 0 ? 0.05 : 0) + (g.sturmRest > 0 ? 0.08 : 0));
          boss.material.color.set(g.gewandelt ? bd.farbe2 : bd.farbe); boss.material.emissive.set(g.treffer > 0 ? '#6a2038' : '#000000');
        } else {
          const i = n[g.typ]++; const drehung = virus ? g.dreh : Math.atan2(s.x - g.x, s.y - g.y) + Math.PI / 2;
          setze(formen[g.typ], i, g.x, hoehe, g.y, (g.treffer > 0 ? 1.18 : 1) * gross, virus ? g.dreh * 0.7 : 0, drehung, 0);
          formen[g.typ].setColorAt(i, farbe.set(g.treffer > 0 ? '#ffffff' : '#ffffff'));
        }
        if (nS < 160) setze(schatten, nS++, g.x, 1, g.y, g.r * 0.95);
        if (kenntlich && nM[art] < 160) setze(markiert[art], nM[art]++, g.x, 2, g.y, g.r * (virus ? 1.7 : 1.55));
        if (g.resistent && !g.boss) setze(schilde, nR++, g.x, hoehe, g.y, g.r * 1.35, 0, zeit);
      }
      for (const typ of Object.keys(formen)) fertig(formen[typ], n[typ]);

      let i = 0;
      for (const z of w.zellen) {
        const weg = z.zustand === 'zerstoert'; const krank = z.zustand === 'befallen'; const drang = krank ? 1 - z.rest / 6 : 0;
        const q = weg ? 0.45 : 1 + drang * 0.25 + Math.sin(zeit * (krank ? 9 + drang * 18 : 2) + z.id) * (krank ? 0.06 : 0.02);
        setze(zellen, i, z.x, 12, z.y, q); zellen.setColorAt(i, farbe.set(krank ? '#ff14a0' : weg ? farben.nacht : farben.koerper));
        setze(kerne, i, z.x + 3, 15, z.y + 2, q); if (nS < 160) setze(schatten, nS++, z.x, 1, z.y, 33 * q); i += 1;
      }
      fertig(zellen, i); fertig(kerne, i);
      i = 0; for (const g of w.geschosse) if (i < 220) { setze(schuesse, i, g.x, 18, g.y, g.quelle === 'phagen' ? 1.5 : 1); schuesse.setColorAt(i++, farbe.set(g.quelle === 'phagen' ? '#f4c56a' : '#d8fff0')); } fertig(schuesse, i);
      for (const m of schilder.values()) m.visible = false;
      for (const q of w.symbole) { const z = symbolzustand(q, zeit); const m = schilder.get(q.karte.id); if (!z.sichtbar || !m) continue; m.visible = true; m.position.set(q.x, 34 + Math.sin(zeit * 3 + q.x) * 4, q.y); m.scale.setScalar(66 * z.mass); }
      i = 0; for (const e of w.energie) if (i < 400) { tropfen.setColorAt(i, farbe.set(e.herz ? '#3dff9a' : '#ffffff')); setze(tropfen, i++, e.x, (e.herz ? 24 : 11) + Math.sin(zeit * 4 + e.x) * 3, e.y, e.herz ? 2.6 : 1.1, 0, zeit * 2); } fertig(tropfen, i);
      i = 0; for (const k of w.kugeln) if (i < 160) setze(kugeln, i++, k.x, 20, k.y); fertig(kugeln, i);
      i = 0; let j2 = 0; for (const k of w.kugeln) if (j2 < 100) setze(warnung, j2++, k.x, 9, k.y, 17); for (const f of w.flecken) { if (f.warnung > 0) setze(warnung, j2++, f.x, 3, f.y, f.r); else setze(geflecht, i++, f.x, 1.5 + i * 0.02, f.y, f.r * Math.min(1, f.rest)); } fertig(geflecht, i); fertig(warnung, j2);
      i = 0; for (const f of effekte.teile) { setze(funken, i, f.x, 14 + (1 - f.rest / f.dauer) * 26, f.y, f.r * f.rest / f.dauer); funken.setColorAt(i++, farbe.set(f.farbe)); } fertig(funken, i);
      i = 0; for (const h of helferPositionen(w)) setze(helfer, i++, h.x, 16, h.y, 1); fertig(helfer, i);
      ringe.forEach((m, j) => { const e = effekte.ringe[j]; m.visible = Boolean(e); if (e) { m.position.set(e.x, 4, e.y); m.scale.setScalar(Math.max(1, (1 - e.rest / e.dauer) * e.weite)); m.material.color.set(e.farbe); m.material.opacity = e.rest / e.dauer; } });

      spieler.visible = s.unverwundbar <= 0 || Math.floor(zeit * 14) % 2 === 1;
      spieler.position.set(s.x, 19 + Math.sin(zeit * (s.bewegt ? 9 : 3)) * 2, s.y); spieler.rotation.y = -s.blick; gesicht.visible = spieler.visible; gesicht.position.copy(spieler.position); gesicht.position.y += 10; licht.position.set(s.x, 70, s.y);
      if (nS < 160) setze(schatten, nS++, s.x, 1, s.y, 18);
      fertig(schatten, nS); for (const art of Object.keys(nM)) fertig(markiert[art], nM[art]); fertig(schilde, nR);

      const cx = s.x - 44; const cz = s.y + 18;
      calli.g.position.lerp(pos.set(cx, 42 + Math.sin(zeit * 2.5) * 4, cz), 1 - Math.exp(-dt * 6)); calli.g.rotation.set(-0.45, Math.sin(zeit) * 0.15, 0);
      const ziel = naechsteGefahr(w); bewegeCalli(calli.figur, dt, { zeit, pose: w.phase === 'gewonnen' ? 'jubelt' : s.bewegt ? 'laeuft' : ziel ? 'zeigt' : 'steht', seite: ziel && ziel.x < s.x ? -1 : 1, blick: ziel ? [Math.sign(ziel.x - s.x) * 0.7, 0] : [0, 0] }); calli.nadel.visible = Boolean(ziel);
      if (ziel) { calli.nadel.position.set(s.x, 5, s.y); calli.nadel.rotation.y = Math.atan2(ziel.x - s.x, ziel.y - s.y); }
      szene.fog.color.set(w.still.rest > 0 ? '#0d3f78' : farben.nacht); szene.background.copy(szene.fog.color);
      r.render(szene, kamera);
    },
    neustart(w) { blickpunkt.set(w.spieler.x, 0, w.spieler.y); anflug = 0; zuletzt = 0; },
    zerstoere() {
      for (const t of Object.values(calli.figur.muender)) t.dispose();
      szene.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); });
      r.dispose(); r.forceContextLoss();
    },
  };
}

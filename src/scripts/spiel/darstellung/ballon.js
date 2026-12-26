// Die Ballonfahrt in 3D: Aus der Dämmerung wird Morgen, je ruhiger man mitatmet.
import { pixel } from '../schaerfe.js';
import {
  CanvasTexture, CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight, Euler, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PerspectiveCamera, PlaneGeometry, Quaternion, Scene, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { baueCalli, bewegeCalli, raeumeAuf, umgebung } from './calli3d.js';
import { baueBallon } from './ballonform.js';
import { baueZelle } from './figur.js';
import { spur } from '../ballon.js';

export const EIN = '#8ff3ff'; export const AUS = '#ffc22e';
const verlauf = (farben) => { const l = Object.assign(document.createElement('canvas'), { width: 8, height: 512 }); const c = l.getContext('2d'); const g = c.createLinearGradient(0, 0, 0, 512); farben.forEach(([o, f]) => g.addColorStop(o, f)); c.fillStyle = g; c.fillRect(0, 0, 8, 512); const t = new CanvasTexture(l); t.colorSpace = SRGBColorSpace; return t; };
const schein = () => { const l = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }); const c = l.getContext('2d'); const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); return new CanvasTexture(l); };

export async function erstelleBallonbild(leinwand, w, ruhig) {
  const r = new WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' }); const szene = new Scene(); szene.environment = umgebung(r); szene.environmentIntensity = 0.38; const kamera = new PerspectiveCamera(34, 1, 0.1, 300);
  const licht = new HemisphereLight('#dfeaff', '#6f86c8', 1.2); const sonne = new DirectionalLight('#fff0d0', 1.6); sonne.position.set(-5, 9, 14); szene.add(licht, sonne);
  let saat = 77; const zufall = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
  const netz = (geo, mat, x = 0, y = 0, z = 0, eltern = szene) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); eltern.add(m); return m; };
  const flach = (extra) => new MeshBasicMaterial({ transparent: true, depthWrite: false, ...extra });
  // Himmel: Dämmerung, davor blendet der Morgen ein.
  const abend = netz(new PlaneGeometry(1, 1), flach({ map: verlauf([[0, '#131f56'], [0.5, '#35549c'], [0.8, '#7d8fc0'], [1, '#aab2d2']]) }), 0, 0, -90); const morgen = netz(new PlaneGeometry(1, 1), flach({ map: verlauf([[0, '#1a6fc4'], [0.42, '#55c0e2'], [0.68, '#ffe6a8'], [0.86, '#ffbf5e'], [1, '#fff0cc']]), opacity: 0 }), 0, 0, -89.5); abend.renderOrder = -9; morgen.renderOrder = -8;
  const glanz = schein(); const hof = netz(new PlaneGeometry(1, 1), flach({ map: glanz, color: '#ffe08a' }), 0, 0, -88); const scheibe = netz(new CircleGeometry(5, 48), flach({ color: '#fff3c4' }), 0, 0, -87.8); hof.renderOrder = -7; scheibe.renderOrder = -6;
  const m4 = new Matrix4(); const pos = new Vector3(); const quat = new Quaternion(); const gr = new Vector3(); const eul = new Euler(); const farbe = new Color();
  const stelle = (m, i, x, y, z, s, sy = s, rz = 0) => { m.setMatrixAt(i, m4.compose(pos.set(x, y, z), quat.setFromEuler(eul.set(0, 0, rz)), gr.set(s, sy, s))); };
  const viele = (geo, mat, n) => { const m = new InstancedMesh(geo, mat, n); m.frustumCulled = false; szene.add(m); return m; };
  const sterne = viele(new CircleGeometry(0.14, 6), flach({ color: '#ffffff' }), 90); sterne.renderOrder = -7; for (let i = 0; i < 90; i += 1) stelle(sterne, i, (zufall() - 0.5) * 130, zufall() * 34 - 2, -88.5, 0.5 + zufall() * 1.3);
  // Wolken in drei Tiefen und ein Wolkenmeer unten.
  const wolke = mergeGeometries([[0, 0, 0, 1.2], [1.25, -0.2, 0.1, 0.9], [-1.3, -0.25, 0, 0.95], [0.6, 0.55, -0.2, 0.85], [-0.6, 0.45, 0.1, 0.8], [2.1, -0.42, 0, 0.55], [-2.1, -0.45, 0, 0.6]].map(([x, y, z, m]) => new SphereGeometry(m, 18, 12).translate(x, y, z)));
  const watte = new MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#9fb4dc', emissiveIntensity: 0.35 }); const wolken = viele(wolke, watte, 46); const ort = Array.from({ length: 46 }, (_, i) => (i < 26 ? { x: zufall() * 90, y: -13 + zufall() * 2.5, z: -26 + (i % 5) * 4.5, m: 2 + zufall() * 1.6, v: 0.32 } : { x: zufall() * 110, y: -6 + zufall() * 20, z: -34 - zufall() * 16, m: 1 + zufall() * 1.5, v: 0.2, dunst: true }));
  // Schwebende kleine Inseln ziehen in der Ferne vorbei.
  const inseln = [0, 1, 2].map((i) => { const g = new Group(); szene.add(g); const m = (f) => new MeshStandardMaterial({ color: f, roughness: 0.8 }); netz(new CylinderGeometry(3, 2.5, 0.8, 28), m('#63cfa0'), 0, 0, 0, g); netz(new SphereGeometry(2.6, 28, 12, 0, 6.2832, Math.PI / 2, Math.PI / 2).scale(1, 0.95, 1), m('#b98a55'), 0, -0.4, 0, g); for (const [x, z, h] of [[-1.2, 0.3, 1.5], [0.6, -0.6, 2.1], [1.6, 0.6, 1.2]]) { netz(new CylinderGeometry(0.12, 0.17, h, 8), m('#fff1d8'), x, 0.4 + h / 2, z, g); netz(new SphereGeometry(0.75, 18, 14), m(['#5a9bff', '#ffc53a', '#58d0d8'][i]), x, 0.8 + h, z, g); } return { g, x: 14 + i * 34, y: [-3.5, 3.5, -1][i], z: -24 - i * 3 }; });

  const ballon = baueBallon(); szene.add(ballon.g); const calli = baueCalli(); calli.g.scale.setScalar(0.46); calli.g.position.set(-0.3, 0.72, 0.12); ballon.korb.add(calli.g); const zelle = baueZelle(); zelle.g.scale.setScalar(0.42); zelle.g.position.set(0.42, 0.18, 0.2); ballon.korb.add(zelle.g);
  const aura = netz(new PlaneGeometry(9, 9), flach({ map: glanz, color: '#ffe9a0', opacity: 0 }), 0, 0, -2.5, ballon.g);
  const perlen = viele(new SphereGeometry(1, 14, 10), new MeshBasicMaterial({ color: '#ffffff' }), 70); const gluehen = viele(new PlaneGeometry(1, 1), flach({ map: glanz, opacity: 0.5 }), 70); for (let i = 0; i < 70; i += 1) { perlen.setColorAt(i, farbe.set('#fff')); gluehen.setColorAt(i, farbe); }
  const ZAHL = 90; const staub = viele(new IcosahedronGeometry(1, 0), new MeshBasicMaterial({ color: '#ffffff' }), ZAHL); for (let i = 0; i < ZAHL; i += 1) staub.setColorAt(i, farbe.set('#fff')); const koerner = []; const cEin = new Color(EIN); const cAus = new Color(AUS); const cMatt = new Color('#8fa0c8');
  // Vögel begleiten die Fahrt, sobald der Atem ruhig wird.
  const fluegel = viele(new CapsuleGeometry(0.07, 0.62, 4, 8).rotateZ(Math.PI / 2).translate(0.36, 0, 0), new MeshStandardMaterial({ color: '#ffffff', emissive: '#8aa0c8', emissiveIntensity: 0.4 }), 10);

  let breit = 20; let hoch = 13; let hochkant = false; let zuletzt = 0; let gross = 1; let ruhe = w.ruhe; let glut = 0; let kippe = 0; let jubel = 0; const TIEFE = 30; const mass = { x: -5, unten: -1.4, hub: 5.6, tempo: 2.7, m: 1 };
  const yVon = (q) => mass.unten + q * mass.hub;
  await r.compileAsync(szene, kamera);
  return {
    groesse(b, h, dpr) {
      r.setPixelRatio(pixel(dpr, gross)); r.setSize(b, h, false); kamera.aspect = b / h; hochkant = b < h; hoch = hochkant ? 17.5 : 13; breit = hoch * b / h; kamera.fov = 2 * Math.atan(hoch / 2 / TIEFE) * 180 / Math.PI; kamera.position.set(0, 0, TIEFE); kamera.updateProjectionMatrix();
      Object.assign(mass, hochkant ? { x: -breit * 0.2, unten: -1.2, hub: 6.4, m: 0.88 } : { x: -breit * 0.2, unten: -1.3, hub: 5.4, m: 1 }); mass.tempo = (breit / 2 - mass.x) / (hochkant ? 3.6 : 5.6);
      const fern = (TIEFE + 90) / TIEFE; for (const m of [abend, morgen]) m.scale.set(breit * fern * 1.1, hoch * fern * 1.1, 1); hof.scale.setScalar(75);
    },
    vereinfache() { if (gross <= 0.5) return false; gross -= 0.25; return true; },
    neustart(neu) { w = neu; ruhe = w.ruhe; koerner.length = 0; zuletzt = 0; jubel = 0; },
    ereignis(e) {
      const y = yVon(w.hoehe); const wirf = (n, k, f) => { for (let i = 0; i < n && koerner.length < ZAHL; i += 1) { const a = zufall() * 6.283; koerner.push({ x: mass.x + Math.cos(a) * 1.3 * mass.m, y: y + Math.sin(a) * 1.3 * mass.m, vx: Math.cos(a) * k * (0.4 + zufall()) - 1, vy: Math.sin(a) * k * (0.4 + zufall()), rest: 1, f }); } };
      if (e.art === 'licht') wirf(2, 1.6, e.ein ? cEin : cAus); if (e.art === 'stern') wirf(16, 3.6, cAus); if (e.art === 'atemzug' && e.gut) jubel = 1.2; if (e.art === 'ende') { jubel = 9; wirf(60, 6, cAus); }
    },
    zeichne(zeit, haelt) {
      const dt = Math.min(0.05, Math.max(0.001, zeit - zuletzt || 0.016)); zuletzt = zeit; const t = ruhig ? 0 : zeit; const weg = ruhig ? 0 : w.zeit * mass.tempo; ruhe += (w.ruhe - ruhe) * (1 - Math.exp(-dt * 0.9)); glut += ((haelt ? 1 : 0) - glut) * (1 - Math.exp(-dt * 6)); jubel = Math.max(0, jubel - dt);
      morgen.material.opacity = Math.min(1, ruhe * 1.1); sterne.material.opacity = Math.max(0, 0.9 - ruhe * 1.3); const sy = -30 + ruhe * 38; const sx = breit * (hochkant ? 0.9 : 1.05); hof.position.set(sx, sy, -88); hof.material.opacity = 0.25 + ruhe * 0.65; scheibe.position.set(sx, sy, -87.8); licht.intensity = 0.55 + ruhe * 0.35; sonne.intensity = 0.95 + ruhe * 0.65; watte.emissive.set('#7f93cc').lerp(farbe.set('#ffd9a0'), ruhe);
      ort.forEach((o, i) => { const spann = o.dunst ? 110 : 90; const x = ((o.x - weg * o.v) % spann + spann) % spann - spann / 2; const m = o.dunst ? o.m * (1.35 - ruhe * 0.8) : o.m; stelle(wolken, i, x, o.y + Math.sin(t * 0.4 + i) * 0.3, o.z, m, m * 0.72); }); wolken.instanceMatrix.needsUpdate = true;
      inseln.forEach((o, i) => { o.g.position.set(((o.x - weg * 0.5) % 102 + 102) % 102 - 44, o.y + Math.sin(t * 0.6 + i * 2) * 0.4, o.z); });
      // Ballon: Die Hülle weitet sich beim Einatmen wie eine Lunge.
      const y = yVon(w.hoehe); kippe += (w.tempo * -0.22 - kippe) * (1 - Math.exp(-dt * 3)); ballon.g.position.set(mass.x, y + Math.sin(t * 1.4) * 0.05, 0); ballon.g.rotation.z = kippe + Math.sin(t * 0.8) * 0.02; ballon.g.scale.setScalar(mass.m); const weite = 0.9 + w.hoehe * 0.2; ballon.huelle.scale.set(weite, 0.95 + w.hoehe * 0.09, weite); ballon.huelle.rotation.y = 0.4 + Math.sin(t * 0.2) * 0.3; ballon.stoff.emissiveIntensity = glut * 0.07; ballon.korb.rotation.z = -kippe * 1.4 + Math.sin(t * 1.1) * 0.04;
      ballon.flamme.visible = glut > 0.05; ballon.flamme.scale.set(1, glut * (1 + Math.sin(t * 31) * 0.14), 1); aura.material.opacity = Math.min(0.55, w.kette * 0.07) + jubel * 0.1;
      bewegeCalli(calli, dt, { zeit: t, pose: jubel > 1.5 ? 'jubelt' : jubel ? 'winkt' : 'steht', blick: [0.6, w.tempo * 2], nadel: -1.2 }); const lid = haelt || t % 4.1 < 0.12 ? 1 : 0.18; zelle.augen.forEach((a) => { a.scale.y += (lid - a.scale.y) * 0.12; }); const atem = 0.94 + w.hoehe * 0.14; zelle.rumpf.scale.setScalar(atem); zelle.g.rotation.y = 0.3;
      // Lichterspur: Türkis führt nach oben, Gold nach unten.
      let n = 0; for (let i = Math.max(0, w.naechstes - 8); i < w.lichter.length && n < 70; i += 1) {
        const l = w.lichter[i]; if (l.geholt) continue; const x = mass.x + (l.zeit - w.zeit) * mass.tempo; if (x > breit / 2 + 1) break; if (x < -breit / 2 - 1) continue;
        const puls = 1 + Math.sin(t * 4 - i * 0.5) * 0.12; const s = (l.gross ? 0.36 : 0.15) * puls * (l.verpasst ? 0.6 : 1); stelle(perlen, n, x, yVon(l.hoehe), l.gross ? 0.2 : 0, s); farbe.copy(l.verpasst ? cMatt : l.gross ? cAus : spur(w, l.zeit).ein ? cEin : cAus); perlen.setColorAt(n, farbe); stelle(gluehen, n, x, yVon(l.hoehe), -0.3, l.verpasst ? 0 : l.gross ? 2.8 : 0.95); gluehen.setColorAt(n, farbe); n += 1;
      } for (const m of [perlen, gluehen]) { m.count = n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
      for (let i = 0; i < 5; i += 1) { const da = Math.min(1, Math.max(0, ruhe * 6 - 2 - i * 0.6)); const x = mass.x + 3.2 + i * 1.15 - (1 - da) * 16; const vy = 3.4 + (i % 2) * 0.8 + Math.sin(t * 0.7 + i) * 0.5; const q = Math.sin(t * 5 + i) * 0.55; stelle(fluegel, i * 2, x, vy, -7, da, da, 0.25 + q); stelle(fluegel, i * 2 + 1, x, vy, -7, da, da, Math.PI - 0.25 - q); } fluegel.instanceMatrix.needsUpdate = true;
      for (let i = koerner.length - 1; i >= 0; i -= 1) { const k = koerner[i]; k.rest -= dt * 0.9; k.x += k.vx * dt; k.y += k.vy * dt; if (k.rest <= 0) koerner.splice(i, 1); } koerner.forEach((k, i) => { stelle(staub, i, k.x, k.y, 1.6, k.rest * 0.15); staub.setColorAt(i, k.f); }); staub.count = koerner.length; staub.instanceMatrix.needsUpdate = true; staub.instanceColor.needsUpdate = true;
      r.render(szene, kamera);
    },
    zerstoere() { for (const t of Object.values(calli.muender)) t.dispose(); raeumeAuf(szene, r); },
  };
}

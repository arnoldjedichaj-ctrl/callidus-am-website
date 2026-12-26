// Die Abwehrzelle als kleine Figur mit Gesicht, Händen und Füßen, dazu Farbe, Hut und Brille nach Wahl.
import {
  BackSide, CapsuleGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Shape, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { aktuell, farbeVon } from '../avatar.js';

const setze = (eltern, geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); eltern.add(m); return m; };
const stoff = (color, extra) => new MeshStandardMaterial({ color, roughness: 0.55, ...extra });
const haube = (r, grad) => new SphereGeometry(r, 32, 14, 0, Math.PI * 2, 0, grad * Math.PI / 180);

const HUT = {
  kappe(g) { const rot = stoff('#d11f12', { side: DoubleSide }); setze(g, haube(0.9, 56), rot); setze(g, new CylinderGeometry(0.52, 0.52, 0.05, 32).scale(1, 1, 0.8), stoff('#a3140c'), 0, 0.53, 0.72).rotation.x = 0.16; setze(g, new SphereGeometry(0.08, 12, 10), stoff('#fff'), 0, 0.92, 0); },
  muetze(g) { setze(g, haube(0.91, 60), stoff('#2f6fe0', { side: DoubleSide, roughness: 0.9 })); setze(g, new TorusGeometry(0.78, 0.13, 12, 40).rotateX(Math.PI / 2), stoff('#ffffff', { roughness: 0.95 }), 0, 0.5, 0); setze(g, new SphereGeometry(0.2, 16, 12), stoff('#ffffff', { roughness: 1 }), 0, 1.04, 0); },
  zylinder(g) { const s = stoff('#1d2433', { roughness: 0.35 }); setze(g, new CylinderGeometry(0.68, 0.68, 0.07, 36), s, 0, 0.72, 0); setze(g, new CylinderGeometry(0.47, 0.42, 0.68, 32), s, 0, 1.07, 0); setze(g, new CylinderGeometry(0.435, 0.435, 0.14, 32), stoff('#ffc53a', { metalness: 0.4 }), 0, 0.84, 0); g.rotation.z = -0.1; },
  kopfhoerer(g) { const s = stoff('#1d2433', { roughness: 0.4 }); setze(g, new TorusGeometry(0.93, 0.065, 10, 40, Math.PI), s, 0, 0.12, 0); for (const v of [-1, 1]) { setze(g, new CylinderGeometry(0.25, 0.25, 0.17, 24).rotateZ(Math.PI / 2), s, v * 0.9, 0.17, 0); setze(g, new CylinderGeometry(0.17, 0.17, 0.05, 24).rotateZ(Math.PI / 2), stoff('#ffc53a', { emissive: '#a86400' }), v * 1.0, 0.17, 0); } },
  stirnband(g) { setze(g, new TorusGeometry(0.76, 0.095, 10, 44).rotateX(Math.PI / 2).scale(1, 1.5, 1), stoff('#d11f12', { roughness: 0.85 }), 0, 0.47, 0); setze(g, new TorusGeometry(0.775, 0.095, 10, 44).rotateX(Math.PI / 2).scale(1, 0.4, 1), stoff('#ffffff', { roughness: 0.85 }), 0, 0.47, 0); },
  party(g) { setze(g, new ConeGeometry(0.42, 0.85, 28), stoff('#ffc53a'), 0, 1.13, 0); [[0.36, 0.86], [0.24, 1.1], [0.13, 1.32]].forEach(([r, y], i) => setze(g, new TorusGeometry(r + 0.03, 0.045, 8, 28).rotateX(Math.PI / 2), stoff(['#1f8fe8', '#d11f12', '#22a35a'][i]), 0, y, 0)); setze(g, new SphereGeometry(0.13, 14, 10), stoff('#1f8fe8'), 0, 1.58, 0); g.rotation.z = 0.14; },
  blume(g) { const b = new Group(); b.position.set(-0.5, 0.62, 0.42); b.rotation.set(-0.55, -0.55, 0.3); g.add(b); for (let i = 0; i < 6; i += 1) { const a = i / 6 * Math.PI * 2; setze(b, new SphereGeometry(1, 14, 10).scale(0.16, 0.16, 0.07), stoff('#ffffff'), Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0); } setze(b, new SphereGeometry(0.13, 14, 10), stoff('#ffc21a'), 0, 0, 0.05); for (const v of [-1, 1]) setze(b, new SphereGeometry(1, 12, 8).scale(0.2, 0.09, 0.04), stoff('#2a9d4a'), v * 0.36, -0.2, -0.05).rotation.z = v * -0.5; },
};
const sternform = () => { const s = new Shape(); for (let i = 0; i < 10; i += 1) { const a = Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? 0.17 : 0.34; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }); };
const paar = (g, mach) => { for (const v of [-1, 1]) { const p = new Group(); p.position.set(v * 0.29, 0.14, 0.87); p.rotation.y = v * 0.26; g.add(p); mach(p, v); } };
const steg = (g, mat) => setze(g, new CapsuleGeometry(0.035, 0.12, 4, 8).rotateZ(Math.PI / 2), mat, 0, 0.17, 0.92);
const buegel = (g, mat) => { for (const v of [-1, 1]) setze(g, new CylinderGeometry(0.03, 0.03, 0.74, 8).rotateX(Math.PI / 2), mat, v * 0.71, 0.18, 0.46).rotation.y = -v * 0.45; };
const BRILLE = {
  rund(g) { const s = stoff('#1d2433', { roughness: 0.3 }); paar(g, (p) => setze(p, new TorusGeometry(0.255, 0.035, 10, 32), s)); steg(g, s); buegel(g, s); },
  sonne(g) { const s = stoff('#11151f', { roughness: 0.08, metalness: 0.3 }); paar(g, (p) => { setze(p, new SphereGeometry(1, 24, 16).scale(0.29, 0.23, 0.07), s); const glanz = setze(p, new CapsuleGeometry(0.018, 0.12, 4, 8), new MeshBasicMaterial({ color: '#cfe6ff' }), -0.09, 0.06, 0.075); glanz.rotation.z = -0.7; }); steg(g, s); buegel(g, s); },
  stern(g) { const s = stoff('#ffc21a', { metalness: 0.35, roughness: 0.3, emissive: '#6a4300' }); paar(g, (p) => { setze(p, sternform(), s); setze(p, new CircleGeometry(0.15, 24), stoff('#11151f', { roughness: 0.1 }), 0, 0, 0.075); }); steg(g, s); buegel(g, s); },
  taucher(g) { const s = stoff('#ff8a26', { roughness: 0.4 }); setze(g, new TorusGeometry(0.34, 0.07, 12, 40).scale(1.75, 0.98, 1), s, 0, 0.15, 0.86); setze(g, new CircleGeometry(0.33, 36).scale(1.72, 0.96, 1), new MeshStandardMaterial({ color: '#9fe6ff', transparent: true, opacity: 0.32, roughness: 0.05, depthWrite: false }), 0, 0.15, 0.89); setze(g, new TorusGeometry(0.85, 0.05, 8, 44).rotateX(Math.PI / 2).scale(1, 1.6, 1), stoff('#1d2433'), 0, 0.17, 0); },
};

export function baueZelle(wahl = aktuell()) {
  const g = new Group(); const rumpf = new Group(); g.add(rumpf); const farbe = farbeVon(wahl);
  const haut = new MeshStandardMaterial({ color: farbe.f, emissive: farbe.schein, roughness: 0.28 }); const dunkel = new MeshBasicMaterial({ color: '#06302f' }); const weiss = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
  const glatt = new IcosahedronGeometry(0.82, 6); glatt.deleteAttribute('uv'); glatt.deleteAttribute('normal'); const kugel = mergeVertices(glatt, 0.001); const p = kugel.attributes.position; const v = new Vector3();
  for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); v.addScaledVector(n, (Math.sin(n.x * 6) * Math.cos(n.y * 5) * Math.sin(n.z * 6 + 1)) * 0.028); p.setXYZ(i, v.x, v.y, v.z); }
  kugel.computeVertexNormals();
  setze(rumpf, kugel, haut); const huelle = setze(rumpf, kugel, new MeshBasicMaterial({ color: '#ffffff', side: BackSide })); huelle.scale.setScalar(1.05);
  const art = wahl.gesicht; const gross = art === 'staunt' ? 1.16 : 1;
  const augen = [-1, 1].map((s) => {
    const a = new Group(); a.position.set(s * 0.27, 0.14, 0.72); a.rotation.y = s * 0.3; rumpf.add(a);
    if (art === 'zwinkert' && s === 1) { setze(a, new TorusGeometry(0.14, 0.035, 8, 18, Math.PI), dunkel, 0, -0.04, 0.09); return a; }
    setze(a, new SphereGeometry(1, 18, 14).scale(0.19 * gross, 0.23 * gross, 0.09), weiss); setze(a, new SphereGeometry(1, 14, 10).scale(0.1, 0.13, 0.05), dunkel, -s * 0.02, 0, 0.065); setze(a, new SphereGeometry(0.035, 8, 6), new MeshBasicMaterial({ color: '#fff' }), 0.03, 0.05, 0.115); return a;
  });
  if (art === 'mutig') for (const s of [-1, 1]) { const b = setze(rumpf, new CapsuleGeometry(0.035, 0.24, 4, 8).rotateZ(Math.PI / 2), dunkel, s * 0.28, 0.41, 0.78); b.rotation.set(0, s * 0.3, s * 0.42); }
  if (art === 'lacht') { const m = new Group(); m.position.set(0, -0.13, 0.79); m.rotation.x = 0.16; rumpf.add(m); setze(m, new CircleGeometry(0.23, 28, Math.PI, Math.PI), new MeshBasicMaterial({ color: '#5c1712' }), 0, 0, 0.035); setze(m, new CircleGeometry(0.11, 20), new MeshBasicMaterial({ color: '#ff7a55' }), 0, -0.115, 0.038).scale.y = 0.65; setze(m, new TorusGeometry(0.23, 0.028, 8, 24, Math.PI).rotateZ(Math.PI), dunkel, 0, 0, 0.04); setze(m, new CapsuleGeometry(0.028, 0.46, 4, 8).rotateZ(Math.PI / 2), dunkel, 0, 0, 0.04); }
  else if (art === 'staunt') setze(rumpf, new SphereGeometry(1, 18, 14).scale(0.1, 0.13, 0.05), dunkel, 0, -0.26, 0.78);
  else if (art === 'mutig') setze(rumpf, new TorusGeometry(0.2, 0.035, 8, 18, Math.PI * 0.6).rotateZ(Math.PI * 1.32), dunkel, 0.05, -0.1, 0.8);
  else setze(rumpf, new TorusGeometry(0.17, 0.035, 8, 18, Math.PI).rotateZ(Math.PI), dunkel, 0, -0.14, 0.8);
  const hut = new Group(); rumpf.add(hut); HUT[wahl.hut]?.(hut); const brille = new Group(); rumpf.add(brille); BRILLE[wahl.brille]?.(brille);
  const haende = [-1, 1].map((s) => setze(rumpf, new SphereGeometry(0.2, 16, 12), haut, s * 0.98, -0.12, 0.1));
  const fuesse = [-1, 1].map((s) => setze(g, new SphereGeometry(1, 16, 12).scale(0.24, 0.17, 0.33), new MeshStandardMaterial({ color: farbe.fuss, roughness: 0.4 }), s * 0.34, 0.16, 0.05));
  rumpf.position.y = 1.02; return { g, rumpf, augen, haende, fuesse, hut, brille };
}
export const raeumeFigur = (z) => { z.g.removeFromParent(); z.g.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); };

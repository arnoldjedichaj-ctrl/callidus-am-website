// Gemeinsame Bühne für die Spiele mit freier 3D-Kamera: Himmel, Wolkenmeer, Kristalle, Zielbogen und die Kamera dahinter.
// Die Regeln rechnen mit v nach vorn, im Bild ist vorn die Richtung -z.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Fog, Mesh, MeshBasicMaterial, OctahedronGeometry, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { baueBuehne, bild, bunt, form, matt, teil } from './buehne.js';

export const zielbogen = (b, m = 1) => { const g = b.gruppe(); b.netz(form([-2.1, 2.1].flatMap((x) => [teil(new CylinderGeometry(0.16, 0.2, 4, 14), '#ffffff', x, 2), teil(new SphereGeometry(0.32, 16, 12), '#ffc53a', x, 4.2)])), bunt(), 0, 0, 0, g); b.netz(new BoxGeometry(4.2, 0.9, 0.16), matt('#ffffff', { map: bild(256, 64, (c) => { for (let i = 0; i < 16; i += 1) for (let j = 0; j < 4; j += 1) { c.fillStyle = (i + j) % 2 ? '#12304f' : '#fff'; c.fillRect(i * 16, j * 16, 16, 16); } }) }), 0, 3.6, 0, g); g.scale.setScalar(m); return g; };
export const fahne = (f) => form([teil(new CylinderGeometry(0.05, 0.05, 1.9, 8), '#ffffff', 0, 0.95), teil(new BoxGeometry(0.8, 0.48, 0.05), f, 0.42, 1.62), teil(new SphereGeometry(0.1, 10, 8), '#ffc53a', 0, 1.95)]);

export function baueReise(leinwand, { himmel, nebel, meer = '#ffffff', meerlicht = '#a9c8ea', ...opt }) {
  const b = baueBuehne(leinwand, { himmel, ...opt }); const { szene, kamera, viele, stelle, fertig, hinten } = b; szene.fog = new Fog(nebel, 42, 105); hinten.material.fog = false; hinten.material.depthTest = false; b.strahl.position.set(-7, 14, 8);
  const kristall = viele(new OctahedronGeometry(0.34), matt('#ffc400', { emissive: '#e07a00', emissiveIntensity: 0.55, metalness: 0.35, roughness: 0.2, flatShading: true }), 90);
  const wolke = viele(form([[0, 0, 1.5], [1.5, -0.25, 1.1], [-1.5, -0.25, 1.15], [0.5, 0.55, 1]].map(([x, y, q]) => teil(new SphereGeometry(q, 14, 10), '#ffffff', x, y))), matt(meer, { vertexColors: true, emissive: meerlicht, emissiveIntensity: 0.35 }), 60); const lagen = Array.from({ length: 60 }, (_, i) => ({ x: (b.zufall() - 0.5) * 90, v: i * 2.6, y: b.zufall(), m: 1.6 + b.zufall() * 2.6 }));
  let welt = b.gruppe(); const auge = new Vector3(); const ziel = new Vector3(); const soll = new Vector3(); let frisch = true; const richtung = new Vector3();
  return Object.assign(b, {
    // Neue Strecke: das alte Gelände wegräumen und eine leere Gruppe geben.
    neueWelt() { welt.traverse((o) => { if (o instanceof Mesh) { o.geometry.dispose(); } }); szene.remove(welt); welt = b.gruppe(); frisch = true; b.leere(); return welt; },
    format(x, y, d) { b.passe(x, y, d, 10, 10); kamera.fov = b.hochkant ? 64 : 48; kamera.updateProjectionMatrix(); },
    kristalle(liste, t, v) { let n = 0; for (const k of liste) { if (k.weg || k.v < v - 12 || k.v > v + 60 || n >= 90) continue; stelle(kristall, n, k.x, k.y + 0.72 + Math.sin(t * 2.6 + n) * 0.1, -k.v, 1, { ry: t * 2 + k.v, sy: 1.35 }); n += 1; } fertig(kristall, n); },
    wolkenmeer(v, y) { lagen.forEach((l, i) => { const s = 156; const q = ((l.v - v) % s + s) % s - 26; stelle(wolke, i, l.x, y - 13 - l.y * 7, -(v + q), l.m, { sy: l.m * 0.7 }); }); fertig(wolke, 60); },
    folge(x, y, v, dt, hoch, weit, vor = 3.5) { const h = b.hochkant ? 1.42 : 1; soll.set(x * 0.86, y + hoch * h, -v + weit * h); if (frisch) { auge.copy(soll); ziel.set(x, y, -v - vor); frisch = false; } auge.lerp(soll, 1 - Math.exp(-dt * 6)); soll.set(x, y + 0.4, -v - vor); ziel.lerp(soll, 1 - Math.exp(-dt * 8)); b.schau(auge, ziel); },
    schau(von, nach) { kamera.position.copy(von); kamera.lookAt(nach); kamera.getWorldDirection(richtung); const h = 2 * Math.tan(kamera.fov * Math.PI / 360) * 250; hinten.position.copy(von).addScaledVector(richtung, 250); hinten.quaternion.copy(kamera.quaternion); hinten.scale.set(h * kamera.aspect * 1.02, h * 1.02, 1); },
  });
}
export const spitze = (x, y, z, r, h, f) => teil(new ConeGeometry(r, h, 9).rotateX(Math.PI), f, x, y - h / 2, z);
export const reif = (r, d, f) => new Mesh(new TorusGeometry(r, d, 10, 40), new MeshBasicMaterial({ color: f }));

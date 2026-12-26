// Das Renntor zum „Wattrennen“: Bildtafel mit Lampen, Zielflagge, Startlinie und zwei Zinkwannen-Karts.
import {
  BoxGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace,
  TextureLoader, TorusGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const karo = (c, l, feld) => { for (let y = 0; y < l.height / feld; y += 1) for (let x = 0; x < l.width / feld; x += 1) { c.fillStyle = (x + y) % 2 ? '#10222e' : '#ffffff'; c.fillRect(x * feld, y * feld, feld, feld); } };

// Wanne auf vier Rädern, darin ein Fahrer. Blick nach +z.
function kart(faerbe, wanne, fahrer) {
  const t = []; const b = (geo, f, x = 0, y = 0, z = 0) => t.push(faerbe(geo.translate(x, y, z), f)); const kugel = (r, f, x, y, z, sx = 1, sy = 1, sz = 1) => b(new SphereGeometry(r, 18, 14).scale(sx, sy, sz), f, x, y, z);
  b(new CylinderGeometry(1.15, 0.88, 1, 28).scale(1, 1, 1.25), wanne, 0, 1.05); b(new TorusGeometry(1.15, 0.12, 10, 36).rotateX(Math.PI / 2).scale(1, 1, 1.25), '#eef2f5', 0, 1.56); b(new CylinderGeometry(1.03, 1.03, 0.04, 24).scale(1, 1, 1.25), '#5b3a26', 0, 1.5);
  for (const v of [-1, 1]) { for (const z of [-1, 1]) { b(new CylinderGeometry(0.5, 0.5, 0.4, 20).rotateZ(Math.PI / 2), '#1c2329', v * 1.25, 0.5, z); b(new CylinderGeometry(0.22, 0.22, 0.44, 14).rotateZ(Math.PI / 2), '#ffc53a', v * 1.25, 0.5, z); } kugel(0.24, '#fff3c4', v * 0.5, 1.12, 1.2); }
  if (fahrer === 'pina') { kugel(0.72, '#1a1f29', 0, 2.05, -0.1, 1, 1.15, 0.9); kugel(0.56, '#ffffff', 0, 1.95, 0.2, 0.95, 1.1, 0.8); kugel(0.6, '#1a1f29', 0, 3.05, 0); for (const v of [-1, 1]) { kugel(0.3, '#ffffff', v * 0.27, 3.1, 0.4, 1, 1, 0.6); kugel(0.1, '#10151c', v * 0.24, 3.13, 0.58); } b(new ConeGeometry(0.26, 0.62, 14).rotateX(Math.PI / 2), '#ff7a1f', 0, 2.92, 0.82); } else {
    kugel(0.95, '#ff5a30', 0, 2.1, 0, 1.15, 0.8, 0.9); for (const v of [-1, 1]) { b(new CylinderGeometry(0.07, 0.07, 0.6, 8), '#ff5a30', v * 0.34, 2.95, 0.3); kugel(0.25, '#ffffff', v * 0.34, 3.3, 0.32); kugel(0.11, '#10151c', v * 0.32, 3.32, 0.52); kugel(0.5, '#ff4320', v * 1.42, 2.7, 0.3, 0.9, 1.1, 0.7); b(new ConeGeometry(0.2, 0.6, 10), '#ff4320', v * 1.3, 3.3, 0.3); }
  }
  return mergeGeometries(t);
}

export function baueRenntor({ faerbe, leinwandbild, bild }) {
  const g = new Group(); const bunt = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }); const setze = (geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const teile = []; const bau = (geo, f, x, y, z) => teile.push(faerbe(geo.translate(x, y, z), f));
  for (const v of [-1, 1]) { for (let k = 0; k < 11; k += 1) bau(new CylinderGeometry(0.36, 0.36, 0.9, 18), k % 2 ? '#ffffff' : '#ff4b2b', v * 4.6, 0.45 + k * 0.9, 0); bau(new CylinderGeometry(0.75, 0.9, 0.5, 20), '#063e6b', v * 4.6, 0.25, 0); bau(new SphereGeometry(0.52, 18, 14), '#ffd21f', v * 4.6, 10.2, 0); }
  bau(new BoxGeometry(9.5, 4.9, 0.4), '#063e6b', 0, 7.15, 0); g.add(new Mesh(mergeGeometries(teile), bunt));

  // Bildtafel: sofort eine blaue Fläche mit Schrift, das Spielbild erscheint, sobald es geladen ist.
  const flaeche = new MeshBasicMaterial({ map: leinwandbild(512, 256, (c) => { c.fillStyle = '#0a5f9c'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#ffd21f'; c.textAlign = 'center'; c.font = '900 70px system-ui,sans-serif'; c.fillText('Wattrennen', 256, 150); }), fog: false });
  setze(new PlaneGeometry(9, 4.5), flaeche, 0, 7.15, 0.21);
  new TextureLoader().load(bild, (t) => { if (weg) { t.dispose(); return; } t.colorSpace = SRGBColorSpace; t.anisotropy = 4; flaeche.map.dispose(); flaeche.map = t; flaeche.needsUpdate = true; }); let weg = false; flaeche.addEventListener('dispose', () => { weg = true; });
  const text = leinwandbild(1024, 128, (c, l) => { karo(c, l, 32); c.fillStyle = '#ff4b2b'; c.beginPath(); c.roundRect(150, 6, 724, 116, 30); c.fill(); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 70px system-ui,"Segoe UI",sans-serif'; c.fillText('Hier geht’s los!', 512, 68); });
  setze(new PlaneGeometry(8.5, 1.06), new MeshBasicMaterial({ map: text, side: DoubleSide, fog: false }), 0, 4.15, 0.1);
  setze(new PlaneGeometry(8.4, 2.4).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: leinwandbild(448, 128, (c, l) => karo(c, l, 32)), roughness: 0.7 }), 0, 0.07, 0);
  const glut = setze(new CircleGeometry(1.7, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#ffd21f', transparent: true, opacity: 0.8, depthWrite: false }), 0, 0.1, 0);

  // Lampen rund um die Tafel laufen im Wechsel.
  const orte = []; for (let k = 0; k <= 12; k += 1) for (const y of [4.8, 9.5]) orte.push([-4.5 + k * 0.75, y]); for (let k = 1; k < 6; k += 1) for (const x of [-4.62, 4.62]) orte.push([x, 4.8 + k * 0.783]);
  const lampen = [0, 1].map((n) => { const p = orte.filter((_, i) => (Math.floor(i / 2) + i) % 2 === n); const m = new InstancedMesh(new SphereGeometry(0.15, 10, 8), new MeshBasicMaterial({ color: '#fff0a8', fog: false }), p.length); p.forEach(([x, y], i) => m.setMatrixAt(i, new Matrix4().makeTranslation(x, y, 0.3))); g.add(m); return m; });
  const karts = [['#f0553a', 'pina', -3.1, 0.45], ['#12748a', 'knut', 3.1, -0.45]].map(([f, wer, x, dreh]) => { const m = setze(kart(faerbe, f, wer), bunt, x, 0.05, 2.9); m.rotation.y = dreh; return m; });
  return { g, bewege(t) {
    lampen.forEach((m, i) => { m.material.color.set(Math.floor(t * 2.4) % 2 === i ? '#fff6c8' : '#e08a00'); });
    karts.forEach((k, i) => { k.position.y = 0.05 + Math.abs(Math.sin(t * 5 + i * 1.3)) * 0.09; k.rotation.z = Math.sin(t * 7 + i) * 0.025; }); glut.scale.setScalar(1 + Math.sin(t * 3.4) * 0.12);
  } };
}

// Das Zeittor zur „Zeitbande“: goldener Ring mit laufenden Zahnrädern, darin ein Wirbel, darüber die Bildtafel.
import {
  BoxGeometry, CircleGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace, TextureLoader, TorusGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const MITTE = 3.6; const RING = 3.3;
function zahnrad(faerbe) {
  const t = [faerbe(new CylinderGeometry(0.52, 0.52, 0.34, 24).rotateX(Math.PI / 2), '#ffcf3f'), faerbe(new CylinderGeometry(0.2, 0.2, 0.4, 16).rotateX(Math.PI / 2), '#a8651a')];
  for (let k = 0; k < 9; k += 1) { const a = k / 9 * Math.PI * 2; t.push(faerbe(new BoxGeometry(0.22, 0.26, 0.3).rotateZ(a).translate(-Math.sin(a) * 0.6, Math.cos(a) * 0.6, 0), '#ffcf3f')); }
  return mergeGeometries(t);
}

export function baueZeittor({ faerbe, leinwandbild, bild }) {
  const g = new Group(); const bunt = new MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }); const setze = (geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const teile = []; const bau = (geo, f, x = 0, y = 0, z = 0) => teile.push(faerbe(geo.translate(x, y, z), f));
  bau(new TorusGeometry(RING, 0.42, 16, 64), '#f6b01e', 0, MITTE); for (const v of [-1, 1]) { bau(new BoxGeometry(1.7, 1.5, 1.5), '#b98a55', v * 3, 0.75); bau(new BoxGeometry(1.9, 0.3, 1.7), '#d9b07a', v * 3, 1.6); bau(new CylinderGeometry(0.17, 0.2, 6.2, 14), '#fff6e2', v * 3.4, 5.6, -0.35); bau(new SphereGeometry(0.36, 16, 12), '#ffcf3f', v * 3.75, 11.25, -0.1); }
  bau(new BoxGeometry(7.5, 3.9, 0.35), '#8a3a10', 0, 9.4, -0.1); g.add(new Mesh(mergeGeometries(teile), bunt));

  // Bildtafel: sofort eine Fläche mit Schrift, das Spielbild erscheint, sobald es geladen ist.
  const flaeche = new MeshBasicMaterial({ map: leinwandbild(512, 256, (c) => { c.fillStyle = '#4fae3c'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.font = '900 64px system-ui,sans-serif'; c.fillText('Die Zeitbande', 256, 150); }), fog: false });
  let weg = false; flaeche.addEventListener('dispose', () => { weg = true; }); setze(new PlaneGeometry(7.1, 3.55), flaeche, 0, 9.4, 0.09); setze(new PlaneGeometry(7.1, 3.55).rotateY(Math.PI), flaeche, 0, 9.4, -0.29);
  new TextureLoader().load(bild, (t) => { if (weg) { t.dispose(); return; } t.colorSpace = SRGBColorSpace; t.anisotropy = 4; flaeche.map.dispose(); flaeche.map = t; flaeche.needsUpdate = true; });

  const wirbel = setze(new CircleGeometry(RING - 0.3, 56), new MeshBasicMaterial({ side: DoubleSide, fog: false, map: leinwandbild(512, 512, (c) => {
    c.fillStyle = '#5a55f0'; c.fillRect(0, 0, 512, 512); c.translate(256, 256);
    for (let arm = 0; arm < 5; arm += 1) for (let i = 0; i < 90; i += 1) { const q = i / 90; const a = arm * 1.2566 + q * 3.4; c.fillStyle = `rgba(80,225,250,${0.5 * (1 - q * 0.5)})`; c.beginPath(); c.arc(Math.cos(a) * q * 262, Math.sin(a) * q * 262, 10 + q * 44, 0, 7); c.fill(); }
    const m = c.createRadialGradient(0, 0, 0, 0, 0, 120); m.addColorStop(0, '#ffffff'); m.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = m; c.fillRect(-256, -256, 512, 512);
  }) }), 0, MITTE);
  const rad = zahnrad(faerbe); const raeder = Array.from({ length: 8 }, (_, k) => { const a = k / 8 * Math.PI * 2 + 0.39; return setze(rad, bunt, Math.cos(a) * (RING + 0.25), MITTE + Math.sin(a) * (RING + 0.25), 0.4); });
  const glut = setze(new CircleGeometry(1.7, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#63e4ff', transparent: true, opacity: 0.75, depthWrite: false }), 0, 0.1, 0.4);
  return { g, bewege(t) { wirbel.rotation.z = -t * 0.9; raeder.forEach((r, i) => { r.rotation.z = t * (i % 2 ? 1.1 : -1.1); }); glut.scale.setScalar(1 + Math.sin(t * 3.2) * 0.12); } };
}

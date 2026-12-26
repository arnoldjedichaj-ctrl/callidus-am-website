// Der Heißluftballon als 3D-Form (Fahrt und Insel) und als kleines bewegtes Bild (Tor und Anleitung).
import { BufferAttribute, Color, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry } from 'three';

const STREIFEN = ['#2f7fe0', '#fff6e2', '#ffc53a', '#25b9c4'];
function huellform() {
  const g = new SphereGeometry(1.5, 64, 32).toNonIndexed(); g.deleteAttribute('uv'); const p = g.attributes.position; const f = new Float32Array(p.count * 3); const farbe = new Color();
  for (let i = 0; i < p.count; i += 3) { // Je Dreieck eine Farbe, damit die Bahnen klare Kanten haben.
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3; const z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3; farbe.set(STREIFEN[Math.floor((Math.atan2(z, x) / (Math.PI * 2) + 1) * 16 + 0.001) % 4]);
    for (let k = 0; k < 3; k += 1) farbe.toArray(f, (i + k) * 3);
  }
  for (let i = 0; i < p.count; i += 1) { const y = p.getY(i); const q = Math.max(0, -y / 1.5); const eng = 1 - 0.18 * q * q; p.setXYZ(i, p.getX(i) * eng, y * (1 + 0.22 * q), p.getZ(i) * eng); }
  g.setAttribute('color', new BufferAttribute(f, 3)); return g;
}
// Mitte der Hülle liegt bei 0, der Korb hängt bei y = -3,05.
export function baueBallon() {
  const g = new Group(); const setze = (geo, mat, x = 0, y = 0, z = 0, eltern = g) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); eltern.add(m); return m; };
  const stoff = new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: '#ffb03a', emissiveIntensity: 0 }); const gold = new MeshStandardMaterial({ color: '#dba238', metalness: 0.7, roughness: 0.3 }); const korbstoff = new MeshStandardMaterial({ color: '#a8682f', roughness: 0.85 });
  const huelle = setze(huellform(), stoff); setze(new TorusGeometry(0.36, 0.07, 10, 28).rotateX(Math.PI / 2), gold, 0, -1.8);
  const korb = new Group(); korb.position.y = -3.05; g.add(korb); setze(new CylinderGeometry(0.78, 0.6, 0.72, 28), korbstoff, 0, 0, 0, korb); setze(new TorusGeometry(0.78, 0.085, 10, 32).rotateX(Math.PI / 2), gold, 0, 0.36, 0, korb); setze(new TorusGeometry(0.69, 0.05, 8, 32).rotateX(Math.PI / 2), gold, 0, 0, 0, korb);
  const seil = new MeshBasicMaterial({ color: '#6b4a1e' }); for (const a of [0, Math.PI, 4.19, 5.24]) { const s = setze(new CylinderGeometry(0.022, 0.022, 1, 6), seil, Math.cos(a) * 0.56, -2.24, Math.sin(a) * 0.56); s.rotation.set(-Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4); } // Vorn bleibt die Sicht auf die Fahrgäste frei.
  const flamme = setze(new ConeGeometry(0.17, 0.62, 14), new MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: 0.95 }), 0, -1.72); flamme.visible = false;
  return { g, huelle, stoff, korb, flamme };
}

// Kleines Bild: Der Finger hält, der Ballon steigt. Der Finger lässt los, er sinkt.
export function zeichneBallonbild(leinwand, t = 0) {
  const c = leinwand.getContext('2d'); const m = leinwand.width / 600; c.setTransform(m, 0, 0, m, 0, 0); const h = leinwand.height / m;
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d4fa8'); g.addColorStop(0.55, '#4fb4dc'); g.addColorStop(1, '#ffe2a6'); c.fillStyle = g; c.fillRect(0, 0, 600, h);
  const TAKT = 5; const lage = (z) => { const q = ((z % TAKT) + TAKT) % TAKT; return q < 2.2 ? 0.5 - 0.5 * Math.cos(q / 2.2 * Math.PI) : 0.5 + 0.5 * Math.cos((q - 2.2) / 2.8 * Math.PI); }; const steigt = ((t % TAKT) + TAKT) % TAKT < 2.2; const hoch = (q) => h * 0.62 - q * h * 0.34;
  if (h > 500) { c.translate(270, h * 0.45); c.scale(1.55, 1.55); c.translate(-270, -h * 0.5); }
  c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 5; i += 1) { const x = ((i * 170 - t * 26) % 850 + 850) % 850 - 120; const y = h * (0.86 + (i % 2) * 0.07); for (const [dx, dy, r] of [[0, 0, 40], [42, 8, 34], [-40, 10, 30], [10, -20, 32]]) { c.beginPath(); c.arc(x + dx, y + dy, r, 0, 7); c.fill(); } }
  for (let i = 0; i < 26; i += 1) { const z = Math.ceil(t / 0.28) * 0.28 + i * 0.28; const q = ((z % TAKT) + TAKT) % TAKT; c.fillStyle = q < 2.2 ? '#c9fbff' : '#ffd23c'; c.beginPath(); c.arc(270 + (z - t) * 110, hoch(lage(z)), 7, 0, 7); c.fill(); }
  const y = hoch(lage(t)); const gr = 0.92 + lage(t) * 0.16; c.save(); c.translate(270, y); c.strokeStyle = '#6b4a1e'; c.lineWidth = 3; for (const v of [-1, 1]) { c.beginPath(); c.moveTo(v * 20, 56); c.lineTo(v * 17, 92); c.stroke(); } c.fillStyle = '#a8682f'; c.beginPath(); c.roundRect(-22, 90, 44, 30, 7); c.fill(); c.fillStyle = '#4fe3b0'; c.beginPath(); c.arc(0, 86, 14, Math.PI, 0); c.fill();
  c.scale(gr, gr); c.beginPath(); c.arc(0, 0, 56, Math.PI * 0.85, Math.PI * 0.15); c.quadraticCurveTo(38, 44, 18, 64); c.lineTo(-18, 64); c.quadraticCurveTo(-38, 44, -50, 25); c.closePath(); c.save(); c.clip(); [[56, 0], [40, 2], [22, 1], [8, 3]].forEach(([b, f]) => { c.fillStyle = STREIFEN[f]; c.beginPath(); c.ellipse(0, 4, b, 74, 0, 0, 7); c.fill(); }); c.restore(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); c.restore();
  if (h > 500) return; c.font = '64px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = steigt ? 'rgba(90,225,240,.75)' : 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(478, h - 82, steigt ? 52 : 40, 0, 7); c.fill(); c.fillText('👆', 484, h - (steigt ? 66 : 48));
}

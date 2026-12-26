// Gemeinsame Bühne der Inselspiele: Licht, Himmel, Kamera, Konfetti, viele gleiche Teile.
import { pixel } from '../schaerfe.js';
import {
  BufferAttribute, CanvasTexture, CircleGeometry, Color, DirectionalLight, Euler, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { baueCalli, bewegeCalli, raeumeAuf, umgebung } from './calli3d.js';
import { baueZelle } from './figur.js';

const speicher = new Map(); const farbwert = (f) => { let c = speicher.get(f); if (!c) { c = new Color(f); speicher.set(f, c); } return c; };
export const teil = (geo, f, x = 0, y = 0, z = 0) => { const g = geo.index ? geo.toNonIndexed() : geo; g.translate(x, y, z); g.deleteAttribute('uv'); const c = farbwert(f); const n = g.attributes.position.count; const a = new Float32Array(n * 3); for (let i = 0; i < n; i += 1) c.toArray(a, i * 3); g.setAttribute('color', new BufferAttribute(a, 3)); return g; };
export const form = (teile) => mergeGeometries(teile);
export const bild = (b, h, male) => { const l = Object.assign(document.createElement('canvas'), { width: b, height: h }); male(l.getContext('2d'), l); const t = new CanvasTexture(l); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t; };
export const matt = (f, extra) => new MeshStandardMaterial({ color: f, roughness: 0.5, ...extra });
export const bunt = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.45 });
export const glatt = (q) => q * q * (3 - 2 * q);

export function baueBuehne(leinwand, { himmel, oben = '#f3fbff', unten = '#9cc07a', licht = 0.95, sonne = 1.7, sonnenfarbe = '#fff0d2', umfeld = 0.42 }) {
  const r = new WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' }); const szene = new Scene(); szene.environment = umgebung(r); szene.environmentIntensity = umfeld; const kamera = new PerspectiveCamera(34, 1, 0.1, 300);
  const rund = new HemisphereLight(oben, unten, licht); szene.add(rund); const strahl = new DirectionalLight(sonnenfarbe, sonne); strahl.position.set(-6, 12, 14); szene.add(strahl);
  const netz = (geo, mat, x = 0, y = 0, z = 0, eltern = szene) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); eltern.add(m); return m; }; const gruppe = (x = 0, y = 0, z = 0, eltern = szene) => { const g = new Group(); g.position.set(x, y, z); eltern.add(g); return g; };
  const hinten = netz(new PlaneGeometry(1, 1), new MeshBasicMaterial({ depthWrite: false, map: bild(8, 512, (c) => { const g = c.createLinearGradient(0, 0, 0, 512); himmel.forEach(([o, f]) => g.addColorStop(o, f)); c.fillStyle = g; c.fillRect(0, 0, 8, 512); }) })); hinten.renderOrder = -9;
  const m4 = new Matrix4(); const pos = new Vector3(); const quat = new Quaternion(); const gr = new Vector3(); const eul = new Euler(); const farbe = new Color();
  const viele = (geo, mat, n, gefaerbt = false) => { const m = new InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; if (gefaerbt) for (let i = 0; i < n; i += 1) m.setColorAt(i, farbe.set('#fff')); szene.add(m); return m; };
  const stelle = (m, i, x, y, z, s = 1, { rx = 0, ry = 0, rz = 0, sy = s, sz = s, f = null } = {}) => { m.setMatrixAt(i, m4.compose(pos.set(x, y, z), quat.setFromEuler(eul.set(rx, ry, rz)), gr.set(s, sy, sz))); if (f) m.setColorAt(i, farbwert(f)); }; const fertig = (m, n) => { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
  let saat = 41; const zufall = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
  const ZAHL = 130; const staub = viele(new IcosahedronGeometry(1, 0), new MeshBasicMaterial({ color: '#fff' }), ZAHL, true); let koerner = [];
  const wirf = (x, y, n, k, f, z = 1.4) => { for (let i = 0; i < n && koerner.length < ZAHL; i += 1) { const a = zufall() * 6.283; koerner.push({ x, y, z, vx: Math.cos(a) * k * zufall(), vy: Math.sin(a) * k * zufall() + k * 0.4, rest: 1, f: Array.isArray(f) ? f[i % f.length] : f }); } };
  const kugel = new SphereGeometry(1, 18, 14); const schattenbild = new MeshBasicMaterial({ color: '#10233c', transparent: true, opacity: 0.25, depthWrite: false }); const schattenform = new CircleGeometry(1, 28).rotateX(-Math.PI / 2);
  const calli = baueCalli(); calli.g.scale.setScalar(0.72); szene.add(calli.g); let gross = 1; const TIEFE = 30;
  const b = {
    r, szene, kamera, netz, gruppe, viele, stelle, fertig, zufall, wirf, kugel, hinten, rund, strahl, breite: 16, hoehe: 10, hochkant: false, dt: 0.016, zuletzt: 0,
    zelle(m = 1) { const c = baueZelle(); c.g.scale.setScalar(m); szene.add(c.g); return c; }, calli(x, y, z, opt) { calli.g.position.set(x, y + 0.68, z); bewegeCalli(calli, b.dt, { zeit: b.t, ...opt }); calli.g.rotation.y = opt.dreh ?? 0; }, calliFigur: calli.g,
    schatten(x, y, z, m) { const s = netz(schattenform, schattenbild, x, y, z); s.scale.setScalar(m); return s; },
    // Passt den Ausschnitt so an, dass mindestens minB mal minH Einheiten zu sehen sind.
    passe(breitePx, hoehePx, dpr, minB, minH) { r.setPixelRatio(pixel(dpr, gross)); r.setSize(breitePx, hoehePx, false); kamera.aspect = breitePx / hoehePx; b.hochkant = breitePx < hoehePx; b.hoehe = Math.max(minH, minB * hoehePx / breitePx); b.breite = b.hoehe * breitePx / hoehePx; kamera.fov = 2 * Math.atan(b.hoehe / 2 / TIEFE) * 180 / Math.PI; kamera.updateProjectionMatrix(); },
    blicke(x, y, hoch = 1.2, ruettel = 0) { kamera.position.set(x + ruettel, y + hoch, TIEFE); kamera.lookAt(x + ruettel, y, 0); hinten.position.set(x, y - hoch * 3, -95); hinten.scale.set(b.breite * 4.8, b.hoehe * 4.8, 1); },
    welt(px, py) { pos.set(px * 2 - 1, 1 - py * 2, 0.5).unproject(kamera).sub(kamera.position); const q = -kamera.position.z / pos.z; return { x: kamera.position.x + pos.x * q, y: kamera.position.y + pos.y * q }; }, // Bildpunkt (0 bis 1) auf der Spielfläche z = 0
    beginn(zeit, ruhig) { b.dt = Math.min(0.05, Math.max(0.001, zeit - b.zuletzt || 0.016)); b.zuletzt = zeit; b.t = ruhig ? 0 : zeit; return b.dt; },
    ende() { koerner = koerner.filter((q) => { q.rest -= b.dt * 1.1; q.vy -= 9 * b.dt; q.x += q.vx * b.dt; q.y += q.vy * b.dt; return q.rest > 0; }); koerner.forEach((q, i) => stelle(staub, i, q.x, q.y, q.z, q.rest * 0.15, { f: q.f })); fertig(staub, koerner.length); r.render(szene, kamera); },
    leere() { koerner = []; b.zuletzt = 0; }, vereinfache() { if (gross <= 0.5) return false; gross -= 0.25; return true; }, zerstoere() { for (const t of Object.values(calli.muender)) t.dispose(); raeumeAuf(szene, r); },
  };
  return b;
}
export const KONFETTI = ['#ffe94d', '#35c04e', '#3f8cff', '#ff8a3d', '#ffffff'];
// Läuft, springt oder steht: bewegt die kleine Abwehrzelle.
export function bewegeZelle(z, { lauf = 0, gang = 0, luft = false, t = 0, zu = false, stauch = 1 }) {
  const w1 = Math.sin(lauf); z.rumpf.position.y = 1.02 + Math.abs(Math.cos(lauf)) * 0.1 * gang; z.rumpf.scale.set(1 / Math.sqrt(stauch), stauch, 1 / Math.sqrt(stauch)); const lid = zu ? 0.08 : t % 4.1 < 0.12 ? 0.1 : 1; z.augen.forEach((a) => { a.scale.y = lid; });
  z.fuesse.forEach((f, i) => { const v = i ? 1 : -1; f.position.set(v * 0.34, luft ? 0.05 : 0.16 + Math.max(0, w1 * v) * 0.3 * gang, 0.05 - Math.cos(lauf) * v * 0.42 * gang); }); z.haende.forEach((f, i) => { const v = i ? 1 : -1; f.position.set(v * 0.98, luft ? 0.6 : -0.12 + Math.abs(w1) * 0.08 * gang, 0.1 + Math.cos(lauf) * v * 0.45 * gang); });
}

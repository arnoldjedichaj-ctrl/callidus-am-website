// Dot-Figuren: runder Körper mit Gesicht, freien Händen und kleinen Füßen. Sie folgen dem Skelett des Avatars,
// deshalb laufen, sitzen, winken und turnen sie ohne eigene Bewegungen mit.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { netz, smin, ei, glied } from './netz.js';

const R = .42, MITTE = .6;
const stern = (x, y, z) => { let d = ei(x, y, z, 0, 0, 0, .33, .33, .25); for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i * Math.PI * .4, c = Math.cos(a), s = Math.sin(a); d = smin(d, glied(x, y, z * 1.12, [c * .12, s * .12, 0], [c * .44, s * .44, 0], .2, .085), .11); } return d; };
const wolke = (x, y, z) => { let d = ei(x, y, z, 0, -.08, 0, .4, .29, .32); for (const [a, b, c, r] of [[-.3, -.1, 0, .2], [.3, -.1, .01, .2], [-.19, .15, 0, .22], [.17, .17, -.02, .23], [0, .27, .01, .2], [-.13, .06, -.2, .2], [.17, .02, -.19, .2]]) d = smin(d, Math.hypot(x - a, y - b, z - c) - r, .055); return d; };
/* form: Körper, hand: Abstand der Hände, auge: Höhe und Abstand der Augen, oben: Höhe des Namensschilds */
export const DOTS = {
  keim: { name: 'Keimling', farbe: '#5fa777', form: (x, y, z) => smin(ei(x, y, z, 0, -.08, 0, .41, .35, .39), ei(x, y, z, 0, .14, 0, .31, .28, .3), .16), oben: 1.6 },
  dot: { name: 'Dot', farbe: '#96a05f', form: (x, y, z) => smin(ei(x, y, z, 0, .01, 0, .42, .42, .4), ei(x, y, z, 0, -.12, 0, .42, .31, .4), .1), oben: 1.3 },
  tropfen: { name: 'Tropfen', farbe: '#5b9fb8', form: (x, y, z) => smin(ei(x, y, z, 0, -.07, 0, .41, .37, .39), glied(x - .05 * Math.max(0, (y - .25) / .3) ** 2, y, z, [0, .08, 0], [0, .52, 0], .28, .025), .14), oben: 1.45 },
  wolke: { name: 'Wolke', farbe: '#eae8da', form: wolke, hand: .6, oben: 1.34 },
  stern: { name: 'Stern', farbe: '#e2b04a', form: stern, hand: .5, auge: [.05, .115], oben: 1.4 },
  planet: { name: 'Planet', farbe: '#c97b52', form: (x, y, z) => Math.hypot(x, y, z) - .385, hand: .66, oben: 1.32 },
};
export const DOTFARBEN = ['#96a05f', '#5fa777', '#5b9fb8', '#e2b04a', '#c97b52', '#a983b5', '#eae8da'];
export const istDot = (art) => Object.hasOwn(DOTS, art);

const stufe = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const speicher = {}, V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), GERADE = new THREE.Quaternion();
const vorn = (f, x, y) => { let a = 0, b = .7; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; f(x, y, m) < 0 ? a = m : b = m; } return a; }; // Oberfläche des Körpers vor dem Punkt (x, y)
const lage = (f, x, y, tief = 0) => { const z = vorn(f, x, y), e = .02, n = new THREE.Vector3(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); return { p: new THREE.Vector3(x, y, z).addScaledVector(n, tief), n }; };
const koerper = (art) => (speicher[art] ||= (() => {
  const { form: f, auge: [ay, ax] = [.07, .135] } = DOTS[art], g = netz(f, [-.62, -.56, -.5], [.62, .64, .5], .021), p = g.attributes.position, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = .8 + .24 * Math.min(1, Math.max(0, (y + .42) / .75)), w = z > 0 ? .75 * Math.exp(-((Math.abs(x) - ax - .085) ** 2 + (y - ay + .115) ** 2) / .0026) : 0, b = art === 'planet' ? 1 + .1 * Math.sin((y + x * .24) * 21 + Math.sin(x * 6) * .7) : 1; a.set([h * b * (1 + w * .16), h * b * (1 - w * .2), h * b * (1 - w * .22)], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
})());
const blatt = () => (speicher.blatt ||= (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.05, .1, .17, .12, .27, .05); s.bezierCurveTo(.2, -.06, .08, -.08, 0, 0); let g = new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .012, bevelThickness: .01, bevelSegments: 4, curveSegments: 20 }); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, .0005); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) - x * x * 1.1 + Math.abs(p.getY(i) - x * .12) * .28); } g.computeVertexNormals(); return g; })());
const G = {
  weiss: new THREE.SphereGeometry(1, 28, 20).scale(.066, .082, .034), pupille: new THREE.SphereGeometry(1, 24, 18).scale(.04, .053, .02), licht: new THREE.SphereGeometry(1, 12, 10).scale(.013, .015, .008),
  hand: new THREE.SphereGeometry(.088, 26, 20), fuss: new THREE.SphereGeometry(1, 26, 18).scale(.112, .078, .152),
};

export class Dot {
  constructor(art) {
    const d = this.d = DOTS[art], f = d.form, [ay, ax] = d.auge || [.07, .135]; this.art = art; this.gruppe = new THREE.Group(); this.rumpf = new THREE.Group(); this.gruppe.add(this.rumpf); this.neig = new THREE.Quaternion(); this.puls = 1;
    const S = THREE.MeshStandardMaterial, m = this.mat = { leib: new S({ vertexColors: true, roughness: .5, envMapIntensity: .8 }), glied: new S({ roughness: .5, envMapIntensity: .8 }), fuss: new S({ roughness: .55 }), weiss: new S({ color: '#fffdf6', roughness: .22 }), dunkel: new S({ color: '#20271c', roughness: .16 }), licht: new THREE.MeshBasicMaterial({ color: '#ffffff' }) };
    const neu = (eltern, g, mat, p) => { const n = new THREE.Mesh(g, mat); if (p) n.position.copy(p); eltern.add(n); return n; }; neu(this.rumpf, koerper(art), m.leib);
    this.augen = [-1, 1].map((s) => { const { p, n } = lage(f, s * ax, ay, .004), a = new THREE.Group(); a.position.copy(p); a.quaternion.setFromUnitVectors(V.set(0, 0, 1), n.lerp(new THREE.Vector3(0, 0, 1), .35).normalize()); this.rumpf.add(a); neu(a, G.weiss, m.weiss); neu(a, G.pupille, m.dunkel).position.set(-s * .008, -.002, .022); neu(a, G.licht, m.licht).position.set(.012, .02, .041); return a; });
    const bogen = []; for (let i = 0; i <= 14; i++) { const t = i / 7 - 1; bogen.push(lage(f, t * .072, ay - .15 + t * t * .034, .002).p); } this.mund = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bogen), 28, .0095, 8); neu(this.rumpf, this.mund, m.dunkel); for (const e of [bogen[0], bogen.at(-1)]) neu(this.rumpf, speicher.ecke ||= new THREE.SphereGeometry(.0095, 10, 8), m.dunkel, e);
    if (art === 'keim') { m.blatt = new S({ color: '#8fc25a', roughness: .5, side: THREE.DoubleSide }); this.spross = new THREE.Group(); this.spross.position.y = .4; this.rumpf.add(this.spross); neu(this.spross, speicher.stiel ||= new THREE.CylinderGeometry(.013, .02, .13, 12).translate(0, .05, 0), m.blatt); for (const s of [0, 1]) { const b = neu(this.spross, blatt(), m.blatt); b.position.y = .105; b.rotation.set(-.35, s * Math.PI + .25, .42); b.scale.setScalar(s ? .82 : 1); } }
    if (art === 'planet') { m.ring = new S({ color: '#ecd9a6', roughness: .45, side: THREE.DoubleSide }); this.ring = neu(this.rumpf, speicher.ring ||= new THREE.TorusGeometry(.535, .075, 14, 72).scale(1, 1, .13), m.ring); this.ring.rotation.set(Math.PI / 2 + .52, .2, 0); }
    this.haende = [0, 1].map(() => neu(this.gruppe, G.hand, m.glied)); this.fuesse = [0, 1].map(() => neu(this.gruppe, G.fuss, m.fuss));
  }
  faerbe(c) { const m = this.mat; m.leib.color.set(c); m.glied.color.set(c); m.fuss.color.set(c).multiplyScalar(.55); }
  /* Haltung vom Skelett übernehmen: Rumpf aus Becken und Brust, Hände und Füße aus ihren Gelenken */
  folge(a, dt) {
    const g = a.gruppe, k = a.kn, ort = (n, z) => g.worldToLocal(n.getWorldPosition(z)); g.updateMatrixWorld(true);
    const zeit = a.zeit, s = Math.min(1, a.s), sitzt = a.sitzt, b = ort(k.becken, V), tief = Math.max(-.35, Math.min(.5, .93 - b.y)), hops = sitzt || a.uebung !== null ? 0 : Math.abs(Math.cos(a.phase)) * .085 * s;
    const y = sitzt ? sitzt + .4 : MITTE - tief * (tief > 0 ? .42 : 1) + hops, druck = sitzt ? 1 : 1 - Math.max(0, tief) * .42 + (hops - .04 * s) * .5; this.rumpf.position.set(b.x * .8, y - (sitzt ? 0 : (1 - druck) * .2), b.z * .8 + (sitzt ? .05 : 0));
    // Neigung der Brust, abgeschwächt; der Kopf dreht den Blick mit
    g.getWorldQuaternion(Q2).invert(); k.brust.getWorldQuaternion(Q).premultiply(Q2); Q.slerp(GERADE, sitzt ? .8 : .42); const r = k.kopf.rotation; Q.multiply(Q2.setFromEuler(new THREE.Euler(r.x * .5, r.y * .7, r.z * .8 + (a.uebung === null ? Math.sin(a.phase) * .075 * s : 0)))); this.neig.slerp(Q, 1 - Math.exp(-dt * 16)); this.rumpf.quaternion.copy(this.neig);
    const luft = 1 + (a.atmung ?? .5 + .5 * Math.sin(zeit * 1.5)) * (a.atmung === undefined ? .016 : .075); this.puls += (luft - this.puls) * Math.min(1, dt * 10); const br = this.puls / Math.sqrt(druck); this.rumpf.scale.set(br, druck * (1 + (this.puls - 1) * .6), br);
    const mitte = this.rumpf.position, rand = (this.d.hand || R + .11) * br; ort(k.brust, W); const bx = W.x, by = W.y + .11, bz = W.z;
    for (const [i, n] of [[0, 'L'], [1, 'R']]) { // Hände: Lage zur Brust übertragen und vor die Oberfläche schieben
      const h = this.haende[i], q = i ? 1 : -1; ort(k['hand' + n], W); V.set((W.x - bx) * 1.35, (W.y - by) * .8 + (W.y < by ? .2 : -.02), (W.z - bz) * 1.05); if (sitzt) V.set(q * .4, -.13, .27); else { const v = stufe(V.z, .06, .22), u = 1 - stufe(W.y - by, -.16, -.03), x = Math.abs(V.x); V.x = q * (x + v * (1 - u) * Math.max(0, .45 - x)); V.y += v * u * (-.33 - V.y); } // vor dem Körper: Gesicht frei lassen
      const l = V.length() || 1, m = rand * (1 - .12 * Math.min(1, Math.max(0, V.z / l))); if (l < m) V.multiplyScalar(m / l); h.position.addVectors(mitte, V); if (h.position.y < .15) h.position.y = .15;
      const f = this.fuesse[i]; ort(k['fuss' + n], W); if (sitzt) { f.position.set(q * .17, sitzt + (this.ring ? -.02 : .06), this.ring ? .36 : .43); f.rotation.set(-.85, q * .2, 0); } else { f.position.set(W.x * 1.62, .078 + Math.max(0, W.y - .09) * .62, W.z * 1.05 + .045); g.getWorldQuaternion(Q2).invert(); k['fuss' + n].getWorldQuaternion(f.quaternion).premultiply(Q2); }
    }
    if (this.spross) this.spross.rotation.set(Math.sin(zeit * 1.9) * .07 - s * .22, 0, Math.sin(zeit * 1.3) * .08); if (this.ring) this.ring.rotation.y = .2 + Math.sin(zeit * .8) * .05;
  }
  weg() { this.mund.dispose(); for (const m of Object.values(this.mat)) m.dispose(); }
}

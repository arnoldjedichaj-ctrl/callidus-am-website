// Die eigene Pflanze: Stand auf dem Gerät und das wachsende Bäumchen. Eine erledigte Tagesaufgabe = ein Schritt, höchstens einer am Tag.
// Ausgelassene Tage schaden nie: Die Pflanze wartet einfach.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const SORTEN = [
  { name: 'Apfelbäumchen', frucht: 'Äpfel', blatt: ['#5c8f42', '#86b45c'], bluete: '#ffdfe6', reif: '#d0402c', gr: .072, form: [1, .92, 1] },
  { name: 'Zitronenbäumchen', frucht: 'Zitronen', blatt: ['#4f8540', '#7bae4c'], bluete: '#fffdf2', reif: '#f6cf2e', gr: .062, form: [.84, 1.2, .84] },
  { name: 'Kirschbäumchen', frucht: 'Kirschen', blatt: ['#5a8a3c', '#93b85a'], bluete: '#ffb3c9', reif: '#b01c34', gr: .046, form: [1, .96, 1] },
];
export const STUFEN = [[0, 'Samen'], [1, 'Keimling'], [3, 'Jungpflanze'], [7, 'Junges Bäumchen'], [12, 'Knospen'], [16, 'Blüte'], [22, 'Kleine Früchte'], [30, 'Reife Früchte']], REIF = 30;
export const stufe = (n) => STUFEN.findLast((s) => s[0] <= n)[1], naechste = (n) => STUFEN.find((s) => s[0] > n) || null;

/* ---------- Stand ---------- */
const LAGER = 'callidus-welt-pflanze', ganz = (n, max) => (Number.isInteger(n) && n >= 0 && n <= max ? n : 0);
const lies = () => { let d = null; try { d = JSON.parse(localStorage.getItem(LAGER)); } catch { /* privat */ } d = d && typeof d === 'object' ? d : {}; const n = ganz(d.n, REIF); return { sorte: ganz(d.sorte, SORTEN.length - 1), n, gesehen: Math.min(n, ganz(d.gesehen, REIF)), letzter: typeof d.letzter === 'string' ? d.letzter : '', fertig: Array.isArray(d.fertig) ? d.fertig.filter((x) => SORTEN[x]).slice(-60) : [] }; };
export const stand = lies(), hoerer = new Set();
const merke = () => { try { localStorage.setItem(LAGER, JSON.stringify(stand)); } catch { /* privat: gilt bis zum Schließen */ } for (const f of hoerer) f(); };
export function wachse(tag) { if (stand.letzter === tag || stand.n >= REIF) return false; stand.letzter = tag; stand.n++; merke(); return true; }
export const gesehen = () => { stand.gesehen = stand.n; merke(); };
export const waehleSorte = (i) => { if (SORTEN[i]) { stand.sorte = +i; merke(); } };
export function neuerSamen(i) { if (stand.n < REIF || !SORTEN[i]) return; stand.fertig.push(stand.sorte); Object.assign(stand, { sorte: +i, n: 0, gesehen: 0 }); merke(); }

/* ---------- Bäumchen ---------- */
const zufall = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, glatt = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const kurve = (g, p) => { let i = 0; while (i < p.length - 2 && g > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (g - a[0]) / (b[0] - a[0]))); };
const HOCH = [[0, 0], [1, .3], [3, .66], [7, 1.1], [12, 1.5], [16, 1.75], [22, 1.98], [30, 2.2]], DICK = [[0, .002], [1, .016], [3, .021], [7, .034], [16, .058], [30, .085]];
export const hoehe = (g) => kurve(g, HOCH);
const AST = 28, JE = 32, STAMMBLATT = 16, RING = 9, SEITEN = 7, BLUETEN = 54;

const farbig = (g, f) => { const p = g.attributes.position, c = new THREE.Color(), a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { c.set(f(p.getX(i), p.getY(i), p.getZ(i), i)); a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
function blattForm(breit, spitz) { // wächst entlang +y, Oberseite +z
  const g = new THREE.PlaneGeometry(1, 1, 2, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, t = p.getY(i) + .5, b = breit * Math.sin(Math.PI * Math.min(1, t ** (spitz ? .78 : 1.15) * .98 + .02)) ** (spitz ? .9 : .6); p.setXYZ(i, u * b, t, Math.abs(u) * b * .32 - t * t * .2); }
  g.computeVertexNormals(); return farbig(g, (x, y) => (Math.abs(x) < .02 ? '#ffffff' : y < .3 ? '#d9d9d9' : '#ececec'));
}
function bluetenForm() { const teile = []; for (let i = 0; i < 5; i++) { const g = new THREE.PlaneGeometry(1, 1, 2, 3), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const u = p.getX(k) * 2, t = p.getY(k) + .5; p.setXYZ(k, u * .36 * Math.sin(Math.PI * Math.min(1, t * .8 + .12)), t, .18 * t + u * u * .1); } teile.push(farbig(g.rotateZ(i * Math.PI * .4), (x, y) => (Math.hypot(x, y) < .34 ? '#f0b9c6' : '#ffffff'))); }
  teile.push(farbig(new THREE.SphereGeometry(.17, 8, 6).translate(0, 0, .1), () => '#f3bd3c')); const g = mergeGeometries(teile); g.computeVertexNormals(); return g; }
const fruchtForm = () => mergeGeometries([farbig(new THREE.SphereGeometry(1, 16, 12).translate(0, -1, 0), (x, y) => (y > -.12 ? '#b9a98c' : '#ffffff')), farbig(new THREE.CylinderGeometry(.07, .07, 1, 5).translate(0, .4, 0), () => '#6b5638')]);

export class Pflanze {
  constructor(sorte = 0, fein = true) {
    const S = THREE.MeshStandardMaterial, z = zufall(4711), g = this.gruppe = new THREE.Group(), je = fein ? JE : 16; this.je = je; this.mass = fein ? 1 : 1.35;
    const n = (AST + 1) * (RING + 1) * SEITEN, ix = []; for (let a = 0; a <= AST; a++) for (let r = 0; r < RING; r++) for (let s = 0; s < SEITEN; s++) { const o = (a * (RING + 1) + r) * SEITEN, q = o + s, w = o + (s + 1) % SEITEN; ix.push(q, w, q + SEITEN, w, w + SEITEN, q + SEITEN); }
    const h = this.holz = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); h.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); h.setIndex(ix); this.rinde = new S({ color: '#7f9a4c', roughness: .85, side: THREE.DoubleSide });
    const viele = (geo, mat, zahl) => { const m = new THREE.InstancedMesh(geo, mat, zahl); m.frustumCulled = false; m.setColorAt(0, new THREE.Color()); g.add(m); return m; }, stoff = (rau) => new S({ vertexColors: true, roughness: rau, side: THREE.DoubleSide, envMapIntensity: .9 });
    const holz = new THREE.Mesh(h, this.rinde); holz.frustumCulled = false; g.add(holz); this.laub = viele(blattForm(.27, true), stoff(.6), AST * je + STAMMBLATT); this.keim = viele(blattForm(.42, false), stoff(.55), 2); this.blueten = viele(bluetenForm(), stoff(.6), BLUETEN); this.fruechte = viele(fruchtForm(), new S({ vertexColors: true, roughness: .62, envMapIntensity: .45 }), BLUETEN);
    // Bauplan: immer derselbe Baum, nur unterschiedlich weit gewachsen
    this.aeste = Array.from({ length: AST }, (_, i) => { const t = .36 + .62 * ((i * .4142 + .1) % 1); return { t, ab: 3.4 + i * .66, a: i * 2.4 + z() * .5, l: (.45 + .95 * Math.sin(Math.PI * (.2 + .72 * (t - .36) / .62)) ** .8 * .85) * (.86 + z() * .3), hoch: .06 + t * .7 + z() * .18, blatt: Array.from({ length: je }, (_, j) => ({ u: (j + .6) / je, w: z() * 6.283, neig: z(), gr: .8 + z() * .45, f: z() })) }; });
    this.stellen = Array.from({ length: BLUETEN }, (_, i) => ({ ast: i % AST, u: .5 + .5 * ((i * .377 + z() * .2) % 1), w: z() * 6.283, x: z(), spaet: z() * 1.6 })); this.setzSorte(sorte);
  }
  setzSorte(i) { const s = this.s = SORTEN[i] || SORTEN[0], a = new THREE.Color(s.blatt[0]), b = new THREE.Color(s.blatt[1]), c = new THREE.Color(); this.nr = i; let k = 0; for (const x of this.aeste) for (const l of x.blatt) this.laub.setColorAt(k++, c.copy(a).lerp(b, l.f * .65 + l.u * .35)); for (let j = 0; j < STAMMBLATT; j++) this.laub.setColorAt(k++, c.copy(a).lerp(b, .45 + j % 3 * .2)); for (const j of [0, 1]) this.keim.setColorAt(j, c.set('#8fc25e')); this.laub.instanceColor.needsUpdate = this.keim.instanceColor.needsUpdate = true; if (this.g !== undefined) this.setz(this.g); }
  rohr(nr, punkt, r0, r1) { // ein Stamm oder Ast als Schlauch ins gemeinsame Netz
    const p = this.holz.attributes.position.array, n = this.holz.attributes.normal.array, d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3(); let o = nr * (RING + 1) * SEITEN * 3;
    for (let r = 0; r <= RING; r++) { const t = r / RING; punkt(t, v); punkt(Math.min(1, t + .03), w); punkt(Math.max(0, t - .03), d); d.subVectors(w, d); if (d.lengthSq() < 1e-10) d.set(0, 1, 0); d.normalize(); a.set(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(); b.crossVectors(d, a); const R = r0 + (r1 - r0) * t; for (let s = 0; s < SEITEN; s++) { const q = s / SEITEN * 6.2832, c = Math.cos(q), e = Math.sin(q); for (const x of ['x', 'y', 'z']) { const m = a[x] * c + b[x] * e; p[o] = v[x] + m * R; n[o++] = m; } } }
  }
  setz(g) { // g = Zahl der geschafften Aufgaben, Zwischenwerte für das Wachsen
    this.g = g; const H = hoehe(g), D = kurve(g, DICK), M = new THREE.Matrix4(), hoch = new THREE.Vector3(0, 1, 0), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color(), gruen = new THREE.Color('#7fae4a'), reif = new THREE.Color(this.s.reif);
    const stamm = (t, v) => v.set(Math.sin(t * 5.2) * .035 * H, t * H - .02, (Math.sin(t * 4 + .6) - .565) * .03 * H), lege = (m, i, gr, r = null) => { if (gr < .002) { M.makeScale(0, 0, 0); m.setMatrixAt(i, M); return; } y.normalize(); z.copy(r || hoch).addScaledVector(y, -(r || hoch).dot(y)); if (z.lengthSq() < .001) z.set(0, 0, 1); z.normalize(); x.crossVectors(y, z); M.makeBasis(x, y, z).scale(s.set(gr, gr, gr)).setPosition(p); m.setMatrixAt(i, M); };
    this.rinde.color.set('#86a852').lerp(c.set('#8a6446'), glatt((g - 3) / 9)); this.rohr(0, stamm, D, D * .32);
    const lagen = this.aeste.map((a, i) => { const w = glatt((g - a.ab) / 7.5), L = a.l * w, f = new THREE.Vector3(), si = Math.sin(a.a), co = Math.cos(a.a); stamm(a.t, f); const punkt = (t, v) => v.set(f.x + si * L * (t - .16 * t * t), f.y + L * (a.hoch * t + .3 * t * t - .22 * t * t * t), f.z + co * L * (t - .16 * t * t)); this.rohr(i + 1, punkt, w ? D * (.52 - .22 * a.t) * (.3 + .7 * w) : 0, w ? .004 : 0); return { w, punkt, si, co }; }); this.holz.attributes.position.needsUpdate = this.holz.attributes.normal.needsUpdate = true;
    let i = 0; const m = this.mass; this.aeste.forEach((a, j) => { const { w, punkt, si, co } = lagen[j]; for (const b of a.blatt) { const k = glatt((w - b.u * .72) / .28) * b.gr; if (k > .002) { const u = .16 + .84 * b.u; punkt(u, p); const q = b.w + b.u * 9, sx = Math.sin(q), cx = Math.cos(q); y.set(si * (.35 + u * .5) + sx * .95, .12 + b.neig * .75 - (1 - u) * .2, co * (.35 + u * .5) + cx * .95); p.x += sx * .03; p.z += cx * .03; p.y += (b.neig - .4) * .1; } lege(this.laub, i++, k * .225 * m); } });
    for (let j = 0; j < STAMMBLATT; j++) { const ab = 1.25 + j * .42, k = glatt((g - ab) / 1.6) * (1 - glatt((g - 9 - j * .5) / 4)), t = Math.min(1, .34 + .66 * (j + 1) / Math.max(4, Math.min(STAMMBLATT, (g - 1.25) / .42 + 1))), q = j * 2.4; stamm(t, p); y.set(Math.sin(q), .75 - .02 * j, Math.cos(q)); lege(this.laub, i++, k * (.2 + .07 * Math.min(1, g / 5))); } this.laub.instanceMatrix.needsUpdate = true;
    for (const j of [0, 1]) { const o = j ? -1 : 1; stamm(Math.min(1, .27 / Math.max(.27, H)), p); y.set(o, .62, .25 * o); lege(this.keim, j, .24 * glatt(g / .9) * (1 - glatt((g - 6) / 4))); } this.keim.instanceMatrix.needsUpdate = true;
    this.stellen.forEach((o, j) => { const a = lagen[o.ast], q = o.w; a.punkt(o.u, p); const G = g - o.spaet, traegt = j % 9 < (this.nr === 2 ? 7 : 4), auf = glatt((G - 12.5) / 3), ab2 = j % 5 === 0 ? 0 : glatt((G - 19) / 2.4), knospe = glatt((G - 10.2) / 1.8) * .55; y.set(Math.sin(q), .5, Math.cos(q)); p.x += y.x * .05; p.y += .07; p.z += y.z * .05; z.set(a.si + Math.sin(q) * .8, .9, a.co + Math.cos(q) * .8); y.set(-z.z, .2, z.x); const nach = z.clone(); lege(this.blueten, j, a.w > .5 ? .062 * this.mass * (knospe * (1 - auf) + auf) * (1 - ab2) * (.85 + o.x * .3) : 0, nach); this.blueten.setColorAt(j, c.set(this.s.bluete).lerp(new THREE.Color('#d8708c'), (1 - auf) * .55));
      const f = traegt ? glatt((G - 19.5) / 9) : 0; if (f > .01 && a.w > .5) { a.punkt(o.u, p); p.y -= .07; const e = this.s.gr * this.mass * (.35 + .65 * f), F = this.s.form; M.makeRotationY(q).scale(s.set(e * F[0], e * F[1], e * F[2])).setPosition(p); } else M.makeScale(0, 0, 0); this.fruechte.setMatrixAt(j, M); this.fruechte.setColorAt(j, c.copy(gruen).lerp(reif, glatt((G - 23.5) / 5))); });
    for (const o of [this.blueten, this.fruechte]) o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; this.blueten.visible = g > 10; this.fruechte.visible = g > 19;
  }
}

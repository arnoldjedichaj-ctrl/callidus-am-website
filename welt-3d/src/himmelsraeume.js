// Zwei offene Räume ohne Decke: Sternwarte (echter Himmel über dem gewählten Ort) und Atemgarten (Blüte am Wasser).
import * as THREE from 'three';
import * as W from './welt.js';
import * as S from './sterne.js';
import * as I from './inhalte.js';
import { leinwand, SERIF, SANS } from './bau.js';
import { atem } from './atem.js';
import { nummer } from './atem-uebungen.js';
import { Avatar } from './avatar.js';

export const nah = (kam, r) => Math.hypot(kam.x - r.x, kam.z - r.z) < 14, ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function kuppel(r, farbe, y = 8.2) { // Holzrippen bis zum offenen Ring, darüber der Himmel
  for (let i = 0; i < 12; i++) { const a = Math.PI / 12 + i * Math.PI / 6, dx = Math.sin(a), dz = Math.cos(a); let k = 0; while (Math.abs(dz * k) < 6.35 && Math.abs(dx * k) < W.hb(dz * k) - .15) k += .05; r.rohr(farbe, [[dx * k, W.H - .1, dz * k], [dx * k * .86, W.H + 1.7, dz * k * .86], [dx * k * .55, y - .7, dz * k * .55], [dx * 1.7, y, dz * 1.7]], .07, 22, 6); }
  r.reif(farbe, 1.7, .09, 0, y, 0); for (const z of [6.4, -6.4]) r.kiste(farbe, W.hb(z) * 2, .16, .2, 0, W.H - .1, z); for (const s of [-1, 1]) r.rohr(farbe, [[s * (W.hb(6.4) - .1), W.H - .03, 6.4], [s * (W.hb(0) - .1), W.H - .03, 0], [s * (W.hb(-6.4) - .1), W.H - .03, -6.4]], .09, 6, 6);
}

/* ---------- Sternwarte ---------- */
export const sternwarte = (oeffne) => (b, r, ort) => {
  const auf = () => { oeffne(b, `${import.meta.env.BASE_URL}sterne.html`, 'Sternwarte'); stand = 0; }, R = 300; kuppel(r, 'holz:#6d4f38');
  // Himmel: Kuppel, Sterne, Linien, Planeten und Mond
  const g = new THREE.Group(); r.haenge(g, 0, 1.6, 0); const an = (m, o) => { m.frustumCulled = false; m.renderOrder = o; g.add(m); return m; };
  an(new THREE.Mesh(new THREE.SphereGeometry(R + 20, 40, 28), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float h=p.y+.012*sin(atan(p.z,p.x)*17.)+.02*sin(atan(p.z,p.x)*5.+1.);vec3 c=mix(vec3(.030,.052,.105),vec3(.004,.007,.020),smoothstep(0.,.75,h));c=mix(vec3(.006,.011,.009),c,smoothstep(-.004,.004,h));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })), -5);
  const D = S.daten.sterne.filter((s) => s[2] < 5.4), pos = new Float32Array(D.length * 3), far = new Float32Array(D.length * 3), gr = new Float32Array(D.length), c = new THREE.Color();
  D.forEach((s, i) => { c.set(S.sternfarbe(s[3])).multiplyScalar(Math.min(1, 1.25 - s[2] * .15)); far.set([c.r, c.g, c.b], i * 3); gr[i] = Math.max(1.5, 6.4 - s[2] * 1.05); });
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(far, 3)); sg.setAttribute('gr', new THREE.BufferAttribute(gr, 1)); const uz = { value: 0 };
  an(new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: { t: uz }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float gr;attribute vec3 color;varying vec3 f;uniform float t;void main(){f=color*(.88+.12*sin(t*2.6+position.x*3.+position.z));gl_PointSize=position.y<11.?0.:gr*1.35;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 f;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(f,1.)*smoothstep(1.,.35,d);\n#include <colorspace_fragment>\n}' })), -3);
  const lg = new THREE.BufferGeometry(), anzahl = S.daten.bilder.reduce((n, x) => n + x.l.reduce((m, l) => m + (l.length / 2 - 1) * 2, 0), 0), lp = new Float32Array(anzahl * 3); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); an(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#7fa4e6', transparent: true, opacity: .34, depthWrite: false })), -4);
  const schild = (text, farbe, h) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: leinwand(512, 80, (q) => { q.font = `600 46px ${SANS}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = farbe; q.fillText(text, 256, 42, 500); }), transparent: true, depthWrite: false })); s.scale.set(h * 6.4, h, 1); return an(s, -2); }, setz = (o, v, k = R) => { o.visible = v[1] > .03; o.position.set(v[0] * k, v[1] * k, v[2] * k); };
  const namen = S.daten.bilder.filter((x) => x.r === 1 || /Leier|Kleiner Bär|Kreuz|Drache|Herkules/.test(x.n)).map((x) => ({ p: x.p, s: schild(x.n, '#9dbcf2', 9) }));
  const licht = (farbe, d) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: leinwand(64, 64, (q) => { const v = q.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, '#fff'); v.addColorStop(.28, farbe); v.addColorStop(.42, farbe + '55'); v.addColorStop(1, farbe + '00'); q.fillStyle = v; q.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false })); s.scale.setScalar(d); return an(s, -1); };
  const planeten = S.PLANETEN.map(([n, f]) => ({ n, k: licht(f, n === 'Venus' || n === 'Jupiter' ? 13 : 10), s: schild(n, f, 9) })), mc = document.createElement('canvas'); mc.width = mc.height = 256; const mt = new THREE.CanvasTexture(mc); mt.colorSpace = THREE.SRGBColorSpace; const mond = an(new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, transparent: true, depthWrite: false })), -1), mondName = schild('Mond', '#f6f0dc', 9); mond.scale.setScalar(26);
  // Tafel: was heute Nacht zu sehen ist
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 800; const q = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  let stand = 0, ortAlt = '';
  const rechne = () => {
    if (Date.now() - stand < 60000 && ortAlt === S.ort()[0]) return; stand = Date.now(); ortAlt = S.ort()[0]; const n = S.nacht(), h = S.himmel(n.gut);
    D.forEach((s, i) => { const v = S.vektor(h.um(s[0], s[1])); pos[i * 3] = v[0] * R; pos[i * 3 + 1] = v[1] * R; pos[i * 3 + 2] = v[2] * R; }); sg.attributes.position.needsUpdate = true;
    let j = 0; for (const x of S.daten.bilder) for (const l of x.l) { let vor = null; for (let i = 0; i < l.length; i += 2) { const o = h.um(l[i], l[i + 1]), v = S.vektor(o); if (vor) { const da = vor[1] > 0 && v[1] > 0; for (const p of [vor, da ? v : vor]) { lp[j++] = p[0] * R; lp[j++] = p[1] * R; lp[j++] = p[2] * R; } } vor = v; } } lg.attributes.position.needsUpdate = true;
    for (const x of namen) setz(x.s, S.vektor(h.um(...x.p)), R - 6); for (const x of planeten) { const o = h.planeten.find((p) => p.n === x.n).o, v = S.vektor(o); setz(x.k, v); setz(x.s, S.vektor([o[0], o[1] - 3.2]), R - 4); x.s.visible = x.k.visible; }
    setz(mond, S.vektor(h.mond)); setz(mondName, S.vektor([h.mond[0], h.mond[1] - 4.4]), R - 4); mondName.visible = mond.visible; const m = mc.getContext('2d'); m.clearRect(0, 0, 256, 256); S.malMond(m, 128, 128, 104, h.alter, S.mondwinkel(h.mond, h.sonne)); mt.needsUpdate = true;
    q.fillStyle = '#101a30'; q.fillRect(0, 0, 1200, 800); q.fillStyle = '#ffe9c0'; q.font = `70px ${SERIF}`; q.fillText(`Der Himmel über ${ortAlt}`, 60, 110, 1080); q.fillStyle = '#a9bbdc'; q.font = `34px ${SANS}`; q.fillText(n.dunkel ? `So sieht er gerade aus, um ${S.uhr(n.gut)} Uhr dort.` : `So sieht er heute um ${S.uhr(n.gut)} Uhr dort aus.`, 60, 165, 1080);
    S.malMond(q, 1040, 330, 84, h.alter, S.mondwinkel(h.mond, h.sonne)); q.textAlign = 'center'; q.fillStyle = '#f6f0dc'; q.font = `600 30px ${SANS}`; q.fillText(S.phase(h.alter), 1040, 462, 300); q.textAlign = 'left';
    S.heute(n).filter((x) => x.name !== 'Mond').forEach((x, i) => { const y = 262 + i * 92; q.fillStyle = x.da ? '#fff' : '#7d8aa6'; q.font = `600 42px ${SANS}`; q.fillText(x.name, 60, y); q.font = `32px ${SANS}`; q.fillStyle = x.da ? '#a9bbdc' : '#7d8aa6'; q.fillText(x.da ? `gegen ${S.uhr(x.t)} Uhr im ${S.richtung(x.az)}` : 'heute nicht zu sehen', 290, y, 560); });
    q.fillStyle = '#8194b8'; q.font = `26px ${SANS}`; q.fillText('Sterne: d3-celestial, © 2015 Olaf Frohn. Planeten und Mond hier berechnet.', 60, 745, 1080); tex.needsUpdate = true;
  };
  ort.beim = rechne; let takt = 0, sofort = true; b.laufend.push((t, dt, kam) => { if (!nah(kam, r)) return; if (!ruhig) uz.value = t; if (sofort || (takt += dt) > 3) { takt = 0; sofort = false; rechne(); } });
  { const [x, z, a] = W.seite(-1, .5, .12); W.bild(r, tex, 3.9, 2.6, x, 2.2, z, a); }
  // Fernrohr auf drei Beinen
  const x = 0, z = -1.6; W.teppich(r, 0, z, 3.4, r.art.teppich); W.sockel(r, x, z, r.farbe); r.zylinder('holz:#78563c', .1, .14, 1.05, x, .25, z, 20); r.form('gold', new THREE.SphereGeometry(.17, 24, 16), x, 1.36, z); const N = -.72, rohr = (mat, r1, r2, l, mitte) => r.form(mat, new THREE.CylinderGeometry(r1, r2, l, 32), x, 1.5 + Math.cos(N) * mitte, z + Math.sin(N) * mitte, N);
  rohr('holz:#5b2f22', .2, .18, 1.7, .35); rohr('gold', .235, .235, .12, 1.22); rohr('gold', .21, .21, .07, .35); rohr('gold', .195, .195, .08, -.48); rohr('gold', .075, .06, .34, -.68); rohr('*#bcd6ff', .19, .19, .02, 1.29);
  r.ding(x, 1.5, z, 'Durchs Fernrohr schauen', auf, 2.6); W.pult(r, 2.7, 1.6, -.4, 'Ort wählen', auf, '#bcd6ff');
  W.sofa(b, r, 6, -3.2, -Math.PI / 2 - .5, '#3a4a78', 2.4, '#e3c48f'); W.sessel(b, r, -5.4, -4.4, Math.PI / 3, '#6d5a86'); { const [u, v, a] = W.seite(1, .42, .3); W.regal(r, u, v, a, 2.2); } W.tisch(r, 4.2, -5.2); W.stapel(r, 4.15, .51, -5.2, 3, .4); W.pflanze(r, -4.6, 4.6, 1.2, 2);
  W.stehlampe(r, -7.4, -5.2, 1.6); W.stehlampe(r, 7.9, -5.3, 1.6); r.lampe(0, 2.2, 3.4, .9, '#ffcf94', 0); r.lampe(-4.6, 2.2, 0, .8, '#cfdcff', 0); r.lampe(4.6, 2.2, 0, .8, '#ffd9a0', 0); r.lampe(0, 2.6, -2, .8, '#cfdcff', 0);
};

/* ---------- Atemgarten ---------- */
export function atemgarten(b, r, ort) {
  const z = -1.1, T = 3.1; kuppel(r, 'holz:#9b7552'); r.scheibe('stein:#d9c3a0', T + .95, .02, T, 0, z); r.form('stein:#cbb08a', new THREE.LatheGeometry([[T, 0], [T, .34], [T + .1, .4], [T + .32, .4], [T + .42, .32], [T + .42, 0]].map((p) => new THREE.Vector2(...p)), 72), 0, 0, z); r.rund(T + .4, .6, 0, 0, z);
  const ut = { value: 0 }, ua = { value: 0 };
  r.haenge(new THREE.Mesh(new THREE.CircleGeometry(T + .02, 72).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { t: ut, a: ua }, vertexShader: 'varying vec2 p;varying vec3 v;void main(){p=position.xz;vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;gl_Position=projectionMatrix*q;}', fragmentShader: `varying vec2 p;varying vec3 v;uniform float t,a;void main(){float l=length(p),w=sin(l*7.-t*1.3)*.5+.5,k=sin(p.x*5.+t*.7+sin(p.y*4.))*sin(p.y*6.-t*.5);vec3 c=mix(vec3(.05,.26,.29),vec3(.10,.42,.42),w*.5+k*.18);c+=vec3(1.,.55,.55)*exp(-l*1.35)*(.25+.55*a);c+=vec3(.9,.95,.8)*pow(max(0.,w*k),6.)*.5;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })), 0, .27, z);
  // Blüte: drei Kränze aus Blütenblättern, die sich mit dem Atem öffnen
  const blatt = new THREE.PlaneGeometry(1, 1, 8, 12), p = blatt.attributes.position, f = new Float32Array(p.count * 3), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, y = p.getY(i) + .5, br = .34 * Math.max(0, Math.sin((y * .91 + .09) * Math.PI)) ** .75; p.setXYZ(i, u * br, y, .16 * Math.sin(y * Math.PI) - u * u * br * .55); c.set('#fff2ea').lerp(new THREE.Color('#e8798f'), Math.min(1, y * y * 1.05)); f.set([c.r, c.g, c.b], i * 3); } blatt.setAttribute('color', new THREE.BufferAttribute(f, 3)); blatt.computeVertexNormals();
  const kr = [[7, 1.05, .22, .62], [9, 1.4, .42, 1.02], [11, 1.75, .62, 1.38]], n = kr.reduce((s, k) => s + k[0], 0), bl = new THREE.InstancedMesh(blatt, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .55, emissive: '#ff9a9a', emissiveIntensity: .18 }), n); bl.frustumCulled = false; r.haenge(bl, 0, .42, z);
  const m = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), qu = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(); let alt = -1;
  const lege = (a) => { if (Math.abs(a - alt) < .0015) return; alt = a; let i = 0; kr.forEach(([zahl, l, zu, offen], k) => { for (let j = 0; j < zahl; j++) { const w = (j + k * .5) / zahl * Math.PI * 2; e.set(.10 + zu * .25 + (offen - .1 - zu * .25) * a, w, 0); m.compose(v.set(Math.sin(w) * .14, 0, Math.cos(w) * .14), qu.setFromEuler(e), s.set(l * (.92 + .14 * a), l * (.92 + .12 * a), l)); bl.setMatrixAt(i++, m); } }); bl.instanceMatrix.needsUpdate = true; bl.material.emissiveIntensity = .14 + .3 * a; kern.material.color.set('#ffdf8a').multiplyScalar(.7 + .5 * a); };
  const kern = r.haenge(new THREE.Mesh(new THREE.SphereGeometry(.2, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffdf8a' })), 0, .72, z);
  // Zwei Standmatten vor der Blüte: rechts macht eine Figur die Übung vor, links steht der Besucher
  const M = 2.95, vor = new Avatar({ art: 'sport', frisur: 'dutt', haut: '#dda883', haar: '#5e3b24' }); vor.nenne('Atemtrainer'); for (const s1 of [-1, 1]) { r.scheibe('stoff:#838961', .62, .024, 0, s1 * 1.15, M); r.scheibe('stoff:#f5f7e9', .57, .027, .53, s1 * 1.15, M); } r.haenge(vor.gruppe, 1.15, .02, M); b.leute.push(vor); vor.mach(nummer(0, 1)); b.atem = { mitte: r.welt(0, 0, M), vor };
  for (let i = 0; i < 11; i++) { const a = i * 2.4 + .5, R = 1.75 + (i % 4) * .3, g = .2 + (i % 3) * .07; r.form(['*#3f7a4c', '*#55925a', '*#346a45'][i % 3], new THREE.CircleGeometry(g, 26, .35, 5.75), Math.sin(a) * R, .285, z + Math.cos(a) * R, -Math.PI / 2, a); }
  for (let i = 0; i < 7; i++) { const a = i * .9 + .2, x = Math.sin(a) * (T + .22), y = z + Math.cos(a) * (T + .22); W.kerze(r, x, .4, y); }
  // Rasen, Sitzkissen, Pflanzen
  for (const [x, y, a, farbe] of [[-4.9, 1.6, 2.25, '#b5673f'], [4.9, 1.6, -2.25, '#9aa173'], [-5.4, -3.6, 1.1, '#9aa173'], [5.4, -3.6, -1.1, '#b5673f']]) W.sofa(b, r, x, y, a, farbe, 1.5, '#ead9b8');
  for (let i = 0; i < 16; i++) { const s1 = i % 2 ? 1 : -1, t = (Math.floor(i / 2) + .5) / 8, zz = 5.4 - 11.4 * t; W.pflanze(r, s1 * (W.hb(zz) - .75), zz, 1.25 + (i * 7 % 5) * .16, i); }
  for (let i = 0; i < 40; i++) { const s1 = i % 2 ? 1 : -1, zz = 5 - (i * 1.37 % 11), x = s1 * (W.hb(zz) - 1.3 - (i * .61 % .5)); r.zylinder('#5d8a4c', .008, .008, .24, x, .01, zz, 4); r.form(['#f6efe0', '#f2c14e', '#e8866a', '#c9a6e0'][i % 4], new THREE.SphereGeometry(.055, 8, 6).scale(1, .7, 1), x, .26, zz); }
  for (let i = 0; i < 4; i++) { const y0 = 5 - i * 3.6; W.lichterkette(r, [[-W.hb(y0) + .3, 4.4, y0], [0, 6.2, y0 * .6], [W.hb(y0) - .3, 4.4, y0]], 18, .3); }
  r.lampe(0, 1.6, z, 1.6, '#ffc6b4', 0); r.lampe(0, 3.4, 3.6, 1.5, '#ffd9a0', 0); for (const s1 of [-1, 1]) { r.lampe(s1 * 5.6, 2.6, -3, 1.6, '#ffe2b4', 0); r.lampe(s1 * 4, 2.6, 2.4, 1.3, '#ffe2b4', 0); }
  W.pult(r, 4, 2.3, -.6, 'Übung aussuchen', () => atem.zeig(), '#ffd3c4'); r.ding(0, 1, z + T + .4, 'Atemübungen', () => atem.zeig(), 1.6);
  b.laufend.push((t, dt, kam) => { if (!nah(kam, r)) { if (atem.an) atem.stopp(); return; } if (!ruhig) ut.value = t; const a = ruhig && !atem.an ? .55 : atem.wert(); ua.value = a; lege(a); atem.bild(); });
}

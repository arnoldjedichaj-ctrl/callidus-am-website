// Gewächshaus (Ort 22, Tor in der Küche): In der Mitte steht die eigene Pflanze. Jede erledigte Tagesaufgabe lässt sie einen Schritt wachsen.
import * as THREE from 'three';
import * as W from './welt.js';
import * as J from './inhalte2.js';
import * as P from './pflanze.js';
import { zeig, schliesse, e, tafelOffen } from './inhalte.js';
import { kuppel, nah, ruhig } from './himmelsraeume.js';
import { leinwand, glanz, F, SERIF, SANS } from './bau.js';

/* ---------- Tafel zur Pflanze ---------- */
const aufgaben = (n) => (n === 1 ? 'eine Aufgabe' : `${n} Aufgaben`);
const weg = () => { const n = P.stand.n, w = P.naechste(n); return !n ? (J.erledigt() ? 'Mit deiner nächsten Tagesaufgabe keimt der Samen.' : 'Erledige die Tagesaufgabe, dann keimt der Samen.') : w ? `Noch ${aufgaben(w[0] - n)} bis „${w[1]}“.` : `Geschafft! Deine ${P.SORTEN[P.stand.sorte].frucht} sind reif.`; };
const sorten = (tu) => P.SORTEN.map((s, i) => `<button type="button" class="antwort" data-tu="${tu}" data-wert="${i}" ${tu === 'sorte' && i === P.stand.sorte ? 'disabled' : ''}><b>${s.name}</b>${tu === 'sorte' && i === P.stand.sorte ? '<small>wächst gerade bei dir</small>' : ''}</button>`).join('');
export function zeigPflanze() {
  const s = P.stand, da = J.erledigt(), reif = s.n >= P.REIF;
  zeig(`<p class="art">Deine Pflanze · ${e(P.stufe(s.n))}</p><h2>${P.SORTEN[s.sorte].name}</h2><p class="kurz">${weg()}</p><div class="wuchs" role="img" aria-label="${s.n} von ${P.REIF} Schritten"><i style="width:${s.n / P.REIF * 100}%"></i></div><p class="klein">${s.n} von ${P.REIF} Schritten</p>
    <p>${reif ? 'Stell das Bäumchen auf die Bank zu deiner Sammlung und säe einen neuen Samen.' : da ? !s.n ? 'Der Samen liegt gut in der Erde. Morgen wartet eine neue Aufgabe.' : 'Für heute ist sie gegossen. Morgen wartet eine neue Aufgabe.' : 'Mit jeder erledigten Tagesaufgabe bekommt sie Wasser und wächst ein Stück, einmal am Tag.'}</p>
    ${reif ? '<h3>Was möchtest du als Nächstes säen?</h3>' + sorten('neu') : `<div class="taten"><button type="button" class="knopf" data-tu="heute">${da ? 'Aufgabe von heute ansehen' : 'Zur Aufgabe von heute'}</button></div><details><summary>Andere Sorte wählen</summary>${sorten('sorte')}<p class="klein">Dein Fortschritt bleibt dabei erhalten.</p></details>`}
    ${s.fertig.length ? `<p>Auf der Bank ${s.fertig.length === 1 ? 'steht ein fertiges Bäumchen' : `stehen ${s.fertig.length} fertige Bäumchen`}${s.fertig.length > 6 ? ', zu sehen sind die letzten sechs' : ''}.</p>` : ''}<p class="klein">Lässt du Tage aus, passiert ihr nichts. Sie wartet auf dich. Die Pflanze ist nur auf diesem Gerät gespeichert.</p>`,
  { heute: () => J.zeigImpuls(J.heute()), sorte: (i) => { P.waehleSorte(+i); zeigPflanze(); }, neu: (i) => { P.neuerSamen(+i); schliesse(); } });
}

/* ---------- Himmel nach der Uhrzeit ---------- */
const HIMMEL = [[0, '#0a1430', '#23355c', '#16241c'], [5, '#16264e', '#6b6a8e', '#22362a'], [6.5, '#5f86b8', '#f3b98c', '#5b7447'], [9, '#4d92cf', '#cfe6ee', '#7c9a58'], [16, '#4a8dcb', '#d8e8e4', '#7f9c56'], [18.5, '#4f6fa8', '#f5b173', '#66763f'], [20.5, '#1b2c5c', '#94688a', '#2a3a2c'], [22, '#0b1634', '#2a3b66', '#182820'], [24, '#0a1430', '#23355c', '#16241c']];
function himmel(r, laufend) {
  const u = { t: { value: 0 }, o: { value: new THREE.Color() }, h: { value: new THREE.Color() }, w: { value: new THREE.Color() }, n: { value: 0 } }, c = new THREE.Color();
  const m = r.haenge(new THREE.Mesh(new THREE.SphereGeometry(320, 40, 28), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform float t,n;uniform vec3 o,h,w;
    float z(vec3 a){a=fract(a*.3183+.1);a*=17.;return fract(a.x*a.y*a.z*(a.x+a.y+a.z));}
    void main(){float a=atan(p.x,-p.z),y=p.y;vec3 c=mix(h,o,smoothstep(0.,.62,y));vec2 q=p.xz/(y+.22);float k=sin(q.x*2.1+t*.012+sin(q.y*1.7))*.5+sin(q.y*3.3-q.x*1.3+t*.017)*.3+sin(q.x*6.7+q.y*5.1)*.14+sin(q.x*13.-q.y*11.)*.06;c=mix(c,mix(vec3(1.),h,.35),smoothstep(.12,.75,k)*smoothstep(.03,.25,y)*(.62-.55*n));
    vec3 g=floor(p*70.);float s=z(g);c+=vec3(.9,.95,1.)*step(.985,s)*smoothstep(.34,.0,length(fract(p*70.)-.5))*n*smoothstep(.04,.2,y);
    float b1=.055+.030*sin(a*3.)+.014*sin(a*7.+1.),b2=.012+.022*sin(a*4.+2.)+.008*sin(a*13.),b3=-.045+.018*sin(a*5.+4.);c=mix(c,mix(w,h,.42),smoothstep(b1+.003,b1-.003,y));c=mix(c,mix(w,h,.16),smoothstep(b2+.003,b2-.003,y));c=mix(c,w*(.82+.1*sin(a*60.)*sin(y*300.)),smoothstep(b3+.004,b3-.004,y));gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` })), 0, 1.6, 0); m.frustumCulled = false; m.renderOrder = -5;
  const stelle = (h) => { let i = 0; while (i < HIMMEL.length - 2 && h >= HIMMEL[i + 1][0]) i++; const a = HIMMEL[i], b = HIMMEL[i + 1], k = (h - a[0]) / (b[0] - a[0]); [u.o, u.h, u.w].forEach((x, j) => x.value.set(a[j + 1]).lerp(c.set(b[j + 1]), k)); u.n.value = h < 5 || h > 21.5 ? 1 : h < 6.5 ? (6.5 - h) / 1.5 : h > 19.5 ? (h - 19.5) / 2 : 0; };
  const jetzt = () => { const d = new Date(); stelle(d.getHours() + d.getMinutes() / 60); }; jetzt(); laufend((t) => { if (!ruhig) u.t.value = t; }); return { jetzt, stelle };
}

/* ---------- Der Raum ---------- */
export function gewaechshaus(b, r, ort) {
  const RI = 'holz:#838961', HO = 'holz:#a37e58', z = -1.3, auf = zeigPflanze, laufend = (f) => b.laufend.push((t, dt, kam) => { if (nah(kam, r)) f(t, dt, kam); }), luft = himmel(r, laufend);
  // Glasdach: Rippen, Querstreben und Scheiben
  kuppel(r, RI, 8.4); const rippe = (a, v) => { const dx = Math.sin(a), dz = Math.cos(a); let k = 0; while (Math.abs(dz * k) < 6.35 && Math.abs(dx * k) < W.hb(dz * k) - .15) k += .05; const p = [[k, W.H], [k * .86, W.H + 1.7], [k * .55, 7.7], [1.7, 8.4]], i = Math.min(2, Math.floor(v * 3)), q = v * 3 - i, m = p[i][0] + (p[i + 1][0] - p[i][0]) * q; return [dx * m, p[i][1] + (p[i + 1][1] - p[i][1]) * q, dz * m]; };
  for (const v of [.33, .68]) for (let i = 0; i < 12; i++) { const a = Math.PI / 12 + i * Math.PI / 6; r.rohr(RI, [rippe(a, v), rippe(a + Math.PI / 6, v)], .035, 2, 5); } r.feld('glas', (u, v) => rippe(u * Math.PI * 2, v), 48, 6, [0, 0, 0]);
  // Weg aus Steinplatten, Podest und Topf
  for (let i = 0; i < 7; i++) r.form('stein:#d3c3a4', new THREE.CylinderGeometry(.42, .44, .03, 22).scale(1.15, 1, .8), Math.sin(i * 1.9) * .22, .012, 5.2 - i * .72, 0, i * .7); r.scheibe('stein:#cdbd9d', 2.35, .014, 0, 0, z);
  W.sockel(r, 0, z, r.farbe); const topf = [[0, 0], [.46, 0], [.5, .04], [.63, .5], [.7, .52], [.71, .64], [.62, .64], [.59, .54], [0, .54]]; r.form('putz:#c4754c', new THREE.LatheGeometry(topf.map((p) => new THREE.Vector2(...p)), 56), 0, .25, z); r.reif('gold', .665, .012, 0, .74, z);
  r.scheibe('#4b3425', .6, .815, 0, 0, z); for (let i = 0; i < 60; i++) { const a = i * 2.4, R = .56 * Math.sqrt((i + .5) / 60); r.form(['#5b4130', '#3f2b1e', '#6b4f3a'][i % 3], new THREE.SphereGeometry(.03 + (i % 4) * .009, 7, 5).scale(1, .55, 1), Math.sin(a) * R, .82, z + Math.cos(a) * R); }
  const pfl = b.pflanze = new P.Pflanze(P.stand.sorte); r.haenge(pfl.gruppe, 0, .815, z, .35);
  // Samen und Schildchen
  const samen = r.haenge(new THREE.Mesh(new THREE.SphereGeometry(.045, 16, 12).scale(.75, .55, 1), new THREE.MeshStandardMaterial({ color: '#a9713c', roughness: .4 })), .03, .85, z + .06, .6), sc = document.createElement('canvas'); sc.width = 420; sc.height = 150; const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; W.bild(r, st, .56, .2, 0, .56, z + .7, 0);
  const schildchen = () => { const q = sc.getContext('2d'); q.fillStyle = '#f7ecd6'; q.fillRect(0, 0, 420, 150); q.fillStyle = '#3a4a26'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `600 60px ${SERIF}`; q.fillText(P.SORTEN[P.stand.sorte].name, 210, 78, 396); st.needsUpdate = true; };
  r.ding(0, 1.5, z, 'Deine Pflanze ansehen', auf, 2.7);

  // Tafel: Stand der Pflanze und Aufgabe von heute
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 800; const q = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mal = () => {
    const s = P.stand, a = J.heute(), da = J.erledigt(), um = (t, y, gr, max) => { q.font = `${gr}px ${SANS}`; let zl = ''; for (const w of t.split(' ')) { if (zl && q.measureText(`${zl} ${w}`).width > 1080) { if (!--max) { q.fillText(`${zl} …`, 60, y, 1080); return; } q.fillText(zl, 60, y); y += gr * 1.25; zl = w; } else zl = zl ? `${zl} ${w}` : w; } q.fillText(zl, 60, y); };
    q.textAlign = 'left'; q.textBaseline = 'alphabetic'; q.fillStyle = '#3a4029'; q.fillRect(0, 0, 1200, 800); q.fillStyle = '#ffe9c0'; q.font = `78px ${SERIF}`; q.fillText(P.stufe(s.n), 60, 118, 1080); q.fillStyle = '#fbf4e4'; q.font = `38px ${SANS}`; q.fillText(weg(), 60, 184, 1080);
    const B = 1080 / P.REIF; for (let i = 0; i < P.REIF; i++) { q.fillStyle = i < s.n ? '#8fd9ae' : '#59603f'; q.beginPath(); q.roundRect(60 + i * B, 226, B - 8, 34, 8); q.fill(); }
    q.strokeStyle = '#6d7550'; q.lineWidth = 3; q.beginPath(); q.moveTo(60, 326); q.lineTo(1140, 326); q.stroke(); q.fillStyle = '#d6dfcf'; q.font = `34px ${SANS}`; q.fillText(`Aufgabe für heute · ${a.minutes} Min.`, 60, 396); q.fillStyle = '#ffe9c0'; q.font = `60px ${SERIF}`; q.fillText(a.title, 60, 474, 1080); q.fillStyle = '#fbf4e4'; um(a.action, 540, 38, 3);
    q.fillStyle = da ? '#8fd9ae' : '#ffcf86'; q.font = `600 40px ${SANS}`; q.fillText(da ? '✓ Erledigt, deine Pflanze ist gegossen' : 'Tippe hier und leg los', 60, 742); tex.needsUpdate = true;
  };
  { const [x, y, a] = W.seite(-1, .46, .12), [u, v] = W.eck(r, x, y, a)(0, 1); W.bild(r, tex, 3.6, 2.4, x, 2.3, y, a); r.ding(u, 1.4, v, 'Aufgabe für heute', () => J.zeigImpuls(J.heute()), 1.8); r.lampe(u, 3, v, 1.1, '#ffe2b4', 0); }
  W.pult(r, 2.5, 1.3, -.55, 'Aufgabe für heute', () => J.zeigImpuls(J.heute()), F.gold);

  // Sammlung: fertige Bäumchen auf der Bank rechts
  const [bx, bz, ba] = W.seite(1, .47, .62), an = W.eck(r, bx, bz, ba), plaetze = []; r.kiste('holz:#97704f', 4.9, .07, .62, bx, .5, bz, { ry: ba }); for (const s of [-2.1, 0, 2.1]) { const [u, v] = an(s, 0); r.kiste(RI, .1, .5, .5, u, 0, v, { ry: ba }); } r.sperre(4.9, .6, .7, bx, 0, bz, { ry: ba }); r.fleck(bx, bz, 2.7, .55, ba);
  for (let i = 0; i < 6; i++) { const [u, v] = an(-2 + i * .8, 0); r.form(['putz:#c4754c', 'putz:#d9cbb0', 'putz:#8f9a6a'][i % 3], new THREE.LatheGeometry(topf.map((p) => new THREE.Vector2(p[0] * .34, p[1] * .42)), 28), u, .57, v); r.scheibe('#4b3425', .2, .805, 0, u, v); plaetze.push([u, v]); }
  { const [u, v] = an(0, -.42); r.schrift('Deine Sammlung', 2.3, .38, u, 2.45, v, { ry: ba, fg: '#4a5526', schein: 'rgba(255,250,230,.9)' }); const [k, l] = an(0, .9); r.ding(k, 1.1, l, 'Deine Sammlung', auf, 1.6); r.lampe(k, 2.8, l, 1.2, '#ffe2b4', 0); }
  const reihe = []; const sammle = () => { const f = P.stand.fertig.slice(-6); f.forEach((s, i) => { let p = reihe[i]; if (!p) { p = reihe[i] = new P.Pflanze(s, false); p.gruppe.scale.setScalar(.43); r.haenge(p.gruppe, plaetze[i][0], .81, plaetze[i][1], i * 1.3); p.setz(P.REIF); b.neuOrdnen?.(); } else if (p.nr !== s) p.setzSorte(s); }); };

  // Pflanztische an der Fensterseite: Kräuter, Tomaten, Setzlinge, Gießkannen
  const tisch = (x, y, a, B) => { const t = W.eck(r, x, y, a); r.kiste(HO, B, .06, .74, x, .84, y, { ry: a }); r.kiste(HO, B - .1, .04, .6, x, .28, y, { ry: a }); for (const s of [-1, 1]) for (const k of [-1, 1]) { const [u, v] = t(s * (B / 2 - .1), k * .28); r.kiste(RI, .08, .84, .08, u, 0, v, { ry: a }); } r.sperre(B, .9, .76, x, 0, y, { ry: a }); r.fleck(x, y, B * .58, .6, a); return t; };
  const laub = (x, y, zz, h, n, f, br = .3) => { for (let i = 0; i < n; i++) { const a = i * 2.4, k = (i + 1) / n; r.form('blatt:' + f[i % f.length], new THREE.SphereGeometry(.11, 7, 5).scale(.42, .1, 1).translate(0, 0, .1), x + Math.sin(a) * br * .12, y + h * k, zz + Math.cos(a) * br * .12, -.55 + k * .25, a); } }, blumentopf = (x, y, zz, g = 1, f = 'putz:#c4754c') => { r.form(f, new THREE.LatheGeometry(topf.map((p) => new THREE.Vector2(p[0] * .22 * g, p[1] * .26 * g)), 22), x, y, zz); r.scheibe('#4b3425', .13 * g, y + .143 * g, 0, x, zz); };
  const tomate = (x, y, zz, h) => { blumentopf(x, y, zz, 1.5); r.zylinder(HO, .012, .012, h + .15, x, y + .15, zz, 6); laub(x, y + .2, zz, h, 26, ['#5f8f45', '#7fae58', '#4d7a3a']); for (let i = 0; i < 9; i++) { const a = i * 2.1; r.form(['#cf3f2b', '#e0632f', '#cf3f2b', '#8fb04c'][i % 4], new THREE.SphereGeometry(.045, 12, 9).scale(1, .9, 1), x + Math.sin(a) * .13, y + .35 + (i / 9) * (h - .25), zz + Math.cos(a) * .13); } };
  for (const s of [-1, 1]) {
    const t = tisch(s * 3.6, -5.75, 0, 4.4); for (let i = 0; i < 4; i++) { const [u, v] = t(-1.75 + i * .5, -.1 + (i % 2) * .16); blumentopf(u, .9, v, 1.05, ['putz:#c4754c', 'putz:#e9dcc0', 'putz:#8f9a6a'][i % 3]); laub(u, 1.02, v, .3, 14, [['#6fa04c', '#8fbb62'], ['#86a59a', '#a8c0ac'], ['#4d7a3a', '#6b9a52']][i % 3], .5); if (i % 2) for (let j = 0; j < 5; j++) r.form(['#c9a6e0', '#f2c14e'][s > 0 ? 0 : 1], new THREE.SphereGeometry(.026, 7, 5), u + Math.sin(j * 2.4) * .08, 1.36 + (j % 3) * .04, v + Math.cos(j * 2.4) * .08); }
    { const [u, v] = t(.55, 0); r.kiste('holz:#8c6848', .74, .12, .5, u, .9, v); r.kiste('#4b3425', .68, .02, .44, u, 1.005, v); for (let i = 0; i < 15; i++) { const X = u - .27 + (i % 5) * .135, Z = v - .15 + Math.floor(i / 5) * .15; r.zylinder('#86a852', .005, .005, .07, X, 1.02, Z, 4); for (const k of [-1, 1]) r.form('blatt:#93c25f', new THREE.SphereGeometry(.03, 7, 5).scale(.55, .15, 1).translate(0, 0, .026), X, 1.09, Z, -.35, k * 1.57 + i); } } tomate(...((p) => [p[0], .9, p[1]])(t(1.35, -.05)), .85); tomate(...((p) => [p[0], .9, p[1]])(t(1.88, .05)), .68);
    for (let i = 0; i < 4; i++) { const [u, v] = t(-1.6 + i * .95, 0); i % 2 ? W.stapel(r, u, .32, v, 2, i) : blumentopf(u, .32, v, 1.3 + i * .1, 'putz:#b5673f'); }
  }
  // Große Kübel, Ampeln am Balken, Sitzplätze
  for (const [x, y, g, a] of [[-4.5, 4.3, 1.5, 1], [-7.6, -3.1, 1.7, 0], [7.7, -3.3, 1.7, 2], [-5.2, 3.1, 1.1, 2]]) W.pflanze(r, x, y, g, a);
  for (const y of [2.6, -4]) { r.kiste(RI, W.hb(y) * 2 - .1, .16, .14, 0, 4.3, y); for (const k of y > 0 ? [-.34, .34] : [-.62, -.3, .3, .62]) { const x = k * W.hb(y), l = 1.05 + Math.abs(k) * .5; for (const s of [0, 2.1, 4.2]) r.rohr('#7a5a3c', [[x, 4.3, y], [x + Math.sin(s) * .17, 4.3 - l, y + Math.cos(s) * .17]], .006, 2, 3); r.form('putz:#d9b98c', new THREE.SphereGeometry(.2, 20, 10, 0, 6.2832, Math.PI / 2, Math.PI / 2), x, 4.3 - l, y); for (let i = 0; i < 8; i++) { const a = i * .785, R = (f) => .12 + f * .22; r.rohr('#5d8a4c', [0, .2, .4, .56].map((f) => [x + Math.sin(a) * R(f), 4.33 - l - f, y + Math.cos(a) * R(f)]), .006, 6, 4); } for (let i = 0; i < 48; i++) { const a = i * .785 + (i % 2 - .5) * .2, fall = Math.floor(i / 8) * .1 + (i % 3) * .03; r.form('blatt:' + ['#6fa04c', '#8fbb62', '#4d7a3a'][i % 3], new THREE.SphereGeometry(.1, 7, 5).scale(.45, .12, 1).translate(0, 0, .09), x + Math.sin(a) * (.12 + fall * .22), 4.32 - l - fall, y + Math.cos(a) * (.12 + fall * .22), -.5 + fall * 2.2, a); } for (let i = 0; i < 6; i++) { const a = i * 1.05; r.form(['#f6b6c4', '#fff0d0', '#e8866a', '#c9a6e0'][Math.round(k * 10 + 8) % 4], new THREE.SphereGeometry(.04, 8, 6), x + Math.sin(a) * .19, 4.38 - l + (i % 2) * .05, y + Math.cos(a) * .19); } } }
  W.sofa(b, r, -4.3, .5, Math.PI / 2 - .15, '#d9d6b4', 1.9, '#b5673f'); W.tisch(r, -4.4, -1.35, .36); W.tasse(r, -4.45, .51, -1.3, '#e9dcc0'); W.stapel(r, -4.3, .51, -1.5, 2, .5); W.lichterkette(r, [[-W.hb(5.4) + .3, 4.5, 5.4], [-W.hb(-1), 4.7, -1], [-W.hb(-6) + .4, 4.5, -6]], 26, .3); W.lichterkette(r, [[W.hb(5.4) - .3, 4.5, 5.4], [W.hb(-1), 4.7, -1], [W.hb(-6) - .4, 4.5, -6]], 26, .3);
  r.lampe(0, 3.3, .6, 1.5, '#ffe6bc', 0); r.lampe(0, 3.6, 4.2, 1.2, '#ffe2b4', 0); r.lampe(0, 3, -4.4, 1.3, '#ffe9c8', 0); for (const s of [-1, 1]) { r.lampe(s * 5, 3, -4.2, 1.3, '#ffe9c8', 0); r.lampe(s * 4.4, 3, 1.6, 1.1, '#ffe2b4', 0); }

  // Gießkanne: steht am Podest und kommt zum Gießen herüber
  const kanne = new THREE.Group(), blech = new THREE.MeshStandardMaterial({ color: '#7f9a86', roughness: .42, metalness: .35, envMapIntensity: 1 }), teil = (g, m = blech) => kanne.add(new THREE.Mesh(g, m)), bogen = (p, d) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(...v))), 20, d, 8);
  teil(new THREE.LatheGeometry([[0, 0], [.15, 0], [.16, .02], [.135, .26], [.12, .27], [.11, .25], [.13, .03]].map((p) => new THREE.Vector2(...p)), 32)); teil(bogen([[.13, .06, 0], [.27, .14, 0], [.37, .32, 0]], .02)); teil(new THREE.CylinderGeometry(.062, .026, .07, 20).rotateZ(-.75).translate(.395, .345, 0)); teil(bogen([[-.12, .24, 0], [-.24, .24, 0], [-.23, .09, 0], [-.14, .05, 0]], .013)); teil(bogen([[-.1, .26, 0], [0, .37, 0], [.1, .26, 0]], .012));
  const ruhe = r.welt(-1.45, .02, z + 1.05), ueber = r.welt(-.62, 2, z + .1); r.haenge(kanne, -1.45, .02, z + 1.05); r.rund(.18, .4, -1.45, 0, z + 1.05);
  const T = 46, tg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(T * 3), 3)), tropfen = r.haenge(new THREE.Points(tg, new THREE.PointsMaterial({ map: glanz(), size: .07, color: '#bfe6ff', transparent: true, opacity: .95, depthWrite: false })), 0, 0, z), fg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(T * 3), 3)), funken = r.haenge(new THREE.Points(fg, new THREE.PointsMaterial({ map: glanz(), size: .13, color: '#ffe39a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })), 0, .8, z); tropfen.visible = funken.visible = false; tropfen.frustumCulled = funken.frustumCulled = false;
  // Schmetterlinge, ab der Blüte mehr
  const fl = new THREE.Shape(); fl.moveTo(0, -.02); fl.bezierCurveTo(.05, .1, .16, .11, .13, .02); fl.bezierCurveTo(.13, -.03, .1, -.1, .03, -.07); const fge = new THREE.ShapeGeometry(fl, 8).rotateX(-Math.PI / 2), falter = ['#f0a63c', '#8fb4e8', '#f6e7a0', '#e88fa6'].map((f, i) => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: f, side: THREE.DoubleSide, roughness: .7, emissive: f, emissiveIntensity: .25 }), a = new THREE.Mesh(fge, m), c = new THREE.Mesh(fge, m); c.scale.x = -1; g.add(a, c); r.haenge(g, 0, 1.6, z); return { g, a, c, i }; });

  /* ---------- Gießen und Wachsen ---------- */
  let uhr = -1, von = 0, nach = 0, gewartet = false; const mische = (a, c, k) => a + (c - a) * k, weich = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const zeichne = (g) => { pfl.setz(g); samen.visible = g < .35; }, fertig = () => { uhr = -1; kanne.position.copy(ruhe); kanne.rotation.set(0, .5, 0); tropfen.visible = funken.visible = false; zeichne(P.stand.n); };
  const los = () => { if (uhr >= 0) return; von = P.stand.gesehen; nach = P.stand.n; if (nach <= von) return; P.gesehen(); b.sag?.(P.stufe(nach) === P.stufe(von) ? 'Deine Pflanze wächst' : `Neu: ${P.stufe(nach)}`); if (ruhig) { zeichne(nach); return; } uhr = 0; const h = P.hoehe(nach); b.schaue?.(r.welt(.9 + h * .25, 1.65 + h * .35, z + 2.3 + h * .95), r.welt(0, .95 + h * .5, z), 7); };
  const neu = () => { if (pfl.nr !== P.stand.sorte) pfl.setzSorte(P.stand.sorte); schildchen(); mal(); sammle(); if (uhr < 0 && P.stand.gesehen === P.stand.n) zeichne(P.stand.n); if (b.wo(...b.steht()) === b.orte.indexOf(ort)) gewartet = true; };
  if (J.erledigt()) P.wachse(J.heuteKey()); // heute schon erledigt, bevor es das Gewächshaus gab
  zeichne(P.stand.gesehen); schildchen(); mal(); sammle(); kanne.rotation.y = .5; P.hoerer.add(neu); J.beiErledigt.add(mal); ort.beim = () => { luft.jetzt(); mal(); gewartet = true; };
  let takt = 0, tag = J.heuteKey();
  laufend((t, dt) => {
    if ((takt += dt) > 20) { takt = 0; luft.jetzt(); if (tag !== J.heuteKey()) { tag = J.heuteKey(); mal(); } }
    if (gewartet && !tafelOffen()) { gewartet = false; los(); }
    if (!ruhig) { pfl.gruppe.rotation.z = Math.sin(t * .8) * .008; pfl.gruppe.rotation.x = Math.sin(t * .63 + 1) * .007; }
    for (const { g, a, c, i } of falter) { g.visible = !ruhig && (i < 2 || P.stand.gesehen >= 16); if (!g.visible) continue; const q = t * (.32 + i * .05) + i * 1.7, R = 1.5 + .7 * Math.sin(q * 1.3 + i), s = [Math.sin(q) * R, 1.75 + Math.sin(q * 2.3 + i) * .55 + i * .12, z + Math.cos(q) * R], k = Math.sin(t * 15 + i) * .85 + .35; g.position.copy(r.welt(...s)); g.rotation.y = r.th + q + Math.PI / 2; a.rotation.z = k; c.rotation.z = -k; }
    if (uhr < 0) return; uhr += dt; if (uhr > 7.2) { fertig(); return; }
    const hin = weich(uhr / .9) * (1 - weich((uhr - 3.1) / .9)), kipp = weich((uhr - .8) / .4) * (1 - weich((uhr - 2.8) / .4)); kanne.position.lerpVectors(ruhe, ueber, hin); kanne.position.y += Math.sin(hin * Math.PI) * .5; kanne.rotation.set(0, .5 * (1 - hin), -.85 * kipp);
    tropfen.visible = uhr > 1 && uhr < 3.5; if (tropfen.visible) { const p = tg.attributes.position; for (let i = 0; i < T; i++) { const f = ((uhr * 1.7 + i * .618) % 1), da = uhr - f / 1.7; p.setXYZ(i, da > 1.05 && da < 2.95 ? -.18 + f * .2 + Math.sin(i * 7) * .07 : 0, da > 1.05 && da < 2.95 ? 1.9 - f * f * 1.06 : -9, .1 + Math.cos(i * 5) * .07); } p.needsUpdate = true; }
    const w = weich((uhr - 2.4) / 3.6); zeichne(mische(von, nach, w)); funken.visible = uhr > 2.3; if (funken.visible) { const p = fg.attributes.position, h = P.hoehe(nach) + .25; for (let i = 0; i < T; i++) { const f = (uhr * .33 + i * .7549) % 1, a = i * 2.4 + f * 2.5, R = .12 + (.16 + h * .3) * Math.sin(f * 2.6); p.setXYZ(i, Math.sin(a) * R, f * h * 1.15, Math.cos(a) * R); } p.needsUpdate = true; funken.material.opacity = .85 * weich((uhr - 2.3) / .8) * (1 - weich((uhr - 5.8) / 1.3)); }
  });
}

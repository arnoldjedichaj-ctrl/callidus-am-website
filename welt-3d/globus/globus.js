// Weltkugel in der Online-Fassung: ohne eigenen Server, ohne Kameras und Flugzeuge. Die Messwerte kommen als Abzug aus scripts/welt-daten.mjs.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const KARTEN = '/assets/welt/globus/', DATEN = `${import.meta.env.BASE_URL}daten/`;
// Drehwinkel der Erde (Greenwich-Sternzeit) im Bogenmaß
const gstime = d => ((280.46061837 + 360.98564736629 * (d / 864e5 - 10957.5)) % 360) * Math.PI / 180;

THREE.ColorManagement.enabled = false; // Farben wie im CSS
const $ = s => document.querySelector(s), RAD = Math.PI / 180, ERDE = 6371;
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const zahl = (n, s = 0) => n.toLocaleString('de-DE', { maximumFractionDigits: s });
const el = (tag, attr = {}, ...kinder) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attr)) k in e ? e[k] = v : e.setAttribute(k, v); e.append(...kinder.filter(k => k != null)); return e; };
const ort = (lat, lon, r = 1) => new THREE.Vector3(Math.cos(lat * RAD) * Math.cos(lon * RAD) * r, Math.sin(lat * RAD) * r, -Math.cos(lat * RAD) * Math.sin(lon * RAD) * r);
const richtung = (lat, lon, kurs) => { // Fahrtrichtung als Tangente an die Kugel
  const a = lat * RAD, o = lon * RAD, k = kurs * RAD;
  return new THREE.Vector3(-Math.sin(a) * Math.cos(o), Math.cos(a), Math.sin(a) * Math.sin(o)).multiplyScalar(Math.cos(k)).add(new THREE.Vector3(-Math.sin(o), 0, -Math.cos(o)).multiplyScalar(Math.sin(k)));
};

/* ---------- Bühne ---------- */
const flaeche = $('#kugel'), schrift = $('#namen'), stift = schrift.getContext('2d');
const maler = new THREE.WebGLRenderer({ canvas: flaeche, antialias: true });
maler.outputColorSpace = THREE.LinearSRGBColorSpace; // Farben kommen unverändert aus den eigenen Shadern
const szene = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(40, 1, 0.01, 60);
szene.background = new THREE.Color(0x04070f);
kamera.position.copy(ort(35, 12, 3.6));
const griff = new OrbitControls(kamera, flaeche);
Object.assign(griff, { enablePan: false, enableDamping: true, minDistance: 1.12, maxDistance: 7, autoRotate: !ruhig, autoRotateSpeed: 0.25 });

const sonne = { value: new THREE.Vector3(1, 0, 0) }, uhr = { value: 0 }, bildhoehe = { value: 800 };
const bild = new THREE.TextureLoader(), lade = n => { const t = bild.load('/assets/welt/' + n); t.anisotropy = 4; return t; };
szene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({
  uniforms: { tag: { value: lade('tag.jpg') }, nacht: { value: lade('nacht.jpg') }, sonne },
  vertexShader: `varying vec2 u;varying vec3 n;void main(){u=uv;n=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D tag,nacht;uniform vec3 sonne;varying vec2 u;varying vec3 n;
    void main(){vec3 k=normalize(n);float h=dot(k,sonne),t=smoothstep(-.12,.1,h);
    vec3 a=texture2D(tag,u).rgb*(.72+.5*max(h,0.)),b=texture2D(nacht,u).rgb*1.35+texture2D(tag,u).rgb*vec3(.05,.07,.12);
    vec3 c=mix(b,a,t);float rand=pow(1.-max(dot(k,normalize(cameraPosition-n)),0.),3.);
    gl_FragColor=vec4(c+vec3(.18,.38,.75)*rand*(.25+.6*t),1.);}`,
})));
szene.add(new THREE.Mesh(new THREE.SphereGeometry(1.07, 64, 48), new THREE.ShaderMaterial({
  uniforms: { sonne }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `varying vec3 n;void main(){n=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform vec3 sonne;varying vec3 n;void main(){vec3 k=normalize(n);float r=max(-dot(k,normalize(cameraPosition-n)),0.);
    gl_FragColor=vec4(vec3(.25,.5,1.)*pow(r*2.4,2.)*.5*(.25+.75*smoothstep(-.3,.3,dot(k,sonne))),1.);}`,
})));
{ // Sterne
  const p = []; for (let i = 0; i < 1500; i++) p.push(...new THREE.Vector3().randomDirection().multiplyScalar(30));
  szene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), new THREE.PointsMaterial({ color: 0x8fa3c4, size: 1.4, sizeAttenuation: false })));
}
const linie = (punkte, farbe, deckung) => new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(punkte, 3)), new THREE.LineBasicMaterial({ color: farbe, transparent: true, opacity: deckung }));

function stelleSonne() {
  const d = new Date(), tage = d / 864e5 - 10957.5, g = (357.529 + 0.98560028 * tage) * RAD;
  const l = (280.459 + 0.98564736 * tage + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = 23.439 * RAD;
  const dekl = Math.asin(Math.sin(e) * Math.sin(l)), rekt = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
  sonne.value.copy(ort(dekl / RAD, (rekt - gstime(d)) / RAD));
}
stelleSonne(); setInterval(stelleSonne, 20_000);

/* ---------- Ebenen: Zeichen, die in fester Bildgröße auf der Kugel liegen ---------- */
function zeichen(malen) {
  const c = el('canvas', { width: 64, height: 64 }), s = c.getContext('2d'); s.translate(32, 32); s.fillStyle = s.strokeStyle = '#fff'; s.lineJoin = 'round'; malen(s);
  return new THREE.CanvasTexture(c);
}
class Ebene {
  constructor(malen, farbe, { flach = false, puls = false, rang = 1 } = {}) {
    this.daten = []; this.farbe = new THREE.Color(farbe);
    this.stoff = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { bild: { value: zeichen(malen) }, mass: { value: 1 }, uhr, bildhoehe, farbe: { value: this.farbe } },
      vertexShader: `attribute vec3 wo,hin;attribute vec4 wert;uniform float uhr,bildhoehe,mass;varying vec2 u;varying float a;
        void main(){float w=wert.z*clamp(uhr-wert.w,0.,900.);vec3 n=normalize(wo),p=(n*cos(w)+hin*sin(w))*length(wo),v=normalize(hin*cos(w)-n*sin(w));
        vec4 m=viewMatrix*vec4(p,1.);float g=mass*wert.x*2.*-m.z/(projectionMatrix[1][1]*bildhoehe);
        ${puls ? 'float f=fract(uhr*.45+wert.y);a=1.-f;g*=.35+f;' : 'a=1.;'}
        ${flach ? 'm=viewMatrix*vec4(p+(v*position.y+cross(v,normalize(p))*position.x)*g,1.);' : 'm.xy+=position.xy*g;'}
        if(dot(normalize(p),normalize(cameraPosition-p))<0.&&length(p)<1.03)a=0.;
        u=uv;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform sampler2D bild;uniform vec3 farbe;varying vec2 u;varying float a;void main(){vec4 t=texture2D(bild,u);if(t.a*a<.04)discard;gl_FragColor=vec4(t.rgb*farbe,t.a*a);}`,
    });
    this.netz = new THREE.Mesh(new THREE.InstancedBufferGeometry(), this.stoff);
    this.netz.frustumCulled = false; this.netz.renderOrder = rang; szene.add(this.netz);
  }
  // Einträge: {lat, lon, r, px, kurs, tempo (m/s), zeit}
  setze(daten) {
    this.daten = daten; const n = daten.length, wo = new Float32Array(n * 3), hin = new Float32Array(n * 3), wert = new Float32Array(n * 4);
    daten.forEach((d, i) => this.fuelle(d, i, wo, hin, wert));
    const e = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = e.index; g.attributes = { ...e.attributes };
    g.setAttribute('wo', new THREE.InstancedBufferAttribute(wo, 3)); g.setAttribute('hin', new THREE.InstancedBufferAttribute(hin, 3)); g.setAttribute('wert', new THREE.InstancedBufferAttribute(wert, 4));
    g.instanceCount = n; this.netz.geometry.dispose(); this.netz.geometry = g;
  }
  fuelle(d, i, wo, hin, wert) {
    ort(d.lat, d.lon, d.r).toArray(wo, i * 3); richtung(d.lat, d.lon, d.kurs || 0).toArray(hin, i * 3);
    wert.set([d.px, (i * .37) % 1, (d.tempo || 0) / (ERDE * 1000 * d.r), d.zeit ? d.zeit - START : 0], i * 4);
  }
  aendere(d) {
    const i = this.daten.indexOf(d), a = this.netz.geometry.attributes; if (i < 0) return;
    this.fuelle(d, i, a.wo.array, a.hin.array, a.wert.array); a.wo.needsUpdate = a.hin.needsUpdate = a.wert.needsUpdate = true;
  }
}
const START = Date.now() / 1000, jetzt = () => Date.now() / 1000;
function stelle(d) { // gleiche Rechnung wie im Shader
  const p = ort(d.lat, d.lon, d.r); if (!d.tempo) return p;
  const w = d.tempo / (ERDE * 1000 * d.r) * Math.min(Math.max(jetzt() - d.zeit, 0), 900);
  return p.normalize().multiplyScalar(Math.cos(w)).addScaledVector(richtung(d.lat, d.lon, d.kurs), Math.sin(w)).multiplyScalar(d.r);
}
const ebenen = {
  beben: new Ebene(s => { s.lineWidth = 6; s.beginPath(); s.arc(0, 0, 27, 0, 7); s.stroke(); s.globalAlpha = .35; s.fill(); }, '#ff6b4a', { flach: true, puls: true, rang: 1 }),
  wetter: { netz: { visible: true }, daten: [] }, // wird als Text auf die Namensebene gemalt
  vulkan: new Ebene(s => { s.beginPath(); s.moveTo(-28, 24); s.lineTo(-8, -14); s.lineTo(8, -14); s.lineTo(28, 24); s.closePath(); s.fill(); s.globalAlpha = .75; s.beginPath(); s.arc(-3, -22, 6, 0, 7); s.arc(7, -25, 5, 0, 7); s.fill(); }, '#ff9d3c', { rang: 2 }),
  sturm: new Ebene(s => { s.lineWidth = 8; s.beginPath(); s.arc(0, 0, 11, 0, 7); s.stroke(); for (const v of [1, -1]) { s.beginPath(); s.moveTo(14 * v, 0); s.quadraticCurveTo(16 * v, -20 * v, -8 * v, -28 * v); s.stroke(); } }, '#ffffff', { rang: 3 }),
  polar: { netz: null, daten: [] },
  iss: new Ebene(s => { s.fillRect(-7, -9, 14, 18); s.fillRect(-14, -2, 28, 4); for (const x of [-29, 15]) s.fillRect(x, -17, 14, 34); }, '#c9a6ff', { rang: 4 }),
};

/* ---------- Polarlicht: grüner Schleier über den Polen, Stärke = Wahrscheinlichkeit ---------- */
const polarBild = new THREE.DataTexture(new Uint8Array(360 * 181), 360, 181, THREE.RedFormat); Object.assign(polarBild, { wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1 });
ebenen.polar.netz = new THREE.Mesh(new THREE.SphereGeometry(1.012, 96, 64), new THREE.ShaderMaterial({ uniforms: { bild: { value: polarBild }, uhr }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 u;varying vec3 n;void main(){u=uv;n=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D bild;uniform float uhr;varying vec2 u;varying vec3 n;void main(){float w=texture2D(bild,u).r*2.55,s=smoothstep(.03,.6,w);if(s<.004)discard;
    float l=atan(n.z,n.x),b=.72+.28*sin(l*46.+sin(l*13.+uhr*.25)*2.+uhr*.5);gl_FragColor=vec4(mix(vec3(.15,1.,.5),vec3(1.,.35,.55),smoothstep(.45,.95,w))*s*b*1.1,1.);}` }));
ebenen.polar.netz.renderOrder = 1; szene.add(ebenen.polar.netz);

/* ---------- Schalter ---------- */
const NAMEN = { iss: 'Raumstation ISS', beben: 'Erdbeben, letzte 24 h', wetter: 'Wetter, gemessen', polar: 'Polarlicht', sturm: 'Wirbelstürme', vulkan: 'Vulkane' }, zaehler = {};
let issBahn = null;
for (const [k, n] of Object.entries(NAMEN)) {
  const s = zaehler[k] = el('span', {}, 'lädt …'), box = el('input', { type: 'checkbox', checked: true });
  box.onchange = () => { ebenen[k].netz.visible = box.checked; if (k === 'iss' && issBahn) issBahn.visible = box.checked; if (k === 'sturm' && sturmBahn) sturmBahn.visible = box.checked; if (gewaehlt?.art === k && !box.checked) schliesse(); };
  const l = el('label', { className: 'ebene' }, box, el('i'), el('b', {}, n), s); l.style.setProperty('--f', `var(--${k})`); $('#ebenen').append(l);
}

/* ---------- Daten ---------- */
const api = async n => { const r = await fetch(`${DATEN}${n}.json`); if (!r.ok) throw new Error('Daten fehlen'); const j = await r.json(); staende.push(j.zeit); $('#stand').textContent = `Messwerte vom ${new Date(Math.min(...staende)).toLocaleString('de-DE', { weekday: 'long', hour: '2-digit', minute: '2-digit' })} Uhr. Sie werden mehrmals am Tag erneuert.`; return j; }, staende = [];
async function einmal(name, k, fn) { try { fn(await api(name)); } catch (e) { console.warn(name, e); zaehler[k].textContent = 'nicht erreichbar'; } }
einmal('beben', 'beben', ({ daten: alle }) => { const daten = alle.filter(b => Date.now() - b.zeit < 864e5); zaehler.beben.textContent = daten.length; ebenen.beben.setze(daten.map(b => ({ ...b, zeitpunkt: b.zeit, zeit: 0, art: 'beben', r: 1.002, px: 10 + 2.2 ** b.mag * .9 }))); });
einmal('polarlicht', 'polar', ({ daten }) => { polarBild.image.data.set(daten.werte); polarBild.needsUpdate = true; ebenen.polar.daten = [1]; const m = Math.max(daten.nord, daten.sued); zaehler.polar.textContent = `bis ${m} %`; zaehler.polar.title = `Wahrscheinlichkeit im Norden bis ${daten.nord} %, im Süden bis ${daten.sued} %, Vorhersage für ${new Date(daten.fuer).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`; });
let sturmBahn = null;
einmal('stuerme', 'sturm', ({ daten }) => {
  ebenen.sturm.setze(daten.map(s => ({ ...s, stand: s.zeit, zeit: 0, art: 'sturm', r: 1.018, px: 34 }))); zaehler.sturm.textContent = daten.length ? daten.length : 'zurzeit keiner';
  if (sturmBahn) { szene.remove(sturmBahn); sturmBahn.geometry.dispose(); sturmBahn.material.dispose(); sturmBahn = null; }
  const p = []; for (const s of daten) for (let i = 1; i < s.punkte.length; i++) { const [a, b] = [s.punkte[i - 1], s.punkte[i]]; p.push(...ort(a[1], a[2], 1.005), ...ort(b[1], b[2], 1.005)); }
  for (const s of daten) if (s.plan?.length) { let a = ort(s.lat, s.lon, 1.006); for (const [, lat, lon] of s.plan) { const b = ort(lat, lon, 1.006); for (let i = 0; i < 8; i++) for (const q of [i / 8, (i + .5) / 8]) p.push(...a.clone().lerp(b, q).normalize().multiplyScalar(1.006)); a = b; } } // gestrichelt
  if (p.length) { sturmBahn = linie(p, 0xffffff, .7); sturmBahn.visible = ebenen.sturm.netz.visible; szene.add(sturmBahn); }
});
// Vulkane: von weitem nur die aktiven, aus der Nähe alle, die seit dem Jahr 1500 ausgebrochen sind
let vulkane = [], vulkanNah = null, vulkanAktiv = [];
const SEIT = [, 'nach 1964', 'zwischen 1900 und 1963', 'im 19. Jahrhundert', 'im 18. Jahrhundert', 'zwischen 1500 und 1699'];
function legeVulkane() {
  if (!vulkane.length) return; const glatt = s => s.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase().replace(/^volcan/, '');
  for (const v of vulkane) v.aktiv = null; const extra = [];
  for (const a of vulkanAktiv) { let v = vulkane.find(v => a.nr ? v.nr === a.nr : Math.hypot(v.lat - a.lat, (v.lon - a.lon) * Math.cos(v.lat * RAD)) < .6 && glatt(v.name).includes(glatt(a.name))); if (!v && a.lat != null) v = vulkane.filter(v => Math.hypot(v.lat - a.lat, v.lon - a.lon) < .2)[0]; if (!v && a.lat != null) extra.push(v = { name: a.name, land: null, lat: a.lat, lon: a.lon, art: 'vulkan', id: a.name }); if (v) v.aktiv = a; }
  for (const v of [...vulkane, ...extra]) Object.assign(v, { r: v.aktiv ? 1.016 : 1.006, px: v.aktiv ? 24 : 11 });
  const aktiv = [...vulkane, ...extra].filter(v => v.aktiv); vulkanNah = kamera.position.length() < 2.3; ebenen.vulkan.setze(vulkanNah ? [...vulkane.filter(v => !v.aktiv), ...aktiv] : aktiv); zaehler.vulkan.textContent = `${aktiv.length} aktiv`;
}
fetch(KARTEN + 'vulkane.json').then(r => r.json()).then(l => { vulkane = l.map(([name, land, lat, lon, hoehe, form, seit, nr]) => ({ art: 'vulkan', id: nr, name, land, lat, lon, hoehe, form, seit, nr })); legeVulkane(); });
einmal('vulkane', 'vulkan', ({ daten }) => { vulkanAktiv = daten.filter(v => !v.bis || v.bis > Date.now()); legeVulkane(); });
setInterval(() => { if (vulkanNah !== null && kamera.position.length() < 2.3 !== vulkanNah) legeVulkane(); }, 500);

let stationen = [];
einmal('wetter-welt', 'wetter', ({ daten }) => { stationen = daten.map(d => ({ ...d, art: 'wetter', r: 1.003, px: 34, p: ort(d.lat, d.lon, 1.003) })); ebenen.wetter.daten = stationen; wetterWahl = []; zaehler.wetter.textContent = zahl(stationen.length) + ' Orte'; });
const grad = t => zahl(Math.round(t) || 0) + ' °C';
const tempFarbe = t => t < -10 ? '#b9a5ff' : t < 0 ? '#8fc1ff' : t < 10 ? '#7fe3ef' : t < 20 ? '#93e6a0' : t < 28 ? '#ffe07a' : t < 35 ? '#ffad5c' : '#ff7b63';

let satz = null; const iss = { art: 'iss', id: 'iss', px: 38, lat: 0, lon: 0, r: 1.066 };
// Zwischen den 4-Minuten-Punkten der NASA wird mit Ort und Geschwindigkeit weich gerechnet (Hermite),
// danach von J2000 auf das heutige Äquinoktium gedreht (Präzession).
function issBei(d) {
  const t = +d, i = satz.findIndex(p => p[0] > t); if (i < 1) return null;
  const a = satz[i - 1], b = satz[i], h = (b[0] - a[0]) / 1000, u = (t - a[0]) / 1000 / h, u2 = u * u, u3 = u2 * u;
  const p = [1, 2, 3].map(k => (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * a[k + 3] + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * b[k + 3]);
  const v = [4, 5, 6].map(k => a[k] + (b[k] - a[k]) * u), J = (t / 864e5 - 10957.5) / 36525, S = RAD / 3600;
  const z1 = 2306.2181 * J * S, z2 = 2004.3109 * J * S, dreh = (x, y, w) => [x * Math.cos(w) - y * Math.sin(w), x * Math.sin(w) + y * Math.cos(w)];
  let [x, y] = dreh(p[0], p[1], z1), z = p[2]; [x, z] = [x * Math.cos(z2) - z * Math.sin(z2), x * Math.sin(z2) + z * Math.cos(z2)]; [x, y] = dreh(x, y, z1);
  const rho = Math.hypot(x, y), lon = Math.atan2(y, x) - gstime(d), e2 = .00669438; let lat = Math.atan2(z, rho), N = 6378.137;
  for (let n = 0; n < 4; n++) { N = 6378.137 / Math.sqrt(1 - e2 * Math.sin(lat) ** 2); lat = Math.atan2(z + e2 * N * Math.sin(lat), rho); }
  const km = Math.hypot(rho, z + e2 * N * Math.sin(lat)) - N;
  return { lat: lat / RAD, lon: ((lon / RAD + 540) % 360 + 360) % 360 - 180, km, r: 1 + km / ERDE, v: Math.hypot(...v) * 3600 };
}
function issBahnMalen() {
  const p = []; let vor = null;
  for (let m = -46; m <= 46; m++) { const s = issBei(new Date(Date.now() + m * 60000)); if (!s) return; const o = ort(s.lat, s.lon, s.r); if (vor) p.push(...vor, ...o); vor = o; }
  const an = ebenen.iss.netz.visible; if (issBahn) { szene.remove(issBahn); issBahn.geometry.dispose(); issBahn.material.dispose(); }
  issBahn = linie(p, 0xc9a6ff, .5); issBahn.visible = an; szene.add(issBahn);
}
function issTick() { if (!satz) return; const s = issBei(new Date()); if (!s) return; Object.assign(iss, s); ebenen.iss.daten.length ? ebenen.iss.aendere(iss) : ebenen.iss.setze([iss]); zaehler.iss.textContent = zahl(s.km) + ' km hoch'; }
einmal('iss', 'iss', ({ daten }) => { satz = daten; issTick(); issBahnMalen(); });
setInterval(issTick, 1000); setInterval(() => satz && issBahnMalen(), 120_000);

let laender = [];
fetch(KARTEN + 'laender.json').then(r => r.json()).then(l => { laender = l.map(([name, lat, lon, rang]) => ({ name, lat, lon, rang, p: ort(lat, lon, 1.002) })); fuelleVorschlag(); });
fetch(KARTEN + 'linien.json').then(r => r.json()).then(j => {
  for (const [teil, farbe, deckung] of [[j.kueste, 0xbfd8ff, .35], [j.grenzen, 0xffffff, .4]]) {
    const p = []; for (const l of teil) for (let i = 2; i < l.length; i += 2) p.push(...ort(l[i - 1], l[i - 2], 1.001), ...ort(l[i + 1], l[i], 1.001));
    szene.add(linie(p, farbe, deckung));
  }
});
function fuelleVorschlag() { $('#vorschlag').replaceChildren(...laender.map(x => el('option', { value: x.name }))); }

/* ---------- Auswahl und Infotafel ---------- */
let gewaehlt = null, takt = 0, flugreise = null;
const DL = paare => el('dl', {}, ...paare.filter(p => p[1] != null && p[1] !== '').flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, String(b))]));
// Erst nach dem Klick geht eine Verbindung zu YouTube auf.
const film = (id, titel) => { const f = el('div', { className: 'film frage' }, el('p', {}, 'Das Livebild kommt von YouTube. Beim Abspielen werden Daten an Google übertragen, auch in die USA.'), el('button', { onclick: () => { f.className = 'film'; f.replaceChildren(rahmen(id, titel)); } }, 'Livebild abspielen')); return f; };
const rahmen = (id, titel) => (el('iframe', { src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&playsinline=1`, title: titel, allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', referrerPolicy: 'strict-origin-when-cross-origin' }));
const HIMMEL = ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest'];
const zeige = (...k) => { $('#inhalt').replaceChildren(...k.filter(Boolean)); $('#info').hidden = false; };
function schliesse() { clearInterval(takt); gewaehlt = null; $('#info').hidden = true; $('#inhalt').replaceChildren(); }
$('#zu').onclick = () => quiz ? quizEnde() : schliesse(); addEventListener('keydown', e => e.key === 'Escape' && (quiz ? quizEnde() : schliesse()));

function fliege(p, abstand) { stoppDrehen(); flugreise = { von: kamera.position.clone(), nach: p.clone().normalize(), a: kamera.position.length(), b: abstand ?? Math.min(kamera.position.length(), 2.3), t: ruhig ? 1 : 0 }; }
function waehle(d, hin = false) {
  schliesse(); gewaehlt = d; stoppDrehen(); if (hin) fliege(stelle(d));
  ({ beben: zeigeBeben, iss: zeigeIss, wetter: zeigeWetter, sturm: zeigeSturm, vulkan: zeigeVulkan })[d.art](d);
}
function zeigeSturm(s) {
  const n = !s.wind ? null : s.wind < 63 ? 'Tropisches Tief' : s.wind < 118 ? 'Tropensturm' : 'Orkanstärke (Hurrikan, Taifun oder Zyklon)', h = Math.round((Date.now() - s.stand) / 36e5);
  zeige(el('h2', {}, s.name ? `Wirbelsturm ${s.name}` : 'Wirbelsturm ohne Namen'), n && el('p', { className: 'leise' }, n), DL([['Wind', s.wind ? s.wind + ' km/h' : null], ['Zieht nach', s.richtung == null ? null : `${HIMMEL[Math.round(s.richtung / 45) % 8]}${s.zug ? `, ${s.zug} km/h` : ''}`], ['Stand', h < 1 ? 'vor weniger als 1 h' : `vor ${h} h`], ...(s.plan || []).filter(q => q[0] > Date.now() && new Date(q[0]).getUTCHours() === new Date(s.plan.at(-1)[0]).getUTCHours()).slice(0, 5).map(q => [new Date(q[0]).toLocaleString('de-DE', { weekday: 'short', hour: '2-digit' }), q[3] ? `erwartet ${q[3]} km/h` : 'erwartet'])]),
    el('p', {}, s.plan?.length ? 'Die durchgezogene Linie zeigt, woher der Sturm kam, die gestrichelte die erwartete Bahn des US-Hurrikanzentrums.' : 'Die weiße Linie zeigt, woher der Sturm kam. Eine vorausgesagte Bahn gibt es hier nur für den Atlantik und den östlichen Pazifik.'), el('p', { className: 'leise' }, 'Das ist keine Warnung. Bei Gefahr gelten die Hinweise der Behörden vor Ort. Quelle: NOAA.'));
}
function zeigeVulkan(v) {
  const a = v.aktiv, FARBE = { GREEN: 'grün, ruhig', YELLOW: 'gelb, unruhiger als sonst', ORANGE: 'orange, erhöhte Unruhe oder kleiner Ausbruch', RED: 'rot, starker Ausbruch' };
  zeige(el('h2', {}, v.name), el('p', { className: 'leise' }, [v.land, v.form].filter(Boolean).join(' · ')),
    a && el('p', {}, a.art === 'asche' ? `Für diesen Vulkan gilt gerade eine Aschewarnung für Flugzeuge${a.oben ? `, bis in etwa ${zahl(a.oben * .3048 / 1000, 1)} km Höhe` : ''}.` : `Der US-Vulkandienst führt ihn als aktiv. Stufe: ${FARBE[a.stufe] || a.stufe}.`),
    DL([['Höhe', v.hoehe == null ? null : v.hoehe < 0 ? `${zahl(-v.hoehe)} m unter dem Meer` : zahl(v.hoehe) + ' m'], ['Letzter Ausbruch', a?.art === 'asche' ? 'gerade aktiv' : SEIT[v.seit]], [a?.bis ? 'Warnung gilt bis' : 'Meldung vom', a?.bis ? new Date(a.bis).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : a?.zeit ? new Date(a.zeit).toLocaleDateString('de-DE') : null]]),
    el('p', { className: 'leise' }, 'Quelle: NOAA und U.S. Geological Survey. Das Vulkanverzeichnis kann bei „Letzter Ausbruch“ hinter der Wirklichkeit liegen.'));
}
function zeigeWetter(w) {
  const m = Math.max(0, Math.round((Date.now() - w.zeit) / 60000)), h = ort(w.lat, w.lon).dot(sonne.value);
  zeige(el('h2', {}, w.name), el('p', { className: 'leise' }, [w.staat && new Intl.DisplayNames('de', { type: 'region' }).of(w.staat), h > .02 ? 'Tag' : h > -.1 ? 'Dämmerung' : 'Nacht'].filter(Boolean).join(' · ')), el('p', { className: 'temperatur' }, grad(w.temp)),
    DL([['Wetter', w.lage], ['Luftfeuchte', w.feuchte === null ? null : w.feuchte + ' %'], ['Wind', w.wind === null ? null : w.wind ? `${w.wind} km/h${w.richtung === null ? '' : ' aus ' + HIMMEL[Math.round(w.richtung / 45) % 8]}` : 'windstill'], ['Böen', w.boeen ? w.boeen + ' km/h' : null], ['Luftdruck', w.druck ? zahl(w.druck) + ' hPa' : null], ['Gemessen', `vor ${m < 60 ? m + ' min' : zahl(m / 60, 1) + ' h'}`]]),
    el('p', { className: 'leise' }, 'Messung am Flughafen oder an einer Wetterstation, keine Vorhersage. Quelle: NOAA / National Weather Service.'));
}
const deutsch = s => s.replace(/^(\d+) km ([NSEW]+) of /, (_, n, r) => `${n} km ${({ N: 'nördlich', S: 'südlich', E: 'östlich', W: 'westlich' })[r] || (/N/.test(r) ? 'nord' : 'süd') + (/E/.test(r) ? 'östlich' : 'westlich')} von `);
function zeigeBeben(b) {
  const m = Math.round((Date.now() - b.zeitpunkt) / 60000);
  const spuer = b.mag < 3 ? 'Meist nur von Messgeräten bemerkt.' : b.mag < 4 ? 'In der Nähe oft spürbar, selten Schäden.' : b.mag < 5 ? 'Deutlich spürbar, Gegenstände wackeln.' : b.mag < 6 ? 'Kann an schwachen Gebäuden Schäden anrichten.' : 'Starkes Beben, in Siedlungen sind schwere Schäden möglich.';
  zeige(el('h2', {}, `Erdbeben der Stärke ${zahl(b.mag, 1)}`), el('p', { className: 'leise' }, deutsch(b.ort)), el('p', {}, spuer),
    DL([['Zeit', `${new Date(b.zeitpunkt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })} (vor ${m < 60 ? m + ' min' : Math.round(m / 60) + ' h'})`], ['Tiefe', zahl(b.tiefe) + ' km'], ['Tsunami', b.tsunami ? 'Warnzentrum prüft oder hat geprüft' : null]]),
    el('a', { className: 'knopf', href: 'https://earthquake.usgs.gov/earthquakes/eventpage/' + encodeURIComponent(b.id), target: '_blank', rel: 'noopener' }, 'Details beim USGS'));
}
function zeigeIss() {
  const werte = el('div'), tick = () => werte.replaceChildren(DL([['Höhe', zahl(iss.km) + ' km'], ['Tempo', zahl(iss.v) + ' km/h'], ['Nächstes Land', naechstesLand(iss)], ['Licht', stelle(iss).normalize().dot(sonne.value) > -.34 ? 'in der Sonne' : 'im Erdschatten']]));
  tick(); takt = setInterval(tick, 1000);
  const platz = el('div', {}, el('button', { onclick: () => platz.replaceChildren(film('1NnJYU17ulc', 'Livebild der ISS')) }, 'Livebild der NASA zeigen'));
  zeige(el('h2', {}, 'Internationale Raumstation'), el('p', { className: 'leise' }, 'Sie umrundet die Erde in rund 93 Minuten. Die Linie zeigt die letzte und die nächste Dreiviertelstunde.'), werte, platz);
}
function naechstesLand(o) {
  const p = ort(o.lat, o.lon); let b = null, w = 9; for (const l of laender) { const a = p.angleTo(l.p); if (a < w) { w = a; b = l; } }
  return b?.name;
}
/* ---------- Zeigen, Klicken, Suchen ---------- */
const v = new THREE.Vector3();
function aufBild(p) { // null, wenn die Kugel davor liegt
  const c = kamera.position, d = v.copy(p).sub(c), l = d.length(); d.divideScalar(l); const b = c.dot(d), q = b * b - c.lengthSq() + .996;
  if (q > 0 && -b - Math.sqrt(q) < l && -b - Math.sqrt(q) > 0) return null;
  v.copy(p).project(kamera); return v.z > 1 ? null : { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight };
}
function treffer(x, y) {
  let b = null, best = 1e9;
  for (const [k, vor] of [['iss', 0], ['sturm', 0], ['vulkan', 1.2], ['wetter', 1.5], ['beben', 2]]) if (ebenen[k].netz.visible) for (const d of k === 'wetter' ? wetterWahl : ebenen[k].daten) {
    const s = aufBild(stelle(d)); if (!s) continue; const a = Math.hypot(s.x - x, s.y - y);
    if (a < Math.max(9, Math.min(d.px, 40) / 2) && a + vor < best) { best = a + vor; b = d; }
  }
  return b;
}
const titel = d => ({ iss: () => 'Raumstation ISS', sturm: () => `Wirbelsturm ${d.name || ''}`, vulkan: () => `Vulkan ${d.name}${d.aktiv ? ', aktiv' : ''}`, wetter: () => `${d.name}: ${grad(d.temp)}${d.lage ? ', ' + d.lage : ''}`, beben: () => `Erdbeben ${zahl(d.mag, 1)}, ${deutsch(d.ort)}` })[d.art]();
let druck = null, letzte = 0;
flaeche.addEventListener('pointerdown', e => { druck = [e.clientX, e.clientY]; flugreise = null; $('#tipp').hidden = true; });
flaeche.addEventListener('pointerup', e => { if (druck && Math.hypot(e.clientX - druck[0], e.clientY - druck[1]) < 6) { if (quiz) quizTipp(e.clientX, e.clientY); else { const d = treffer(e.clientX, e.clientY); d && waehle(d); } } druck = null; });
flaeche.addEventListener('pointermove', e => {
  if (e.buttons || e.pointerType === 'touch' || performance.now() - letzte < 60) return; letzte = performance.now();
  const d = quiz ? null : treffer(e.clientX, e.clientY), t = $('#tipp'); flaeche.classList.toggle('treffer', !!d); t.hidden = !d;
  if (d) { t.textContent = titel(d); t.style.left = Math.min(e.clientX + 14, innerWidth - 220) + 'px'; t.style.top = e.clientY + 14 + 'px'; }
});
flaeche.addEventListener('pointerleave', () => $('#tipp').hidden = true);
function stelleDrehen(an) { griff.autoRotate = an; $('#drehen').setAttribute('aria-pressed', an); } const stoppDrehen = () => stelleDrehen(false);
stelleDrehen(!ruhig); $('#drehen').onclick = () => stelleDrehen(!griff.autoRotate);
// Am Handy startet die Tafel klein, damit die Kugel frei bleibt
const klappe = (auf) => { $('#links').classList.toggle('klein', !auf); $('#klappe').textContent = auf ? 'Weniger' : 'Auswahl'; $('#klappe').setAttribute('aria-expanded', auf); };
$('#klappe').onclick = () => klappe($('#links').classList.contains('klein')); const schmal = matchMedia('(max-width:760px)'); klappe(!schmal.matches); schmal.onchange = () => klappe(!schmal.matches);
for (const k of ['#zufall', '#quizlos']) $(k).addEventListener('click', () => { if (schmal.matches) klappe(false); });
$('#zufall').onclick = () => { if (!stationen.length) return; const l = stationen.filter(s => s.rang < 2); waehle((l.length ? l : stationen)[Math.floor(Math.random() * (l.length || stationen.length))], true); };
$('#suche').onsubmit = async e => {
  e.preventDefault(); const w = $('#wort').value.trim().toLowerCase(), info = $('#suchinfo'); info.textContent = ''; if (!w) return;
  const suche = (l, f) => l.find(x => f(x).toLowerCase() === w) || l.find(x => f(x).toLowerCase().startsWith(w)) || (w.length > 2 && l.find(x => f(x).toLowerCase().includes(w)));
  if (/^(iss|raumstation)/.test(w) && satz) return waehle(iss, true);
  const l = suche(laender, x => x.name); if (l) { schliesse(); return fliege(l.p, 1.9); }
  const o = suche(stationen, x => x.name); if (o) return waehle(o, true);
  info.textContent = 'Nichts gefunden. Suche nach einem Land oder einer großen Stadt.';
};

/* ---------- Länderquiz ---------- */
let quiz = null, umrisse = null, quizLinie = null; const strahl = new THREE.Raycaster(), einheit = new THREE.Sphere(new THREE.Vector3(), 1);
const OHNE = /^(Westsahara|Falklandinseln|Französische Süd|Puerto Rico|Neukaledonien|Palästina|Kosovo|Taiwan|Antarktika)/; // umstritten oder kein eigenes Land: nie als Frage
const imRing = (r, x, y) => { let d = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > y !== r[j + 1] > y && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) d = !d; return d; };
const landBei = (lat, lon) => umrisse.find(u => u.f.some(r => imRing(r, lon, lat)));
function quizMale(name, farbe) {
  if (quizLinie) { szene.remove(quizLinie); quizLinie.geometry.dispose(); quizLinie.material.dispose(); quizLinie = null; } if (!name) return;
  const p = []; for (const u of umrisse.filter(u => u.n === name)) for (const r of u.f) for (let i = 2; i < r.length; i += 2) p.push(...ort(r[i - 1], r[i - 2], 1.004), ...ort(r[i + 1], r[i], 1.004)); quizLinie = linie(p, farbe, 1); quizLinie.renderOrder = 5; szene.add(quizLinie);
}
const quizKopf = () => el('p', { className: 'leise' }, `Länderquiz · Frage ${Math.min(quiz.nr, 10)} von 10 · ${quiz.richtig} richtig`);
const HIN = (von, nach) => { const a = von.lat * RAD, b = nach.lat * RAD, d = (nach.lon - von.lon) * RAD; return HIMMEL[Math.round(((Math.atan2(Math.sin(d) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d)) / RAD) + 360) / 45) % 8].toLowerCase(); };
async function quizStart() {
  schliesse(); stoppDrehen(); try { umrisse ??= await (await fetch(KARTEN + 'umrisse.json')).json(); } catch { $('#suchinfo').textContent = 'Das Quiz konnte nicht geladen werden.'; return; }
  zeige(el('h2', {}, 'Länderquiz'), el('p', {}, 'Ich nenne ein Land, du tippst es auf der Kugel an. Du hast drei Versuche. Die Ländernamen sind dabei ausgeblendet.'), el('div', { className: 'reihe' }, el('button', { onclick: () => quizLos(3) }, 'Leicht: große Länder'), el('button', { onclick: () => quizLos(6) }, 'Schwer: alle Länder')));
}
function quizLos(rang) { quiz = { rang, nr: 0, richtig: 0, war: new Set() }; for (const [k, e] of Object.entries(ebenen)) { quiz[k] = e.netz.visible; e.netz.visible = false; } if (issBahn) issBahn.visible = false; if (sturmBahn) sturmBahn.visible = false; quizFrage(); }
function quizFrage() {
  quizMale(); if (quiz.nr >= 10) { const r = quiz.richtig, rang = quiz.rang; quizEnde(); zeige(el('h2', {}, `${r} von 10 richtig`), el('p', {}, r === 10 ? 'Alle gefunden. Du kennst die Welt!' : r >= 7 ? 'Stark, du kennst dich gut aus.' : r >= 4 ? 'Gut gemacht. Beim nächsten Mal werden es mehr.' : 'Jede Runde bringt neue Länder dazu. Versuch es gleich noch einmal.'), el('div', { className: 'reihe' }, el('button', { onclick: () => quizLos(rang) }, 'Neue Runde'))); return; }
  const l = umrisse.filter(u => u.rang <= quiz.rang && !OHNE.test(u.n) && !quiz.war.has(u.n)); quiz.land = l[Math.floor(Math.random() * l.length)]; quiz.war.add(quiz.land.n); quiz.nr++; quiz.versuch = 0; quiz.fertig = false; quizBild('Drehe die Kugel und tippe auf das Land.');
}
function quizBild(text) { zeige(quizKopf(), el('h2', {}, `Wo liegt ${quiz.land.n}?`), el('p', {}, text), el('div', { className: 'reihe' }, quiz.fertig ? el('button', { onclick: quizFrage }, quiz.nr < 10 ? 'Nächste Frage' : 'Ergebnis') : el('button', { onclick: quizLoese }, 'Zeig es mir'), el('button', { onclick: quizEnde }, 'Quiz beenden'))); }
function quizLoese() { quiz.fertig = true; quizMale(quiz.land.n, 0xffd45e); fliege(ort(quiz.land.lat, quiz.land.lon), 2.2); quizBild(`Hier liegt ${quiz.land.n}.`); }
function quizTipp(x, y) {
  if (!quiz || quiz.fertig) return; strahl.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), kamera); const p = strahl.ray.intersectSphere(einheit, new THREE.Vector3()); if (!p) return;
  const o = { lat: Math.asin(p.y) / RAD, lon: Math.atan2(-p.z, p.x) / RAD }, u = landBei(o.lat, o.lon);
  if (u?.n === quiz.land.n) { quiz.fertig = true; if (quiz.versuch < 3) quiz.richtig++; quizMale(u.n, 0x93e6a0); return quizBild(quiz.versuch ? 'Gefunden!' : 'Richtig, gleich beim ersten Mal!'); }
  if (++quiz.versuch >= 3) { quizLoese(); return; }
  const km = Math.round(p.angleTo(ort(quiz.land.lat, quiz.land.lon)) * ERDE / 100) * 100; quizBild(`${u ? `Das ist ${u.n}.` : 'Das ist Meer oder ein sehr kleines Land.'} ${quiz.land.n} liegt etwa ${zahl(Math.max(km, 100))} km weiter Richtung ${HIN(o, quiz.land)}.`);
}
function quizEnde() { if (!quiz) return; const q = quiz; quiz = null; quizMale(); for (const [k, e] of Object.entries(ebenen)) e.netz.visible = q[k]; if (issBahn) issBahn.visible = q.iss; if (sturmBahn) sturmBahn.visible = q.sturm; schliesse(); }
$('#quizlos').onclick = () => { if (quiz) quizEnde(); quizStart(); };

/* ---------- Ländernamen und Bildschleife ---------- */
// Temperaturen: nur so viele, wie ohne Überlappen passen. Neu ausgesucht wird zweimal je Sekunde, dazwischen wandern sie mit.
let wetterWahl = [], wetterTakt = 0;
function temperaturen(w, h, belegt) {
  if (!ebenen.wetter.netz.visible) { wetterWahl = []; return; }
  const neu = [], orte = [], sperre = belegt.slice(), frei = s => s && s.x > 0 && s.x < w && s.y > 0 && s.y < h && !sperre.some(q => Math.abs(q[0] - s.x) < q[2] + 20 && Math.abs(q[1] - s.y) < 18);
  const nimm = (d, s) => { neu.push(d); orte.push(s); belegt.push([s.x, s.y, 16]); };
  for (const d of wetterWahl) { const s = aufBild(d.p); if (frei(s) && !orte.some(q => Math.hypot(q.x - s.x, q.y - s.y) < 40)) nimm(d, s); }
  if (performance.now() - wetterTakt > 500) {
    wetterTakt = performance.now(); const schon = new Set(neu), blick = kamera.position.clone().normalize(), grenze = 1 / kamera.position.length();
    for (const d of stationen) { if (neu.length >= 80) break; if (d.p.dot(blick) < grenze || schon.has(d)) continue; const s = aufBild(d.p); if (frei(s) && !orte.some(q => Math.hypot(q.x - s.x, q.y - s.y) < 52)) nimm(d, s); }
  }
  wetterWahl = neu; stift.font = '700 13px "Segoe UI",sans-serif';
  for (const [i, d] of neu.entries()) { const s = orte[i], t = (Math.round(d.temp) || 0) + '°'; stift.strokeText(t, s.x, s.y); stift.fillStyle = tempFarbe(d.temp); stift.fillText(t, s.x, s.y); }
}
function namen() {
  const w = innerWidth, h = innerHeight; stift.clearRect(0, 0, w, h); const nah = kamera.position.length(), max = nah > 3 ? 2 : nah > 2.1 ? 3 : nah > 1.6 ? 5 : 9, belegt = [];
  stift.font = '600 13px "Segoe UI",sans-serif'; stift.textAlign = 'center'; stift.lineWidth = 3; stift.strokeStyle = '#04070fcc'; stift.fillStyle = '#ffffffd9';
  if (!quiz) for (const l of laender) { if (l.rang > max) continue; const s = aufBild(l.p); if (!s || s.x < 0 || s.x > w || s.y < 0 || s.y > h) continue;
    const b = l.breite ??= stift.measureText(l.name).width / 2 + 4; if (belegt.some(q => Math.abs(q[0] - s.x) < q[2] + b && Math.abs(q[1] - s.y) < 17)) continue;
    belegt.push([s.x, s.y, b]); stift.strokeText(l.name, s.x, s.y); stift.fillText(l.name, s.x, s.y); }
  if (!quiz) temperaturen(w, h, belegt);
  if (gewaehlt) { const s = aufBild(stelle(gewaehlt)); if (s) { stift.strokeStyle = '#fff'; stift.lineWidth = 2; stift.beginPath(); stift.arc(s.x, s.y, 20, 0, 7); stift.stroke(); } }
}
function groesse() {
  const d = Math.min(devicePixelRatio, 1.5); maler.setPixelRatio(d); maler.setSize(innerWidth, innerHeight, false); bildhoehe.value = innerHeight;
  kamera.aspect = innerWidth / innerHeight; kamera.fov = kamera.aspect < 1 ? 62 : 40; kamera.updateProjectionMatrix();
  schrift.width = innerWidth * d; schrift.height = innerHeight * d; stift.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', groesse); groesse();
let vorher = 0;
maler.setAnimationLoop(t => {
  if (t - vorher < 30) return; const dt = Math.min((t - vorher) / 1000, .1); vorher = t; uhr.value = jetzt() - START;
  if (flugreise) { const f = flugreise; f.t = Math.min(1, f.t + dt / 1.6); const s = f.t * f.t * (3 - 2 * f.t), a = f.von.clone().normalize(), q = new THREE.Quaternion().setFromUnitVectors(a, f.nach);
    kamera.position.copy(a.applyQuaternion(new THREE.Quaternion().slerp(q, s))).multiplyScalar(f.a + (f.b - f.a) * s); if (f.t === 1) flugreise = null; }
  griff.rotateSpeed = Math.min(1, (kamera.position.length() - 1) * .6); griff.update(dt); maler.render(szene, kamera); namen();
});
const zeit = () => $('#uhr').textContent = new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin', weekday: 'long', hour: '2-digit', minute: '2-digit' }) + ' Uhr in Deutschland'; zeit(); setInterval(zeit, 5000);

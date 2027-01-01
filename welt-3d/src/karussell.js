// Hologramm-Karussell: Karten oder Gegenstände, die der Besucher anfassen, drehen und öffnen kann.
import * as THREE from 'three';
import { bildTextur, leinwand, glanz, SERIF, SANS } from './bau.js';

const KARTE_V = 'varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}';
const KARTE_F = `varying vec2 u;varying vec3 n,v;uniform sampler2D bild;uniform vec3 farbe;uniform float zeit,vorn,wahl,da;uniform vec2 mass;
void main(){vec2 p=abs(u-.5)*mass,k=mass*.5-p;float rand=min(k.x,k.y),kante=1.-smoothstep(.0,.028,rand);
 bool r=gl_FrontFacing;vec3 t=texture2D(bild,u).rgb*da;float l=dot(t,vec3(.3,.59,.11));
 float linie=.94+.06*sin(u.y*mass.y*150.-zeit*5.);float welle=smoothstep(.06,.0,abs(fract(u.y*.5-zeit*.07)-.5)*2.-.02);
 vec3 c=mix(mix(farbe*l*1.35,t,.55),t,vorn);c*=mix(linie,1.,vorn*.8);c+=farbe*welle*.13*(1.-vorn);float a=mix(.82,.99,vorn);
 if(!r){c=farbe*(.10+l*.22)*linie;a=.34;}
 c=mix(c,farbe*(1.15+wahl*.9),kante*(.75+wahl*.25));a=max(a,kante*.9);
 gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const KEGEL_F = 'varying vec2 u;uniform vec3 farbe;uniform float zeit;void main(){float a=pow(1.-u.y,1.7)*.11*(.86+.14*sin(u.y*46.-zeit*3.));gl_FragColor=vec4(farbe*a,a);}';

function umbrich(g, text, breite, max) { const z = []; let a = ''; for (const w of text.split(' ')) { const p = a ? `${a} ${w}` : w; if (g.measureText(p).width > breite && a) { z.push(a); a = w; } else a = p; } z.push(a); if (z.length > max) { z.length = max; z[max - 1] += ' …'; } return z; }
export function textKarte({ titel, klein = '', text = '', farbe, bild, zeichen }) {
  const W = 480, H = 720; let tex;
  const mal = (g, im) => {
    const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#fbf4e4'); v.addColorStop(1, '#efe0c4'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    let y = 74; if (bild) { if (im) { const s = Math.max(W / im.width, 300 / im.height); g.save(); g.beginPath(); g.rect(0, 0, W, 300); g.clip(); g.drawImage(im, (W - im.width * s) / 2, (300 - im.height * s) / 2, im.width * s, im.height * s); g.restore(); } g.fillStyle = farbe; g.fillRect(0, 300, W, 4); y = 352; }
    else if (zeichen) { g.strokeStyle = farbe; g.lineWidth = 3; g.beginPath(); g.arc(W / 2, 180, 92, 0, 7); g.stroke(); g.globalAlpha = .25; g.beginPath(); g.arc(W / 2, 180, 112, 0, 7); g.stroke(); g.globalAlpha = 1; g.fillStyle = '#3a2614'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${zeichen.length > 2 ? 62 : 96}px ${SERIF}`; g.fillText(zeichen, W / 2, 184); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; y = 366; }
    g.font = `600 24px ${SANS}`; const kb = Math.min(W - 72, g.measureText(klein).width + 28); g.fillStyle = farbe; if (klein) { g.beginPath(); g.roundRect(34, y - 28, kb, 40, 9); g.fill(); g.fillStyle = '#2c1c0c'; g.fillText(klein, 48, y, W - 100); } y += 62;
    g.fillStyle = '#2c1c0c'; let gr = titel.length > 70 ? 34 : 42; g.font = `650 ${gr}px ${SANS}`; for (const z of umbrich(g, titel, W - 72, bild || zeichen ? 5 : 7)) { g.fillText(z, 36, y, W - 72); y += gr * 1.2; }
    if (text) { y += 10; g.fillStyle = '#5c4730'; g.font = `400 24px ${SANS}`; for (const z of umbrich(g, text, W - 72, Math.max(1, Math.floor((H - 92 - y) / 32)))) { if (y < H - 84) g.fillText(z, 36, y); y += 32; } }
    g.fillStyle = '#8f6420'; g.font = `26px ${SERIF}`; g.fillText('callidus A&M', 36, H - 36);
  };
  tex = leinwand(W, H, (g) => mal(g));
  if (bild) { const im = new Image(); im.onload = () => { mal(tex.image.getContext('2d'), im); tex.needsUpdate = true; }; im.src = bild; }
  return tex;
}

export class Karussell {
  // gruppen: [{name, farbe, dinge:[{titel, unter, bild|textur()|objekt, auf}]}]
  constructor(szene, pos, { name, gruppen, hoehe = 2.15, kartenH = 2, maxR = 6.4, minR = 2.1 }) {
    Object.assign(this, { szene, pos, name, gruppen, hoehe, kartenH, maxR, minR, winkel: 0, tempo: 0, ziel: null, nr: -1, fokus: false, einblick: 0 });
    this.g = new THREE.Group(); this.g.position.copy(pos); szene.add(this.g); this.ring = new THREE.Group(); this.ring.position.y = hoehe; this.g.add(this.ring);
    this.uz = { value: 0 };
    this.kegel = new THREE.Mesh(new THREE.CylinderGeometry(1, .42, 1, 64, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { farbe: { value: new THREE.Color('#fff') }, zeit: this.uz }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: KEGEL_F })); this.g.add(this.kegel);
    this.spur = new THREE.Mesh(new THREE.TorusGeometry(1, .006, 6, 128), new THREE.MeshBasicMaterial({ transparent: true, opacity: .8 })); this.spur.rotation.x = Math.PI / 2; this.g.add(this.spur);
    this.kern = new THREE.Sprite(new THREE.SpriteMaterial({ map: glanz(), transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })); this.kern.position.y = .45; this.g.add(this.kern);
    this.waehle(0);
  }
  waehle(nr) {
    if (nr === this.nr) return; this.nr = nr; const gr = this.gruppen[nr], n = gr.dinge.length, f = new THREE.Color(gr.farbe);
    for (const k of [...this.ring.children]) { this.ring.remove(k); if (k.isMesh) { k.geometry.dispose(); if (k.userData.eigen) k.material.uniforms.bild.value?.dispose(); k.material.dispose(); } }
    const H = this.kartenH, W = H * .667; this.r = Math.max(this.minR, Math.min(this.maxR, n * W * 1.17 / 6.283)); this.einblick = 0;
    this.kegel.material.uniforms.farbe.value = f; this.kegel.scale.set(this.r, this.hoehe + H * .4, this.r); this.kegel.position.y = (this.hoehe + H * .4) / 2 + .3; this.spur.scale.set(this.r, this.r, 1); this.spur.position.y = this.hoehe - H / 2 - .16; this.spur.material.color = f; this.kern.material.color = f; this.kern.scale.setScalar(this.r * 1.5);
    this.teile = gr.dinge.map((d, i) => {
      let m; const a = i / n * Math.PI * 2;
      if (d.objekt) { m = new THREE.Group(); m.add(d.objekt); const treffer = new THREE.Mesh(new THREE.BoxGeometry(W, H, W), new THREE.MeshBasicMaterial({ visible: false })); m.add(treffer); }
      else {
        const u = { bild: { value: null }, da: { value: 0 }, farbe: { value: f }, zeit: this.uz, vorn: { value: 0 }, wahl: { value: 0 }, mass: { value: new THREE.Vector2(W, H) } };
        m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.ShaderMaterial({ vertexShader: KARTE_V, fragmentShader: KARTE_F, uniforms: u, transparent: true, side: THREE.DoubleSide, depthWrite: true }));
        if (d.bild) u.bild.value = bildTextur(d.bild, (t) => { const s = H * t.image.width / t.image.height / W; m.userData.sx = s; u.mass.value.x = W * s; u.da.value = 1; }); else { u.bild.value = d.textur(); u.da.value = 1; }
        m.userData.eigen = true;
      }
      m.userData.a = a; m.userData.ding = d; m.userData.gr = 1; m.traverse((x) => { x.userData.karte = m; }); this.ring.add(m); return m;
    });
    this.winkel = -(this.blick ?? 0); this.winkel = (this.blick ?? 0); this.ziel = this.winkel; this.tempo = 0;
  }
  // Karte, die gerade zum Betrachter zeigt
  vorne() { let b = null, w = 9; for (const m of this.teile) { const d = Math.abs(diff(m.userData.a + this.winkel, this.blick ?? 0)); if (d < w) { w = d; b = m; } } return b; }
  zu(m) { this.ziel = this.winkel + diff(this.blick ?? 0, m.userData.a + this.winkel); this.tempo = 0; }
  weiter(s) { const v = this.teile.indexOf(this.vorne()), basis = this.ziel ?? this.winkel; const soll = this.teile[(v + s + this.teile.length) % this.teile.length]; if (this.ziel === null || Math.abs(this.ziel - this.winkel) < .5) this.zu(soll); else this.ziel = basis - s * 6.283 / this.teile.length; }
  ziehe(dx) { this.ziel = null; this.winkel += dx; this.tempo = dx * 60; }
  lass() { this.ziel = null; this.rast = true; }
  bild(t, dt, kx, kz, nah) {
    this.g.visible = nah < 26 && this.sichtbar !== false; if (!this.g.visible) return;
    this.uz.value = t; if (!this.fokus) this.blick = Math.atan2(kx - this.pos.x, kz - this.pos.z);
    this.einblick = Math.min(1, this.einblick + dt * 1.5); const ein = 1 - Math.pow(1 - this.einblick, 3);
    if (this.griff) { this.tempo *= Math.exp(-dt * 14); }
    else if (this.ziel !== null && this.fokus) this.winkel += (this.ziel - this.winkel) * Math.min(1, dt * 7);
    else if (Math.abs(this.tempo) > .35) { this.winkel += this.tempo * dt; this.tempo *= Math.exp(-dt * 2.2); }
    else if (this.fokus) { this.zu(this.vorne()); } else { this.ziel = null; this.winkel += dt * .09; }
    const v = this.vorne(), n = this.teile.length;
    this.teile.forEach((m, i) => {
      const a = m.userData.a + this.winkel, u = m.material?.uniforms, vorn = m === v && this.fokus, d = Math.abs(diff(a, this.blick));
      m.userData.gr += ((vorn ? 1.22 : 1) - m.userData.gr) * Math.min(1, dt * 8); const s = m.userData.gr, r = this.r * ein + (s - 1) * 3.4;
      m.position.set(Math.sin(a) * r, Math.sin(t * .9 + i * 1.3) * .035 + (1 - ein) * -1, Math.cos(a) * r); m.rotation.y = a; const k = s * (.2 + .8 * ein); m.scale.set(k * (m.userData.sx || 1), k, k);
      if (u) { u.vorn.value += ((this.fokus ? (d < 1.1 ? 1 : .1) : d < 1.5 ? .85 : 0) - u.vorn.value) * Math.min(1, dt * 6); u.wahl.value += ((vorn || m === this.zeig ? 1 : 0) - u.wahl.value) * Math.min(1, dt * 10); }
      else m.userData.ding.objekt.rotation.y = -Math.PI / 2 + Math.sin(t * .6 + i) * .3;
    });
  }
}
export const diff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

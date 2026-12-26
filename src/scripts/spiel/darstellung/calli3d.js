// Calli in 3D nach dem Character-Sheet: Messinggehäuse, mintgrünes Blatt, rot-cremefarbene Nadel,
// Augenbrauen, rosige Wangen, Arme mit Händen, Beine mit Schuhen. Gelenke machen ihn beweglich.
import {
  AmbientLight, CanvasTexture, CapsuleGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, DirectionalLight, Group, LatheGeometry, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const bildtextur = (b, h, male) => {
  const l = Object.assign(document.createElement('canvas'), { width: b, height: h }); male(l.getContext('2d'));
  const t = new CanvasTexture(l); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
};

const blattbild = () => bildtextur(512, 512, (c) => {
  const g = c.createRadialGradient(220, 200, 20, 256, 256, 262);
  g.addColorStop(0, '#d3ecd2'); g.addColorStop(0.7, '#aed4b4'); g.addColorStop(1, '#7fae92'); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
  c.translate(256, 256); c.strokeStyle = '#4c7a62'; c.lineCap = 'round';
  for (let i = 0; i < 48; i += 1) { const gross = i % 4 === 0; c.lineWidth = gross ? 4 : 2; c.globalAlpha = gross ? 0.75 : 0.4; const a = i / 48 * Math.PI * 2; const innen = gross ? 208 : 222; c.beginPath(); c.moveTo(Math.cos(a) * innen, Math.sin(a) * innen); c.lineTo(Math.cos(a) * 238, Math.sin(a) * 238); c.stroke(); }
  c.globalAlpha = 1;
  for (const v of [-1, 1]) { const w = c.createRadialGradient(v * 162, 62, 4, v * 162, 62, 50); w.addColorStop(0, 'rgba(240,120,85,.85)'); w.addColorStop(0.55, 'rgba(240,130,95,.55)'); w.addColorStop(1, 'rgba(240,130,95,0)'); c.fillStyle = w; c.beginPath(); c.ellipse(v * 162, 62, 54, 36, 0, 0, 7); c.fill(); }
});

const mundbild = (art) => bildtextur(256, 192, (c) => {
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#3a1c14'; c.lineWidth = 11;
  if (art === 'staunt') { c.fillStyle = '#7a2a20'; c.beginPath(); c.ellipse(128, 92, 24, 32, 0, 0, 7); c.fill(); c.stroke(); return; }
  if (art === 'sanft') { c.beginPath(); c.moveTo(70, 70); c.quadraticCurveTo(128, 128, 186, 70); c.stroke(); return; }
  const t = art === 'jubel' ? 172 : 146;
  c.beginPath(); c.moveTo(58, 54); c.quadraticCurveTo(128, 82, 198, 54); c.quadraticCurveTo(186, t, 128, t); c.quadraticCurveTo(70, t, 58, 54); c.closePath();
  c.fillStyle = '#7a2a20'; c.fill(); c.save(); c.clip(); c.fillStyle = '#f0806a'; c.beginPath(); c.ellipse(128, t + 2, 44, 34, 0, 0, 7); c.fill(); c.restore(); c.stroke();
});

// Radius 1, Gesicht nach +z, Füße bei y = -1,5.
export function baueCalli() {
  const gold = new MeshStandardMaterial({ color: '#d79b34', metalness: 0.72, roughness: 0.3 });
  const goldmatt = new MeshStandardMaterial({ color: '#cf9433', metalness: 0.5, roughness: 0.42 });
  const dunkel = new MeshBasicMaterial({ color: '#1f1a16' }); const weiss = new MeshStandardMaterial({ color: '#fffaf0', roughness: 0.35 });
  const g = new Group(); const rumpf = new Group(); g.add(rumpf);
  const setze = (eltern, geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); eltern.add(m); return m; };

  const profil = [[0, -0.27], [0.62, -0.27], [0.84, -0.25], [0.95, -0.17], [1, -0.04], [1, 0.09], [0.985, 0.19], [0.93, 0.265], [0.875, 0.275], [0.835, 0.24], [0.82, 0.15]].map(([x, y]) => new Vector2(x, y));
  setze(rumpf, new LatheGeometry(profil, 56).rotateX(Math.PI / 2), gold);
  setze(rumpf, new TorusGeometry(0.79, 0.012, 6, 56), goldmatt, 0, 0, -0.262);
  setze(rumpf, new CircleGeometry(0.83, 56), new MeshStandardMaterial({ map: blattbild(), roughness: 0.75 }), 0, 0, 0.16);
  setze(rumpf, new CylinderGeometry(0.15, 0.2, 0.17, 20), gold, 0, 1.06); setze(rumpf, new TorusGeometry(0.15, 0.035, 8, 24).rotateX(Math.PI / 2), gold, 0, 1.13);
  const ring = new Group(); ring.position.y = 1.16; rumpf.add(ring); setze(ring, new TorusGeometry(0.2, 0.052, 12, 32), gold, 0, 0.2);

  const nadel = new Group(); nadel.position.z = 0.185; rumpf.add(nadel);
  const flach = (r, h, farbe, y, um = false) => { const geo = new ConeGeometry(r, h, 4); if (um) geo.rotateX(Math.PI); geo.scale(1, 1, 0.3); setze(nadel, geo, new MeshStandardMaterial({ color: farbe, roughness: 0.45 }), 0, y, 0); };
  flach(0.1, 0.42, '#e0402c', 0.53); flach(0.1, 0.28, '#f5e9cd', 0.18, true);
  setze(rumpf, new SphereGeometry(0.085, 18, 14).scale(1, 1, 0.7), gold, 0, 0, 0.225);

  const augen = [-1, 1].map((v) => {
    const a = new Group(); a.position.set(v * 0.36, 0.06, 0.185); rumpf.add(a);
    setze(a, new SphereGeometry(1, 24, 18).scale(0.192, 0.226, 0.03), dunkel); setze(a, new SphereGeometry(1, 24, 18).scale(0.174, 0.208, 0.05), weiss, 0, 0, 0.012);
    const stern = new Group(); a.add(stern); setze(stern, new SphereGeometry(1, 20, 16).scale(0.112, 0.14, 0.03), dunkel, 0, 0, 0.046); setze(stern, new SphereGeometry(0.036, 10, 8).scale(1, 1, 0.5), new MeshBasicMaterial({ color: '#ffffff' }), 0.038, 0.055, 0.074);
    const braue = setze(rumpf, new TorusGeometry(0.15, 0.021, 8, 16, Math.PI * 0.62).rotateZ(Math.PI * 0.19), dunkel, v * 0.37, 0.27, 0.19);
    return { a, stern, braue };
  });
  const muender = Object.fromEntries(['froh', 'jubel', 'staunt', 'sanft'].map((n) => [n, mundbild(n)]));
  const mund = setze(rumpf, new PlaneGeometry(0.62, 0.465), new MeshBasicMaterial({ map: muender.froh, transparent: true, depthWrite: false }), 0, -0.31, 0.178);

  const glied = (eltern, r, l) => setze(eltern, new CapsuleGeometry(r, l, 6, 12), goldmatt, 0, -l / 2);
  const arme = [-1, 1].map((v) => {
    const schulter = new Group(); schulter.position.set(v * 0.95, -0.12, 0); rumpf.add(schulter); setze(schulter, new SphereGeometry(0.085, 14, 10), goldmatt); glied(schulter, 0.057, 0.3);
    const elle = new Group(); elle.position.y = -0.33; schulter.add(elle); glied(elle, 0.052, 0.26);
    const hand = new Group(); hand.position.y = -0.33; elle.add(hand); setze(hand, new SphereGeometry(0.085, 14, 12).scale(1, 1, 0.75), goldmatt);
    const finger = [-0.55, -0.18, 0.18, 0.55].map((w) => { const f = new Group(); f.rotation.z = w; hand.add(f); setze(f, new CapsuleGeometry(0.026, 0.1, 4, 8), goldmatt, 0, -0.12); return f; });
    const daumen = new Group(); daumen.rotation.z = -v * 1.5; hand.add(daumen); setze(daumen, new CapsuleGeometry(0.028, 0.06, 4, 8), goldmatt, 0, -0.1);
    return { v, schulter, elle, hand, finger };
  });
  const beine = [-1, 1].map((v) => {
    const huefte = new Group(); huefte.position.set(v * 0.32, -0.92, 0); rumpf.add(huefte); glied(huefte, 0.066, 0.4);
    setze(huefte, new SphereGeometry(1, 18, 12).scale(0.15, 0.1, 0.23), gold, v * 0.03, -0.48, 0.08); return { v, huefte };
  });
  return { g, rumpf, ring, nadel, augen, muender, mund, arme, beine, jetzt: { schulter: [0.3, 0.3], elle: [0.2, 0.2], vor: [0, 0], bein: [0, 0], y: 0, neig: 0, zeige: 0 } };
}

// pose: 'steht', 'winkt', 'zeigt', 'jubelt', 'laeuft', 'staunt'. seite: -1 oder 1 (Zeigearm).
export function bewegeCalli(c, dt, { zeit = 0, pose = 'steht', blick = [0, 0], nadel = 0, seite = 1 } = {}) {
  const j = c.jetzt; const nah = 1 - Math.exp(-dt * 11); const zu = (a, b) => a + (b - a) * nah;
  let schulter = [0.32, 0.32]; let elle = [0.25, 0.25]; let vor = [0, 0]; let bein = [0, 0]; let y = Math.sin(zeit * 2.2) * 0.018; let neig = Math.sin(zeit * 1.1) * 0.03; let mund = 'froh'; let braue = 0; let zeige = 0;
  if (pose === 'winkt') { schulter = [0.32, 2.05]; elle = [0.25, 0.45 + Math.sin(zeit * 9) * 0.45]; neig = -0.07 + Math.sin(zeit * 4.5) * 0.03; braue = 0.03; }
  if (pose === 'zeigt') { const i = seite > 0 ? 1 : 0; schulter[i] = 1.72 + Math.sin(zeit * 5) * 0.1; elle[i] = 0.05; zeige = 1; neig = -seite * 0.1; braue = 0.02; }
  if (pose === 'staunt') { schulter = [0.9, 0.9]; elle = [1.5, 1.5]; mund = 'staunt'; braue = 0.06; }
  if (pose === 'jubelt') { const h = Math.abs(Math.sin(zeit * 6)); schulter = [2.35, 2.35]; elle = [0.35, 0.35]; y = h * 0.42; bein = [-0.5 * h, 0.5 * h]; mund = 'jubel'; braue = 0.05; neig = Math.sin(zeit * 6) * 0.08; }
  if (pose === 'laeuft') { const s = Math.sin(zeit * 13); schulter = [0.55, 0.55]; elle = [0.7, 0.7]; vor = [s * 0.8, -s * 0.8]; bein = [-s * 0.85, s * 0.85]; y = Math.abs(Math.cos(zeit * 13)) * 0.09; neig = Math.sin(zeit * 13) * 0.05; }
  for (const i of [0, 1]) {
    j.schulter[i] = zu(j.schulter[i], schulter[i]); j.elle[i] = pose === 'winkt' && i ? elle[i] : zu(j.elle[i], elle[i]); j.vor[i] = zu(j.vor[i], vor[i]); j.bein[i] = zu(j.bein[i], bein[i]);
    const { v, schulter: s, elle: e, finger } = c.arme[i]; s.rotation.set(j.vor[i], 0, v * j.schulter[i]); e.rotation.set(pose === 'laeuft' ? -0.5 : 0, 0, v * j.elle[i]);
    const zeigt = zeige && (seite > 0) === (i === 1); finger.forEach((f, n) => { f.scale.y = zeigt && n !== 1 ? 0.35 : 1; }); c.beine[i].huefte.rotation.x = j.bein[i];
  }
  j.y = zu(j.y, y); j.neig = zu(j.neig, neig); c.rumpf.position.y = j.y; c.rumpf.rotation.z = j.neig; c.ring.rotation.x = Math.sin(zeit * 3) * 0.12; c.ring.rotation.z = -j.neig * 2;
  c.nadel.rotation.z = nadel + Math.sin(zeit * 2.6) * 0.07;
  const lid = (zeit % 3.7) < 0.13 || (zeit % 9.1) < 0.12 ? 0.08 : 1;
  c.augen.forEach(({ a, stern, braue: b }) => { a.scale.y = lid; stern.position.set(blick[0] * 0.052, blick[1] * 0.055, 0); b.position.y = 0.27 + braue; });
  if (c.mund.material.map !== c.muender[mund]) c.mund.material.map = c.muender[mund];
}

export function umgebung(r) { const p = new PMREMGenerator(r); const raum = new RoomEnvironment(); const t = p.fromScene(raum, 0.04).texture; raum.dispose?.(); p.dispose(); return t; }

export function raeumeAuf(szene, r) {
  szene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); });
  szene.environment?.dispose(); r.dispose(); r.forceContextLoss();
}

// Der große Calli auf der Startseite: schaut dem Zeiger nach, winkt ab und zu, hopst beim Antippen.
export function erstelleCalliBild(leinwand, ruhig = false) {
  const r = new WebGLRenderer({ canvas: leinwand, antialias: true, alpha: true }); r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const szene = new Scene(); szene.environment = umgebung(r); szene.environmentIntensity = 0.75; const kamera = new PerspectiveCamera(26, 1, 0.1, 30); kamera.position.set(0, 0.25, 7.2); kamera.lookAt(0, 0.02, 0);
  const sonne = new DirectionalLight('#fff2dc', 1.55); sonne.position.set(-2.5, 4, 5); szene.add(sonne, new AmbientLight('#ffffff', 0.3));
  const schatten = new Mesh(new PlaneGeometry(3, 0.8).rotateX(-Math.PI / 2), new MeshBasicMaterial({ transparent: true, depthWrite: false, map: bildtextur(256, 64, (c) => { c.scale(1, 0.25); const g = c.createRadialGradient(128, 128, 8, 128, 128, 126); g.addColorStop(0, 'rgba(60,60,30,.55)'); g.addColorStop(1, 'rgba(60,60,30,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }) })); schatten.position.y = -1.5; szene.add(schatten);
  const calli = baueCalli(); szene.add(calli.g);
  const abbruch = new AbortController(); const { signal } = abbruch; let rahmen = 0; let letzte = 0; let zeit = 0; let sichtbar = true; let an = true; let hopsBis = 0; const maus = [0, 0]; const blick = [0, 0];
  const messe = () => { const b = leinwand.clientWidth || 300; const h = leinwand.clientHeight || 300; r.setSize(b, h, false); kamera.aspect = b / h; kamera.updateProjectionMatrix(); };
  const zeichne = (dt) => {
    zeit += dt; const takt = zeit % 9; for (const i of [0, 1]) blick[i] += (maus[i] - blick[i]) * Math.min(1, dt * 6);
    const pose = zeit < hopsBis ? 'jubelt' : takt < 2.4 ? 'winkt' : takt > 5.2 && takt < 7 ? 'zeigt' : 'steht';
    bewegeCalli(calli, dt, { zeit, pose, blick, seite: -1, nadel: -blick[0] * 0.35 }); calli.g.rotation.set(-blick[1] * 0.12, blick[0] * 0.42 + Math.sin(zeit * 0.7) * 0.1, 0);
    schatten.scale.setScalar(1 - calli.jetzt.y * 0.8); r.render(szene, kamera);
  };
  const lauf = (t) => { rahmen = 0; if (!an || !sichtbar || document.hidden) { letzte = 0; return; } rahmen = requestAnimationFrame(lauf); const dt = letzte ? Math.min(0.05, (t - letzte) / 1000) : 0.016; letzte = t; zeichne(dt); };
  const los = () => { if (!ruhig && !rahmen && an && sichtbar && !document.hidden) rahmen = requestAnimationFrame(lauf); };
  messe(); if (ruhig) { zeit = 0.5; for (let i = 0; i < 30; i += 1) zeichne(0.05); }
  window.addEventListener('pointermove', (e) => { const q = leinwand.getBoundingClientRect(); maus[0] = Math.max(-1, Math.min(1, (e.clientX - q.left - q.width / 2) / 420)); maus[1] = Math.max(-1, Math.min(1, -(e.clientY - q.top - q.height / 2) / 320)); }, { signal, passive: true });
  leinwand.addEventListener('pointerdown', () => { hopsBis = zeit + 1.6; }, { signal });
  window.addEventListener('resize', () => { messe(); if (ruhig) zeichne(0); }, { signal }); document.addEventListener('visibilitychange', los, { signal });
  const waechter = new IntersectionObserver(([x]) => { sichtbar = x.isIntersecting; los(); }); waechter.observe(leinwand); los();
  return { schalte(wert) { an = wert; los(); }, zerstoere() { abbruch.abort(); waechter.disconnect(); cancelAnimationFrame(rahmen); for (const t of Object.values(calli.muender)) t.dispose(); raeumeAuf(szene, r); } };
}

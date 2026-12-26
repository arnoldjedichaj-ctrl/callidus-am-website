// Die Umkleide zeigt die Figur groß und zeichnet für jede Auswahl ein kleines Bild.
import { AmbientLight, DirectionalLight, Mesh, MeshBasicMaterial, CircleGeometry, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { raeumeAuf, umgebung } from './calli3d.js';
import { baueZelle, raeumeFigur } from './figur.js';
import { bewegeZelle } from './buehne.js';

export function erstelleUmkleide(leinwand, wahl, ruhig) {
  const r = new WebGLRenderer({ canvas: leinwand, antialias: true, alpha: true, preserveDrawingBuffer: true }); const szene = new Scene(); szene.environment = umgebung(r); szene.environmentIntensity = 0.55;
  const sonne = new DirectionalLight('#fff4e0', 1.9); sonne.position.set(-3, 5, 6); szene.add(sonne, new AmbientLight('#ffffff', 0.55)); const kamera = new PerspectiveCamera(28, 1, 0.1, 40);
  const boden = new Mesh(new CircleGeometry(1.25, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#0b2d4a', transparent: true, opacity: 0.3 })); szene.add(boden);
  let figur = baueZelle(wahl); szene.add(figur.g); let rahmen = 0; let letzte = 0; let zeit = 0; let dreh = 0.35; let hops = 0; let griff = null; let tot = false; const ab = new AbortController();
  const messe = () => { const b = leinwand.clientWidth || 300; const h = leinwand.clientHeight || 300; r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.setSize(b, h, false); kamera.aspect = b / h; kamera.updateProjectionMatrix(); const weit = 7.5 * Math.max(1, 0.95 / kamera.aspect); kamera.position.set(0, 1.9, weit); kamera.lookAt(0, 1.42, 0); };
  const zeichne = (dt) => {
    zeit += dt; hops = Math.max(0, hops - dt * 2.2); const h = Math.sin(hops * Math.PI); bewegeZelle(figur, { t: zeit, stauch: 1 + Math.sin(zeit * 3) * 0.015 + h * 0.1, luft: hops > 0 }); figur.g.position.y = h * 0.45;
    if (!griff && !ruhig) dreh += (Math.sin(zeit * 0.7) * 0.45 - dreh) * Math.min(1, dt * 1.6); figur.g.rotation.y = dreh; boden.scale.setScalar(1 - h * 0.25); r.render(szene, kamera);
  };
  const lauf = (t) => { if (tot) return; rahmen = requestAnimationFrame(lauf); const dt = letzte ? Math.min(0.05, (t - letzte) / 1000) : 0.016; letzte = t; zeichne(dt); };
  leinwand.addEventListener('pointerdown', (e) => { griff = { x: e.clientX, dreh }; try { leinwand.setPointerCapture(e.pointerId); } catch (_) { /* schon weg */ } }, { signal: ab.signal });
  leinwand.addEventListener('pointermove', (e) => { if (griff) dreh = griff.dreh + (e.clientX - griff.x) * 0.012; }, { signal: ab.signal });
  for (const art of ['pointerup', 'pointercancel']) leinwand.addEventListener(art, () => { griff = null; }, { signal: ab.signal });
  window.addEventListener('resize', messe, { signal: ab.signal });
  return {
    los() { messe(); cancelAnimationFrame(rahmen); rahmen = requestAnimationFrame(lauf); },
    trage(neu) { raeumeFigur(figur); figur = baueZelle(neu); szene.add(figur.g); hops = ruhig ? 0 : 1; },
    // Jede Kachel ist ein echtes Bild der Figur mit genau diesem Teil.
    bilder(liste) {
      figur.g.visible = false; boden.visible = false; r.setPixelRatio(1); r.setSize(132, 132, false); kamera.aspect = 1; kamera.updateProjectionMatrix(); kamera.position.set(0, 1.42, 5.1); kamera.lookAt(0, 1.3, 0);
      for (const [ziel, art] of liste) { const z = baueZelle(art); z.g.rotation.y = 0.28; z.fuesse.forEach((f) => { f.visible = false; }); szene.add(z.g); r.render(szene, kamera); const c = ziel.getContext('2d'); c.clearRect(0, 0, 132, 132); c.drawImage(leinwand, 0, 0, 132, 132); raeumeFigur(z); }
      figur.g.visible = true; boden.visible = true; messe();
    },
    zerstoere() { tot = true; ab.abort(); cancelAnimationFrame(rahmen); raeumeAuf(szene, r); },
  };
}

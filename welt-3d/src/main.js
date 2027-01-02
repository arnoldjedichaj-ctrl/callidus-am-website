import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { baueWelt } from './welt.js';
import { Avatar, ladeFigur, ladeName } from './avatar.js';
import { Gruppe } from './gruppe.js';
import { EMOJIS } from './gruppen-daten.js';
import { zeigGruppe, gruppeOffen, zeigUebung, zaehle } from './inhalte2.js';
import { diff } from './karussell.js';
import { atem } from './atem.js';
import { zeigFrage } from './infopoint.js';
import { Schatzsuche } from './schatz.js';
import { schliesse, tafelOffen, zeigFigur, zeigKarte, zeigKorb, zeigEinstellungen, setzeKarte, figurWahl, nameFeld } from './inhalte.js';

const $ = (s) => document.querySelector(s), koerper = document.body, touch = () => koerper.classList.contains('touch');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#szene'), antialias: true, powerPreference: 'high-performance' }); } catch (f) { $('#kein-3d').hidden = false; $('#start').hidden = true; throw f; }
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.08;

if (matchMedia('(pointer: coarse)').matches) koerper.classList.add('touch');
for (const n of ['pointerdown', 'pointermove']) addEventListener(n, (e) => koerper.classList.toggle('touch', e.pointerType === 'touch'), true);
addEventListener('keydown', (e) => { if (e.code) koerper.classList.remove('touch'); }, true);

const szene = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(55, 1, .1, 1200); szene.environmentIntensity = .75;
szene.add(new THREE.HemisphereLight('#fff4e6', '#c9b196', 1.2));
const licht = new THREE.DirectionalLight('#ffeeda', 1.1); szene.add(licht, licht.target);
const LICHTWEG = new THREE.Vector3(14, 60, 18), ortLicht = new THREE.PointLight('#ffc873', 0, 34, 1.35); szene.add(ortLicht); // ein Punktlicht, das mitwandert: am Platz ist es die Sonne

const welt = baueWelt(szene, renderer); let hoch = welt.hindernisse.filter((h) => h.y1 - h.y0 > 4.4 && !h.r);
const sp = { p: new THREE.Vector3(0, .1, 10.6), v: new THREE.Vector3(), blick: 0, boden: true }, ich = new Avatar(ladeFigur()); szene.add(ich.gruppe); ich.nenne(ladeName());
const cam = { gier: 0, soll: 0, neig: .16, weit: 3.9, ist: 3.9 }; let laeuft = false, holo = null, gedreht = false, sitz = null;

/* ---------- Bildqualität ---------- */
const STUFEN = [
  { id: 'spar', name: 'Sparsam', text: 'Für ältere Geräte und Handys.', max: .8, glut: false },
  { id: 'mittel', name: 'Ausgewogen', text: 'Volle Auflösung.', max: 1, glut: false },
  { id: 'hoch', name: 'Hoch', text: 'Leuchteffekte und weiche Kanten.', max: 1.5, glut: true },
  { id: 'ultra', name: 'Ultra', text: 'Doppelte Auflösung, für Rechner mit starker Grafikkarte.', max: 2, glut: true },
];
const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), karte = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
const schwach = /Intel.*(HD|UHD|Iris)|Mali|Adreno|PowerVR|SwiftShader|Basic Render/i.test(karte);
let stufe, dichte = 1, wahl = 'auto', komponist = null, glut = null, fps = 60; try { wahl = localStorage.getItem('callidus-welt-bild') || 'auto'; } catch { /* privat */ }
const erlaubt = schwach ? STUFEN.filter((s) => s.id !== 'ultra') : STUFEN; // Ultra bringt schwache Grafik zum Absturz (gemessen: HD 4600)
function setzeStufe(id) {
  if (!erlaubt.some((s) => s.id === id)) id = 'mittel';
  stufe = STUFEN.find((s) => s.id === id); dichte = stufe.id === 'ultra' ? 2 : stufe.id === 'spar' ? .8 : Math.min(Math.max(1, devicePixelRatio), stufe.max);
  komponist?.dispose(); komponist = null;
  if (stufe.glut) { komponist = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); komponist.addPass(new RenderPass(szene, kamera)); glut = new UnrealBloomPass(new THREE.Vector2(4, 4), .32, .55, .86); komponist.addPass(glut); komponist.addPass(new OutputPass()); }
  groesse();
}
function waehleBild(id) { if (id !== 'auto' && !erlaubt.some((s) => s.id === id)) id = 'auto'; wahl = id; try { localStorage.setItem('callidus-welt-bild', id); } catch { /* privat */ } setzeStufe(id === 'auto' ? (schwach || touch() ? 'mittel' : 'hoch') : id); }
const bildMenue = { stufen: [{ id: 'auto', name: 'Automatisch', text: 'Empfohlen: so scharf, wie es flüssig geht.' }, ...erlaubt], get wahl() { return wahl; }, setze: waehleBild, stand: () => `${stufe.name}, ${Math.round(innerWidth * dichte)} × ${Math.round(innerHeight * dichte)} Bildpunkte, ${Math.round(fps)} Bilder pro Sekunde` };
// Überforderte Grafikkarte: gespeicherte Stufe senken und neu starten statt schwarzem Bild
$('#szene').addEventListener('webglcontextlost', (e) => { e.preventDefault(); try { if (sessionStorage.getItem('welt-abbruch')) { renderer.setAnimationLoop(null); $('#kein-3d').hidden = false; return; } sessionStorage.setItem('welt-abbruch', '1'); localStorage.setItem('callidus-welt-bild', 'mittel'); } catch { /* privat */ } location.reload(); });
function groesse() { renderer.setPixelRatio(dichte); renderer.setSize(innerWidth, innerHeight, false); if (komponist) { komponist.setPixelRatio(dichte); komponist.setSize(innerWidth, innerHeight); } kamera.aspect = innerWidth / innerHeight; kamera.fov = kamera.aspect < .8 ? 70 : 55; kamera.updateProjectionMatrix(); }
addEventListener('resize', groesse);

/* ---------- Eingabe ---------- */
const tasten = new Set(), stick = { x: 0, y: 0, id: null }, TAST = { KeyW: 'v', ArrowUp: 'v', KeyS: 'z', ArrowDown: 'z', KeyA: 'l', KeyD: 'r', ArrowLeft: 'dl', ArrowRight: 'dr', ShiftLeft: 's', ShiftRight: 's', Space: 'h' };
const umdrehen = () => { cam.soll += Math.PI; gedreht = true; };
addEventListener('keydown', (e) => {
  if (!laeuft || welt.pause) return; if (e.target.matches?.('input,textarea') && e.code !== 'Escape') return; const auf = tafelOffen(), knopf = e.target.closest?.('button,summary,a');
  if (e.code === 'Escape') return auf ? schliesse() : sitz ? steh() : verlasse();
  if (e.code === 'KeyM' && !e.repeat) return auf ? schliesse() : zeigKarte();
  if (auf && e.target.closest?.('#tafel') && (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Tab')) return;
  if (e.code === 'KeyE' && !e.repeat) { if (auf) schliesse(); else if (sitz) steh(); else if (holo) oeffneVorn(); else nah?.auf(); return; }
  if (holo) { if (e.code === 'Enter' && !knopf && !auf) oeffneVorn(); if (['ArrowLeft', 'KeyA'].includes(e.code)) schalteWeiter(-1); if (['ArrowRight', 'KeyD'].includes(e.code)) schalteWeiter(1); return; }
  if (e.code === 'KeyR' && !e.repeat) return umdrehen();
  if (TAST[e.code]) { if (knopf && e.code === 'Space') return; tasten.add(TAST[e.code]); if (!e.ctrlKey && !e.metaKey) e.preventDefault(); }
});
addEventListener('keyup', (e) => tasten.delete(TAST[e.code])); addEventListener('blur', () => tasten.clear());

welt.boden = (p) => sitz ? 0 : bodenHoehe(p.x, p.z, p.y);
const flaeche = $('#szene'), strahl = new THREE.Raycaster(), maus = new THREE.Vector2(); let zieh = null;
const tippe = (x, y) => { if (holo || tafelOffen()) return null; const l = welt.tippbar.filter(({ o }) => { const m = o.matrixWorld.elements; return welt.wo(m[12], m[14]) === welt.wo(sp.p.x, sp.p.z) && Math.hypot(m[12] - sp.p.x, m[14] - sp.p.z) < 9; }); maus.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); strahl.setFromCamera(maus, kamera); const t = strahl.intersectObjects(l.map(({ o }) => o), false)[0]; return t ? l.find(({ o }) => o === t.object) : null; };
const triffPlanet = (x, y) => { if (holo || Math.hypot(sp.p.x, sp.p.z) > 13) return null; maus.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); strahl.setFromCamera(maus, kamera); return strahl.intersectObjects(welt.planeten, true).find((t) => t.object.userData.ort)?.object || null; };
function triff(x, y) { // Karte unter dem Zeiger
  maus.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); strahl.setFromCamera(maus, kamera); let best = null;
  for (const k of holo ? [holo] : welt.karussells) { if (!holo && (!k.g.visible || Math.hypot(k.pos.x - sp.p.x, k.pos.z - sp.p.z) > 9 || welt.wo(k.pos.x, k.pos.z) !== welt.wo(sp.p.x, sp.p.z))) continue; const t = strahl.intersectObjects(k.ring.children, true)[0]; if (t && (!best || t.distance < best.t.distance)) best = { k, t, karte: t.object.userData.karte }; }
  return best;
}
flaeche.addEventListener('contextmenu', (e) => e.preventDefault());
flaeche.addEventListener('pointerdown', (e) => {
  if (!laeuft || zieh && e.pointerType !== 'touch') return; try { flaeche.setPointerCapture(e.pointerId); } catch { /* schon beendet */ }
  const t = triff(e.clientX, e.clientY);
  if (!holo && e.pointerType === 'touch' && !t && stick.id === null && e.clientX < innerWidth * .45 && e.clientY > innerHeight * .45) { stick.id = e.pointerId; stick.sx = e.clientX; stick.sy = e.clientY; return; }
  if (zieh) return; zieh = { planet: t ? null : triffPlanet(e.clientX, e.clientY)?.userData.ort, id: e.pointerId, x: e.clientX, y: e.clientY, weg: 0, k: holo || t?.k || null, karte: t?.karte }; if (zieh.k) zieh.k.griff = true;
});
flaeche.addEventListener('pointermove', (e) => {
  if (e.pointerId === stick.id) { let x = (e.clientX - stick.sx) / 46, y = (e.clientY - stick.sy) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; $('#stick i').style.transform = `translate(${x * 34}px,${y * 34}px)`; return; }
  if (!zieh) { if (e.pointerType === 'mouse' && laeuft) { const t = triff(e.clientX, e.clientY); for (const k of welt.karussells) k.zeig = t?.k === k ? t.karte : null; const pl = t ? null : triffPlanet(e.clientX, e.clientY); for (const m of welt.planeten) { m.userData.zeig = !!pl && pl.parent === m; if (m.userData.zeig) m.userData.halt = .4; } flaeche.style.cursor = t || pl || tippe(e.clientX, e.clientY) ? 'pointer' : ''; } return; }
  if (e.pointerId !== zieh.id) return; const dx = e.clientX - zieh.x, dy = e.clientY - zieh.y; zieh.x = e.clientX; zieh.y = e.clientY; zieh.weg += Math.abs(dx) + Math.abs(dy);
  if (zieh.k) zieh.k.ziehe(dx * (holo ? 3.1 / Math.min(innerWidth, 900) * Math.max(.55, 3.4 / zieh.k.r) : .006));
  else { cam.soll -= dx * .0056; cam.neig = Math.max(welt.offen ? -1.1 : -.3, Math.min(1.2, cam.neig + dy * .004)); cam.frei = 2.5; if (zieh.weg > 60) gedreht = true; }
});
const los = (e) => {
  if (e.pointerId === stick.id) { if (e.type === 'pointerup' && Math.hypot(e.clientX - stick.sx, e.clientY - stick.sy) < 7) tippe(e.clientX, e.clientY)?.auf(); stick.id = null; stick.x = stick.y = 0; $('#stick i').style.transform = ''; } if (zieh?.id !== e.pointerId) return; const z = zieh; zieh = null; if (z.planet && z.weg < 7 && e.type === 'pointerup') return reise(z.planet); if (!z.k) { if (z.weg < 7 && e.type === 'pointerup') tippe(e.clientX, e.clientY)?.auf(); return; } z.k.griff = false;
  if (z.weg < 7 && e.type === 'pointerup' && z.karte) { if (!holo) betrete(z.k, z.karte); else if (z.karte === holo.vorne()) oeffneVorn(); else holo.zu(z.karte); }
};
flaeche.addEventListener('pointerup', los); flaeche.addEventListener('pointercancel', los);
flaeche.addEventListener('wheel', (e) => { e.preventDefault(); if (holo) { if (Math.abs(e.deltaY) > 3 && performance.now() - rad > 130) { rad = performance.now(); schalteWeiter(Math.sign(e.deltaY)); } } else cam.weit = Math.max(2, Math.min(12, cam.weit * (1 + Math.sign(e.deltaY) * .1))); }, { passive: false }); let rad = 0;
const halte = (id, t) => { const k = $(id); k.addEventListener('pointerdown', (e) => { tasten.add(t); k.setPointerCapture?.(e.pointerId); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) k.addEventListener(n, () => tasten.delete(t)); k.addEventListener('contextmenu', (e) => e.preventDefault()); };
halte('#sprung', 'h'); halte('#dl', 'dl'); halte('#dr', 'dr'); for (const [id, w] of [['#dl', 1], ['#dr', -1]]) $(id).addEventListener('click', (e) => { if (!e.detail) cam.soll += w * .6; }); $('#um').addEventListener('click', umdrehen);
$('#aktion').addEventListener('click', () => sitz ? steh() : nah?.auf()); $('#b-karte').addEventListener('click', zeigKarte); $('#b-korb').addEventListener('click', zeigKorb); $('#b-figur').addEventListener('click', () => zeigFigur(ich)); $('#b-bild').addEventListener('click', () => zeigEinstellungen(bildMenue));

/* ---------- Hologramm bedienen ---------- */
let holoVorn = null;
function malGruppen() { const g = $('#holo-gruppen'); g.hidden = holo.gruppen.length < 2; g.innerHTML = ''; holo.gruppen.forEach((x, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x.name; b.setAttribute('aria-pressed', i === holo.nr); b.onclick = () => { holo.waehle(i); holoVorn = null; malGruppen(); g.children[i].focus(); }; g.append(b); }); }
function betrete(k, karte) { schliesse(); steh(); tasten.clear(); holo = k; k.fokus = true; k.zeig = null; k.blick = k.vornB; k.zu(karte || k.vorne()); koerper.classList.add('im-holo'); $('#holo').hidden = false; $('#aktion').hidden = true; holoVorn = null; malGruppen(); }
function verlasse() { if (!holo) return; holo.fokus = false; holo.ziel = null; cam.gier = cam.soll = holo.blick; cam.neig = .16; sp.blick = holo.blick + Math.PI; const wx = holo.pos.x + Math.sin(holo.blick) * (holo.r + 1.1), wz = holo.pos.z + Math.cos(holo.blick) * (holo.r + 1.1); if (!blockiert(wx, wz, .1)) { sp.p.x = wx; sp.p.z = wz; sp.v.set(0, 0, 0); } holo = null; koerper.classList.remove('im-holo'); $('#holo').hidden = true; }
const oeffneVorn = () => holo?.vorne()?.userData.ding.auf(), schalteWeiter = (s) => holo?.weiter(s);
function steh() { if (!sitz) return; sp.p.set(sitz.raus.x, .05, sitz.raus.z); sp.v.set(0, 0, 0); ich.sitzt = 0; sitz = null; koerper.classList.remove('im-sitz'); }
welt.setzen = (s) => { sitz = s; sp.p.set(s.x, 0, s.z); sp.v.set(0, 0, 0); sp.blick = s.blick; ich.sitzt = s.y; cam.soll = cam.gier + diff(s.blick + Math.PI - .35, cam.gier); cam.neig = .34; koerper.classList.add('im-sitz'); $('#aktion').hidden = true; };
welt.oeffne = betrete; $('#h-l').onclick = () => schalteWeiter(-1); $('#h-r').onclick = () => schalteWeiter(1); $('#h-auf').onclick = oeffneVorn; $('#h-zu').onclick = () => { schliesse(); verlasse(); };

let geplant = null;
function reise(o) { schauEnde(); if (atem.an && o !== welt.orte[21]) atem.stopp(); if (welt.orte.indexOf(o) > 8 && !fertigGebaut) { geplant = o; melde('Das Gartenhaus wird noch gebaut …'); return; } torPause = 1.5; verlasse(); ich.lass(); steh(); sp.p.set(o.eingang.x, .3, o.eingang.z); sp.v.set(0, 0, 0); sp.blick = o.blick; cam.gier = cam.soll = o.blick - Math.PI; cam.neig = .13; cam.ist = 2; }
welt.sag = (t) => melde(t); welt.steht = () => [sp.p.x, sp.p.z]; let schauUhr = 0; // kurzer Kameraschwenk, endet beim Loslaufen oder wenn eine Tafel aufgeht
welt.schaue = (p, z, s) => { if (atem.an || sitz || holo) return; welt.fest = { p, z }; schauUhr = s; cam.fahrt = 1.2; }; function schauEnde() { if (!schauUhr) return; schauUhr = 0; welt.fest = null; cam.fahrt = .8; }
setzeKarte({ orte: welt.orte, spieler: () => sp.p, reise, haus: 120 }); welt.reise = reise;
const melde = (t) => { $('#ort').textContent = t; $('#ort').classList.add('da'); clearTimeout(ortUhr); ortUhr = setTimeout(() => $('#ort').classList.remove('da'), 3000); };
/* Zweites Haus in kleinen Schritten nachbauen, damit der Start schnell bleibt */
let fertigGebaut = false, torPause = 0; setTimeout(async () => { for (const s of welt.schritte) { s(); welt.neuOrdnen(); await new Promise((r) => setTimeout(r, 60)); } hoch = welt.hindernisse.filter((h) => h.y1 - h.y0 > 4.4 && !h.r); fertigGebaut = true; if (geplant) reise(geplant); geplant = null; }, 400);

/* ---------- Gruppe, Emojis, Trainer ---------- */
const gruppe = new Gruppe(szene, ich), hin = (p) => { const q = p.figur.gruppe.position, o = welt.orte[Math.max(0, welt.wo(q.x, q.z))]; reise(o); for (let i = 0; i < 8; i++) { const a = i * .785, x = q.x + Math.sin(a) * 1.3, z = q.z + Math.cos(a) * 1.3; if (welt.wo(x, z) === welt.wo(q.x, q.z) && !blockiert(x, z, .1)) { sp.p.set(x, .1, z); sp.blick = a + Math.PI; cam.gier = cam.soll = a; break; } } };
const gruppenTafel = (f) => zeigGruppe(gruppe, ich, hin, f); welt.tu.gruppe = () => gruppenTafel(); ich.beiAenderung = () => gruppe.neu();
gruppe.beiAenderung = (f) => { $('#b-gruppe').textContent = gruppe.zu ? `Gruppe (${gruppe.leute.length + 1})` : 'Gruppe'; welt.gruppenTafel?.(gruppe); if (gruppeOffen() && (gruppe.zu || f)) gruppenTafel(f); else if (f) melde(f); };
const mitmachen = (i) => { schliesse(); steh(); const m = welt.matte; sp.p.set(m.x, .05, m.z); sp.v.set(0, 0, 0); sp.blick = m.blick; cam.gier = cam.soll = m.blick + Math.PI + .45; cam.neig = .2; ich.mach(i); ich.lauf = welt.trainer.lauf; ich.runde = welt.trainer.runde; ich.eile = welt.trainer.eile; };
welt.tu.uebung = (i) => { verlasse(); zeigUebung(i, welt.trainer, mitmachen); };
/* Atemgarten: Figur und Vormacher nebeneinander, die Kamera schaut von vorn */
const atemPlatz = () => { const { mitte: m, vor } = welt.atem, h = kamera.aspect < .8, s = h ? .6 : 1.15; const da = gruppe.leute.filter((p) => p.soll?.[6] >= 20).map((p) => p.soll[0] - m.x), x = [-1, 0, -2, 2, -3, 3].map((k) => k * s).find((k) => !da.some((d) => Math.abs(d - k) < s * .7)) ?? -s; sp.p.set(m.x + x, .03, m.z); // jeder in der Gruppe bekommt einen eigenen Platz
  vor.gruppe.position.x = m.x + s; welt.fest = { p: new THREE.Vector3(m.x, h ? 1.75 : 1.7, m.z + 3.05), z: new THREE.Vector3(m.x, h ? 1.35 : 1.2, m.z) }; };
atem.gruppe = () => !!gruppe.zu;
atem.start = (nr, t0) => { verlasse(); steh(); tasten.clear(); if (welt.orte[21] !== welt.orte[welt.wo(sp.p.x, sp.p.z)]) reise(welt.orte[21]); atemPlatz(); sp.v.set(0, 0, 0); sp.blick = 0; for (const a of [ich, welt.atem.vor]) { a.takt0 = t0; a.mach(nr); } cam.fahrt = 0; };
atem.halt = () => { const { mitte: m, vor } = welt.atem; ich.lass(); vor.takt0 = 0; vor.mach(20 + 1); vor.gruppe.position.x = m.x + 1.15; welt.fest = null; cam.gier = cam.soll = 0; cam.neig = .13; sp.blick = Math.PI; };
const schatz = new Schatzsuche({ szene, welt, ich, gruppe, spieler: () => sp.p, wo: welt.wo }); schatz.sag = melde; gruppe.beiSchatz = (d) => schatz.empfang(d); welt.tu.schatz = () => schatz.zeig(); setzeKarte({ schatz: () => schatz.zeig() });
$('#b-gruppe').addEventListener('click', () => gruppenTafel()); $('#b-frage').addEventListener('click', () => zeigFrage(welt.orte[Math.max(0, welt.wo(sp.p.x, sp.p.z))])); $('#b-emoji').addEventListener('click', () => { const l = $('#emojis'); l.hidden = !l.hidden; $('#b-emoji').setAttribute('aria-expanded', !l.hidden); });
EMOJIS.forEach((x, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x; b.onclick = () => gruppe.rufe('e', i); $('#emojis').append(b); });

/* ---------- Bewegung ---------- */
const BREIT = .3, HOCH = 1.7, STUFE = .42;
const innen = (h, x, z, m) => { const dx = x - h.x, dz = z - h.z; if (h.r) return dx * dx + dz * dz < (h.r + m) * (h.r + m); return Math.abs(dx * h.c - dz * h.s) < h.w + m && Math.abs(dx * h.s + dz * h.c) < h.d + m; };
const blockiert = (x, z, y) => !welt.drauf(x, z) || welt.hindernisse.some((h) => h.y1 > y + STUFE && h.y0 < y + HOCH && innen(h, x, z, BREIT));
const bodenHoehe = (x, z, y) => { let b = 0; for (const h of welt.hindernisse) if (h.y1 <= y + STUFE + .01 && h.y1 > b && innen(h, x, z, .12)) b = h.y1; return b; };
function bewege(dt) {
  let x = (tasten.has('r') ? 1 : 0) - (tasten.has('l') ? 1 : 0) + stick.x, z = (tasten.has('z') ? 1 : 0) - (tasten.has('v') ? 1 : 0) + stick.y; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
  if (sitz) { if (l > .3 || tasten.has('h')) steh(); else x = z = 0; }
  const dreh = (tasten.has('dl') ? 1 : 0) - (tasten.has('dr') ? 1 : 0); if (dreh) { cam.soll += dreh * 2.3 * dt; gedreht = true; }
  cam.frei = Math.max(0, (cam.frei || 0) - dt); if (!zieh) cam.soll -= x * 1.35 * dt * (cam.frei ? .4 : 1); // Kamera folgt beim seitlichen Laufen
  const tempo = tasten.has('s') ? 6.2 : 3.5, s = Math.sin(cam.gier), c = Math.cos(cam.gier), wx = (x * c + z * s) * tempo, wz = (-x * s + z * c) * tempo, k = 1 - Math.exp(-dt * (sp.boden ? 11 : 4)); sp.v.x += (wx - sp.v.x) * k; sp.v.z += (wz - sp.v.z) * k;
  if (tasten.has('h') && sp.boden) { sp.v.y = 4.6; sp.boden = false; } sp.v.y -= 14 * dt;
  if (sitz) { sp.boden = true; sp.v.set(0, 0, 0); return 0; }
  const n = Math.ceil(Math.hypot(sp.v.x, sp.v.z) * dt / .15) || 1;
  for (let i = 0; i < n; i++) { const nx = sp.p.x + sp.v.x * dt / n, nz = sp.p.z + sp.v.z * dt / n; if (!blockiert(nx, nz, sp.p.y)) { sp.p.x = nx; sp.p.z = nz; } else if (!blockiert(nx, sp.p.z, sp.p.y)) sp.p.x = nx; else if (!blockiert(sp.p.x, nz, sp.p.y)) sp.p.z = nz; else { // an Rundungen entlanggleiten
      const w = Math.atan2(sp.v.x, sp.v.z), g = Math.hypot(sp.v.x, sp.v.z) * dt / n * .6; for (const d of [.6, -.6, 1.1, -1.1]) { const gx = sp.p.x + Math.sin(w + d) * g, gz = sp.p.z + Math.cos(w + d) * g; if (!blockiert(gx, gz, sp.p.y)) { sp.p.x = gx; sp.p.z = gz; break; } } } }
  const vor = sp.p.y; sp.p.y += sp.v.y * dt; const b = bodenHoehe(sp.p.x, sp.p.z, vor);
  if (sp.v.y <= 0 && (sp.p.y <= b || sp.boden && sp.p.y - b < STUFE)) { sp.p.y = Math.max(b, vor > b ? vor - dt * 5 : b); sp.v.y = 0; sp.boden = true; } else sp.boden = false;
  const v = Math.hypot(sp.v.x, sp.v.z); if (v > .4) sp.blick += diff(Math.atan2(sp.v.x, sp.v.z), sp.blick) * Math.min(1, dt * 11); return v;
}

/* ---------- Kamera ---------- */
const kopf = new THREE.Vector3(), ri = new THREE.Vector3(), kPos = new THREE.Vector3(), kZiel = new THREE.Vector3(), blickAuf = new THREE.Vector3(); let versatz = 0, vHoch = 0;
function stelleKamera(dt, sofort) {
  cam.gier += (cam.soll - cam.gier) * (sofort ? 1 : 1 - Math.exp(-dt * 11)); const w0 = innerWidth, h0 = innerHeight, hochkant = kamera.aspect < .8, auf = tafelOffen();
  if (holo) {
    const tan = Math.tan(kamera.fov * Math.PI / 360), H = holo.kartenH * 1.22, ab = Math.max(H / (2 * tan * (hochkant ? .40 : .47)), H * .667 / (2 * tan * kamera.aspect * (hochkant ? .62 : .5))), d = holo.r + .6 + ab;
    kPos.set(holo.pos.x + Math.sin(holo.blick) * d, holo.pos.y + holo.hoehe + .42, holo.pos.z + Math.cos(holo.blick) * d); kZiel.set(holo.pos.x, holo.pos.y + holo.hoehe - .05, holo.pos.z);
  } else {
    if (welt.fest) { if (atem.an && cam.anders !== kamera.aspect) { cam.anders = kamera.aspect; atemPlatz(); } kPos.copy(welt.fest.p); kZiel.copy(welt.fest.z); cam.ist = 3; } else { kopf.set(sp.p.x, sp.p.y + (sitz ? 1.15 : 1.5), sp.p.z); const cn = Math.cos(cam.neig); ri.set(Math.sin(cam.gier) * cn, Math.sin(cam.neig), Math.cos(cam.gier) * cn); let w = cam.weit;
    for (let q = .6; q < w; q += .15) if (Math.hypot(kopf.x + ri.x * q, kopf.z + ri.z * q) < 3.7 || kopf.y + ri.y * q > welt.decke(kopf.x + ri.x * q, kopf.z + ri.z * q) || hoch.some((h) => innen(h, kopf.x + ri.x * q, kopf.z + ri.z * q, .3))) { w = Math.max(.6, q - .2); break; } if (ri.y < 0) w = Math.min(w, (kopf.y - .3) / -ri.y);
    cam.ist = w < cam.ist || sofort ? w : cam.ist + (w - cam.ist) * Math.min(1, dt * 4); kPos.copy(kopf).addScaledVector(ri, cam.ist); kZiel.copy(kopf); }
  }
  if (holo || cam.fahrt > 0) { const k = sofort ? 1 : 1 - Math.exp(-dt * 5.5); if (holo) cam.fahrt = .7; else cam.fahrt -= dt; kamera.position.lerp(kPos, k); blickAuf.lerp(kZiel, k); } else { kamera.position.copy(kPos); blickAuf.copy(kZiel); }
  kamera.lookAt(blickAuf); ich.gruppe.visible = !!welt.fest || !holo && cam.ist > .9 && kamera.position.distanceTo(kopf) > .8 || !!holo && false;
  const vx = auf && w0 > 900 ? 255 : 0, vy = holo ? h0 * (hochkant ? .07 : .085) : 0, k = sofort ? 1 : Math.min(1, dt * 7); versatz += (vx - versatz) * k; vHoch += (vy - vHoch) * k;
  if (Math.abs(versatz) > .5 || vHoch > .5) kamera.setViewOffset(w0, h0, versatz, vHoch, w0, h0); else if (kamera.view?.enabled) kamera.clearViewOffset();
}

/* ---------- Umgebung ---------- */
let nah = null, ort = null, ortUhr = 0; const zeiger = new THREE.Mesh(new THREE.OctahedronGeometry(.11, 0).scale(.7, 1.3, .7), new THREE.MeshBasicMaterial({ color: '#ffd98a' })); szene.add(zeiger);
function schau(t) {
  if (sitz) { nah = null; $('#aktion').hidden = tafelOffen(); $('#aktion span').textContent = 'Aufstehen'; zeiger.visible = false; ort = welt.orte[Math.max(0, welt.wo(sp.p.x, sp.p.z))]; return; }
  let best = null, bw = 1; for (const d of welt.dinge) { const q = Math.hypot(d.p.x - sp.p.x, d.p.z - sp.p.z) / d.r; if (q < bw) { bw = q; best = d; } }
  if (best !== nah) { nah = best; } if (nah) $('#aktion span').textContent = nah.name; $('#aktion').hidden = !nah || tafelOffen() || !!holo;
  zeiger.visible = !!nah && !holo && !atem.an; if (nah) { zeiger.position.set(sp.p.x, sp.p.y + 2 + Math.sin(t * 3) * .04, sp.p.z); zeiger.rotation.y = t * 2; }
  const o = welt.orte[welt.wo(sp.p.x, sp.p.z)] || null;
  if (o !== ort) { ort = o; if (!o) $('#ort').classList.remove('da'); else { o.beim?.(); $('#ort').textContent = o.name; $('#ort').classList.add('da'); clearTimeout(ortUhr); ortUhr = setTimeout(() => $('#ort').classList.remove('da'), 2200); } }
}

/* ---------- Schleife ---------- */
let alt = 0, zeit = 0, mess = 0, bilder = 0, holoUhr = 0;
function schritt(dt) {
  zeit += dt; const v = laeuft && !holo ? bewege(dt) : 0; if (atem.an && v > .8) atem.stopp(); if (schauUhr && ((schauUhr -= dt) <= 0 || v > .8 || sitz || tafelOffen())) { schauUhr = 1; schauEnde(); } ich.gruppe.position.copy(sp.p); ich.gruppe.rotation.y = sp.blick; ich.abstand = cam.ist; gruppe.auge = kamera.position; ich.bewege(dt, v, !sp.boden); for (const a of welt.leute) if (a.gruppe.visible) a.bewege(dt, 0, false); gruppe.bild(dt, sp, v, (p) => Math.abs(p.x - kamera.position.x) < 60 && Math.abs(p.z - kamera.position.z) < 60); if (welt.trainer) zaehle(welt.trainer);
  torPause = Math.max(0, torPause - dt); if (laeuft && !holo && !sitz && !torPause) for (const t of welt.tore) if (Math.hypot(t.x - sp.p.x, t.z - sp.p.z) < .62) { reise(welt.orte[t.ziel]); if (torPause === 0) torPause = 3; break; }
  schatz.bild(zeit); if (laeuft) { schau(zeit); stelleKamera(dt); } else { const h = innerWidth < 640; kamera.position.set(sp.p.x + (h ? .3 : .9), 1.55, sp.p.z + (h ? 4.4 : 2.9)); kamera.lookAt(sp.p.x - (h ? 0 : .1), h ? .3 : 1.18, sp.p.z); kamera.setViewOffset(innerWidth, innerHeight, h ? 0 : -Math.min(260, innerWidth * .19), 0, innerWidth, innerHeight); zeiger.visible = false; }
  kamera.updateMatrixWorld(); welt.sicht(kamera.position.x, kamera.position.z); for (const f of welt.laufend) f(zeit, dt, kamera.position); for (const k of welt.karussells) { k.bild(zeit, dt, sp.p.x, sp.p.z, Math.hypot(k.pos.x - kamera.position.x, k.pos.z - kamera.position.z)); if (holo && holo !== k) k.g.visible = false; }
  if (holo) { const m = holo.vorne(); if (m !== holoVorn && (holoUhr -= dt) <= 0) { holoVorn = m; holoUhr = .08; $('#holo-text b').textContent = m.userData.ding.titel; $('#holo-text small').textContent = m.userData.ding.unter || ''; } }
  if (holo) { ortLicht.position.copy(kamera.position); ortLicht.position.y += 1.6; ortLicht.color.set('#fff3dc'); } else if (ort) { const m = ort.mitte; ortLicht.position.set(ort.x, m ? 3 : 2.3, ort.z); ortLicht.color.set('#ffdcb4'); } ortLicht.intensity += ((!ort ? 0 : holo ? 9 : ort.mitte ? 24 : 8) * (ort?.name === 'Kaminzimmer' ? 1 + .12 * Math.sin(zeit * 9) * Math.sin(zeit * 5.3) : 1) - ortLicht.intensity) * Math.min(1, dt * 6);
  const raster = 2; licht.target.position.set(Math.round(sp.p.x / raster) * raster, 0, Math.round(sp.p.z / raster) * raster); licht.position.copy(licht.target.position).add(LICHTWEG);
  ich.schatten.position.y = .026 + welt.boden(sp.p) - sp.p.y; komponist ? komponist.render(dt) : renderer.render(szene, kamera);
}
function schleife(t) {
  if (welt.pause) { if (t - alt > 1000) { alt = t; tasten.clear(); gruppe.bild(.05, sp, 0, () => false); } bilder = mess = 0; return; } // Vollansicht offen: Grafikkarte frei, Gruppe bleibt verbunden
  const roh = (t - alt) / 1000; if (tafelOffen() && !holo && roh < .03) return; // beim Lesen reicht die halbe Bildrate
  alt = t; schritt(Math.min(.05, Math.max(.001, roh))); if (!laeuft || tafelOffen() || roh > .5) { bilder = mess = 0; return; }
  bilder++; mess += roh; if (mess < 2) return; fps = bilder / mess; bilder = mess = 0;
  if (wahl === 'auto' && fps < 48) { if (dichte > .72) { dichte = Math.max(.7, dichte * Math.max(.8, Math.sqrt(fps / 56))); groesse(); } else { const i = STUFEN.indexOf(stufe); if (i > 0) { const d = dichte; setzeStufe(STUFEN[i - 1].id); dichte = d; groesse(); } } }
}
waehleBild(wahl); figurWahl($('#figur'), ich); nameFeld($('#name'), ich); ich.winkt = true; renderer.setAnimationLoop(schleife);
const knopf = $('#los'); knopf.disabled = false; knopf.textContent = 'Welt betreten';
knopf.addEventListener('click', () => { laeuft = true; ich.winkt = false; sp.blick = Math.PI; koerper.classList.remove('im-start'); kamera.clearViewOffset(); stelleKamera(0, true); knopf.blur(); setTimeout(() => { if (!gedreht) { $('#ort').textContent = touch() ? 'Rechts wischen zum Umsehen' : 'Umsehen mit ← → oder Maus ziehen'; $('#ort').classList.add('da'); clearTimeout(ortUhr); ortUhr = setTimeout(() => $('#ort').classList.remove('da'), 4000); } }, 2600); });

if (import.meta.env.DEV) window.__welt = { atem, gruppe, schatz, ich, mitmachen, get gebaut() { return fertigGebaut; }, kamera,  sp, cam, get fest() { return welt.fest; }, welt, reise, tasten, renderer, blockiert, betrete, verlasse, setzeStufe, waehleBild, karte, weiter: (s) => { for (let i = 0; i < s * 30; i++) schritt(1 / 30); return [sp.p.x, sp.p.y, sp.p.z].map((n) => +n.toFixed(2)); }, get nah() { return nah?.name; }, get holo() { return holo; }, get fps() { return fps; }, get stufe() { return [stufe.id, dichte]; }, set dichte(d) { dichte = d; groesse(); } };

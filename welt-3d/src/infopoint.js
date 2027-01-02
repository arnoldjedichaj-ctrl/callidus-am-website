// Infopoint in jedem Bereich: derselbe Assistent wie auf der Webseite (Cloud Function askCallidus), mit demselben Tageslimit je Browser.
import * as THREE from 'three';
import { leinwand, SERIF, SANS } from './bau.js';
import { zeig, tafelOffen, e, SEITE } from './inhalte.js';
import { ORTE as STERNE } from './schatz.js';

/* ---------- Die Säule ---------- */
// Plätze im Raum, der erste freie gewinnt. Räume: Tür bei +z. Hallen: zwischen Eingang und Mitte. Nebenräume: dort beginnt man weiter innen.
const RAUM = [[-2.5, 4.7], [2.5, 4.7], [-2.3, 3.6], [2.3, 3.6], [-3.4, 3.3], [3.4, 3.3], [-3.6, 4.6], [3.6, 4.6], [-4.4, 2.6], [4.4, 2.6]], HALLE = [[2.2, 8.4], [-2.2, 8.4], [2.9, 7.6], [-2.9, 7.6], [3.6, 7], [-3.6, 7]], NEBENAN = [[-2.9, 1.9], [2.9, 1.9], [-3.5, 1.2], [3.5, 1.2], [-4.2, .6], [4.2, .6], ...RAUM];
let schild = null; const platte = new THREE.CircleGeometry(.34, 40), material = () => (schild ||= new THREE.MeshBasicMaterial({ map: leinwand(256, 256, (g) => {
  g.fillStyle = '#6a7049'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#f4c56a'; g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 117, 0, 7); g.stroke(); g.fillStyle = '#f5f7e9'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 150px ${SERIF}`; g.fillText('i', 128, 112); g.font = `700 30px ${SANS}`; g.fillText('Frag mich', 128, 206); }) }));
export function infopoint(b, r, ort, plaetze = ort.mitte ? HALLE : ort.neben ? NEBENAN : RAUM) {
  const frei = ([x, z]) => { const p = r.welt(x, 0, z), weg = (q, d) => Math.hypot(q.x - p.x, q.z - p.z) > d;
    return b.hindernisse.every((h) => { const dx = p.x - h.x, dz = p.z - h.z; return h.r ? Math.hypot(dx, dz) > h.r + .85 : Math.abs(dx * h.c - dz * h.s) > h.w + .85 || Math.abs(dx * h.s + dz * h.c) > h.d + .85; }) && b.dinge.every((d) => weg(d.p, 1.25)) && b.tore.every((t) => weg(t, 2)) && b.karussells.every((k) => weg(k.pos, k.r + .5)) && STERNE.flat().every(([X, Z]) => weg({ x: X, z: Z }, 1)); };
  const [x, z] = plaetze.find(frei) || plaetze[0], a = -Math.sign(x) * .42, s = Math.sin(a), c = Math.cos(a); if (!plaetze.some(frei)) console.warn('Infopoint ohne freien Platz:', ort.name); ort.info = [x, z];
  r.fleck(x, z, .5); r.zylinder('holz:#78563c', .25, .3, .07, x, 0, z, 32); r.zylinder('gold', .262, .262, .018, x, .07, z, 32); r.zylinder('holz:#97704f', .045, .07, 1.05, x, .08, z, 18); r.rund(.3, 1.8, x, 0, z);
  r.form('gold', new THREE.TorusGeometry(.35, .028, 10, 48), x, 1.45, z, 0, a); r.form('holz:#8c6848', new THREE.CylinderGeometry(.35, .35, .04, 40).rotateX(Math.PI / 2), x, 1.45, z, 0, a);
  const auf = () => zeigFrage(ort); for (const k of [1, -1]) b.tippbar.push({ auf, o: r.haenge(new THREE.Mesh(platte, material()), x + s * .026 * k, 1.45, z + c * .026 * k, a + (k < 0 ? Math.PI : 0)) }); // von beiden Seiten lesbar
  for (const k of [-1, 1]) r.form('blatt:#8fb35c', new THREE.SphereGeometry(.11, 12, 8).scale(.5, .16, 1).translate(0, 0, .1), x, 1.83, z, -.55, a + k * Math.PI / 2); r.zylinder('#5f8a48', .012, .014, .07, x, 1.79, z, 8); // zwei Blätter wie beim Keimling
  r.lampe(x, 1.5, z + .7, .5, '#ffe6b0', 0); r.ding(x, 1.3, z, 'Infopoint: Fragen stellen', auf, 1.55);
}

/* ---------- Das Gespräch ---------- */
// Nur Fragen, zu denen die Wissensbasis (functions/data/callidus-knowledge.json) wirklich etwas hergibt
const FRAGEN = {
  'Sternenhalle': ['Was ist der Gesundheits-Kompass?', 'Was sind die VALUS?'],
  'Bücherei': ['Welche Ratgeber-Bücher gibt es?', 'Gibt es ein Buch über Ballaststoffe?'],
  'Wissensgarten': ['Wofür braucht der Körper Magnesium?', 'Was macht Omega-3 im Körper?'],
  'Laden': ['Wofür braucht der Körper Magnesium?', 'Wofür steht Kurkuma?'],
  'Klanggarten': ['Was hilft mir beim Abschalten?', 'Wie komme ich im Alltag zur Ruhe?'],
  'Kaminzimmer': ['Wie arbeitet callidus mit Quellen?', 'Was ist der Gesundheits-Kompass?'],
  'Apps & Spiele': ['Was kann die App NEXUS?', 'Was sind die VALUS?'],
  'Kurskino': ['Was lerne ich im Stress-Reset-Kurs?', 'Was hilft schnell bei Stress?'],
  'Kinderhaus': ['Worum geht es in Callis Gesundheits-Kompass?'],
  'Gartenhaus': ['Wie komme ich im Alltag zur Ruhe?', 'Was ist der Gesundheits-Kompass?'],
  'Körper & Ernährung': ['Was ist gut für den Darm?', 'Wie viel Protein brauche ich?'],
  'Sport & Energie': ['Hilft Sport gegen Stress?', 'Gibt es ein Buch über Krafttraining?'],
  'Geist & Seele': ['Was hilft gegen Grübeln?', 'Was bringt ein digitaler Detox?'],
  'Zukunft der Gesundheit': ['Was ist NMN?', 'Was sind Organoide?'],
  'Küche': ['Gibt es ein Buch über Ballaststoffe?', 'Gibt es ein Buch über Zucker?'],
  'Trainingsraum': ['Hilft Sport gegen Stress?', 'Was bringt Kreatin?'],
  'Treffpunkt': ['Was hilft schnell bei Stress?', 'Welche Ratgeber-Bücher gibt es?'],
  'Mein Portal': ['Was sind die VALUS?', 'Was kann die App NEXUS?'],
  'Globusraum': ['Was passiert beim Eisbaden im Körper?', 'Wie wirkt Tageslicht auf den Schlaf?'],
  'Körperraum': ['Was macht Magnesium in den Muskeln?', 'Was ist gut für den Darm?'],
  'Sternwarte': ['Wie wirkt Tageslicht auf den Schlaf?', 'Was ist Melatonin?'],
  'Atemgarten': ['Welche Atemtechnik beruhigt?', 'Welche Atemtechnik macht wach?'],
  'Gewächshaus': ['Was ist Spirulina?', 'Wofür steht Kurkuma?'],
};
const $ = (s) => document.querySelector(s), verlauf = [], MERK = 'callidus-assistant-session'; let wartet = false, hier = null, kennung = '';
function sitzung() { if (kennung) return kennung; try { kennung = localStorage.getItem(MERK) || ''; } catch { /* privat */ } if (!kennung) { kennung = crypto.randomUUID?.() || `s-${Date.now()}-${Math.random().toString(36).slice(2)}`; try { localStorage.setItem(MERK, kennung); } catch { /* privat */ } } return kennung; }
async function frage(text) {
  text = text.trim().slice(0, 700); if (wartet || text.length < 3) return; const bisher = verlauf.slice(-6).map(({ role, text: t }) => ({ role, text: t })); verlauf.push({ role: 'user', text }); wartet = true; zeigFrage();
  try {
    const a = await fetch(`https://us-central1-${import.meta.env.PUBLIC_FIREBASE_PROJECT_ID}.cloudfunctions.net/askCallidus`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: { message: text, history: bisher, pagePath: '/welt/', sessionId: sitzung() } }), signal: AbortSignal.timeout(50000) }), d = await a.json(), x = d.result;
    if (!x?.answer) throw Object.assign(new Error(d.error?.message || ''), { grenze: d.error?.status === 'RESOURCE_EXHAUSTED' });
    verlauf.push({ role: 'assistant', text: x.answer, quellen: (x.sources || []).filter((q) => /^(\/(?!\/)|https?:\/\/)/.test(q.url || '')).slice(0, 5), warnung: x.safetyNotice || '' });
  } catch (f) { verlauf.push({ role: 'assistant', text: f.grenze ? f.message : 'Der Assistent ist gerade nicht erreichbar. Bitte versuche es gleich noch einmal.', fehler: true }); }
  wartet = false; if (tafelOffen() && $('#inhalt [data-tafel="frage"]')) zeigFrage();
}
export function zeigFrage(ort = hier) {
  hier = ort; const entwurf = $('#frage-text')?.value || '', quelle = (q) => `<li><a href="${e(q.url[0] === '/' ? SEITE + q.url : q.url)}" target="_blank" rel="noopener">${e(q.title || q.url)}</a></li>`;
  zeig(`<div data-tafel="frage"></div><p class="art">Infopoint · ${e(ort.name)}</p><h2>Was möchtest du wissen?</h2><p>${ort.was ? `Hier findest du: ${e(ort.was)}. ` : ''}Frag mich nach Themen, Büchern und Angeboten von callidus.</p>
    <div class="gespraech" aria-live="polite">${verlauf.map((v) => `<div class="blase ${v.role === 'user' ? 'ich' : ''}">${e(v.text).split(/\n+/).map((t) => `<p>${t}</p>`).join('')}${v.quellen?.length ? `<details><summary>Quellen und mehr dazu</summary><ul>${v.quellen.map(quelle).join('')}</ul></details>` : ''}${v.warnung ? `<p class="klein">${e(v.warnung)}</p>` : ''}</div>`).join('')}${wartet ? '<div class="blase"><p>Ich suche in den Inhalten von callidus …</p></div>' : ''}</div>
    ${wartet ? '' : `<div class="reihe saetze">${(FRAGEN[ort.name] || FRAGEN.Sternenhalle).filter((f) => !verlauf.some((v) => v.text === f)).map((f) => `<button type="button" class="form" data-tu="vorschlag" data-wert="${e(f)}">${e(f)}</button>`).join('')}</div>`}
    <form><label class="feld">Deine Frage<textarea id="frage-text" name="frage" rows="2" maxlength="700" placeholder="Zum Beispiel: Was hilft mir beim Abschalten?" required></textarea></label><button class="knopf" ${wartet ? 'disabled' : ''}>${wartet ? 'Antwort kommt …' : 'Fragen'}</button></form>
    <p class="klein">Die Antworten schreibt eine KI, sie kann sich irren. Keine Diagnose. Deine Frage wird an Firebase und Gemini von Google übertragen, schreib deshalb nichts Persönliches hinein. In einer Gruppe sehen die anderen deine Fragen nicht. <a href="${SEITE}/datenschutz/" target="_blank" rel="noopener">Datenschutz</a></p>`,
  { vorschlag: frage, sende: (f) => { const t = f.elements.frage.value; f.elements.frage.value = ''; frage(t); } });
  const feld = $('#frage-text'); feld.value = entwurf; feld.onkeydown = (ev) => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); feld.form.requestSubmit(); } };
  const l = document.querySelectorAll('.gespraech .blase'), neu = l[l.length - (wartet || l.length < 2 ? 1 : 2)]; if (neu) $('#inhalt').scrollTop = neu.offsetTop - 62; // die letzte Frage nach oben, damit die Antwort von vorn zu lesen ist
}

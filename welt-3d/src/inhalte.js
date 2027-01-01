// Inhalte der Webseite als Tafeln in der Welt. Quelle sind dieselben Datendateien wie bei der echten Seite.
import { books, rubriken, series } from '../../src/data/books.js';
import { allArticles } from '../../src/data/all-articles.js';
import struktur from '../../src/data/site-structure.json';
import karten from '../../src/data/supplement-cards.json';
import sitzungen from '../../src/data/audio-sessions.json';
import kompass from '../../src/data/health-compass.json';
import faq from '../../src/data/faq.json';
import kurs from '../../functions/data/stress-reset-course.json';
import { AUSWAHL, NAMEN, DOTS, DOTFARBEN, istDot, merkeFigur, merkeName } from './avatar.js';
import { nameRein } from './gruppen-daten.js';

export const SEITE = 'https://www.callidus-am.de';
export const wissen = karten;
export const audios = sitzungen.filter((a) => a.status === 'published');
export const kategorien = struktur.categories.map((k) => ({ ...k, artikel: allArticles.filter((a) => a.category === k.slug) })).filter((k) => k.artikel.length);
const rubrikVon = (b) => b.rubrik || series[b.series]?.rubrik || 'sonstiges';
export const regale = rubriken.filter((r) => r.key !== 'kinder').map((r) => ({ ...r, buecher: books.filter((b) => b.lang === 'de' && b.group !== 'kinder' && rubrikVon(b) === r.key).sort((a, b) => (a.series || 'zz').localeCompare(b.series || 'zz') || (a.band || 0) - (b.band || 0)) }));
export const englisch = books.filter((b) => b.lang === 'en');
const calli = books.find((b) => b.id === 'callis-gesundheits-kompass');
export const kinderBaende = [1, 2, 3, 4, 5, 6].map((n) => ({ ...calli, band: n, title: `Callis Gesundheits-Kompass, Band ${n}`, subtitle: '', cover: `/assets/kinderbuch/cover-band${n}.jpg`, status: 'Erhältlich' }));

// Stand: src/pages/unsere-produkte.astro
export const produkte = [
  { key: 'magnesium', name: '4-fach Magnesium Komplex', cent: 1999, grund: '21,82 €/100 g · 91,6 g', bild: '/assets/produkte/kante-magnesium.webp', text: 'Vier Magnesiumverbindungen in einer Tablette: Bisglycinat, Citrat, Malat und Taurat. 200 mg Magnesium pro Tablette, 60 vegane Tabletten.', verzehr: 'Täglich 1 Tablette mit 250 ml Wasser einnehmen.', lab: 'https://cdn.shopify.com/s/files/1/1080/3281/9525/files/callidus-laborbericht-magnesium-komplex.pdf' },
  { key: 'curcuma', name: 'Curcuma + Piperin', cent: 1999, grund: '44,72 €/100 g · 44,7 g', bild: '/assets/produkte/kante-curcuma.webp', text: 'Pulver aus der Curcuma-Wurzel mit einem Extrakt aus schwarzem Pfeffer. 600 mg Curcuma-Pulver pro Kapsel, 60 vegane Kapseln.', verzehr: 'Täglich 1 Kapsel mit 250 ml Wasser einnehmen.', hinweis: 'Nicht für Schwangere und Stillende. Bei Leber- oder Gallenerkrankungen und bei Einnahme von Medikamenten vorher ärztlichen Rat einholen.', lab: 'https://cdn.shopify.com/s/files/1/1080/3281/9525/files/callidus-laborbericht-curcuma-piperin.pdf' },
  { key: 'd3k2', name: 'Vitamin D3 + K2 Tropfen', cent: 1699, grund: '33,98 €/100 ml · 50 ml', bild: '/assets/produkte/kante-d3k2.webp', text: 'Vitamin D3, kombiniert mit Vitamin K2 als MK-7, gelöst in MCT-Öl aus Kokosöl. 1.000 I.E. Vitamin D3 pro Tropfen, 50 ml.', verzehr: 'Täglich 1 Tropfen einnehmen.', hinweis: 'Bei Einnahme von Gerinnungshemmern vorher ärztlichen Rat einholen.', lab: '/assets/laborberichte/vitamin-d3-k2-A0206BODDK.pdf' },
];
export const apps = [
  { name: 'NEXUS', logo: '/handbuch/assets/app_icon_nexus.png', farbe: '#72f2b4', art: 'KI-Ernährungstracker & Fitness-Coach', preis: '6,99 € im Monat oder 69,99 € im Jahr', frei: 'Basis-Tracking, Chat, Wochenplan', punkte: ['Foto-Analyse (Mahlzeiten & Kalorien)', 'KI-Koch & Rezeptgenerator', '4-Perspektiven-Expertenrat', 'PDF-Gesundheitsberichte', 'Erweiterte Trend-Analysen'], play: 'de.callidus.app' },
  { name: 'MOMUS', logo: '/handbuch/assets/logo_momus.png', farbe: '#b9a6ff', art: 'Energie & Digital Wellness', preis: '3,99 € im Monat oder 29,99 € im Jahr', frei: '5 Gehirnspiele, Energie-Cockpit, Crisis AI', punkte: ['8 Premium Brain Games', 'KI-Energie- & Leak-Analyse', 'Phoenix-Vollversion & Energy Lab', 'Dokument-KI & Food-KI', 'Vollständige Bibliothek & Text-to-Speech'], play: 'de.callidusam.momus' },
  { name: 'KAIROS', logo: '/handbuch/assets/logo_kairos.png', farbe: '#f4c56a', art: 'Bundle: NEXUS + MOMUS + KAIROS in einem Abo', preis: '9,99 € im Monat oder 99,99 € im Jahr', frei: '', punkte: ['Alles aus NEXUS & MOMUS Premium', 'Voice-First KI', 'Council of Integration mit 7 KI-Rollen', 'NEXUS & MOMUS als KI-Kontext', 'Langzeitgedächtnis & Erinnerungen'], play: 'de.callidusam.kairos' },
];

/* ---------- Tafel ---------- */
const $ = (s) => document.querySelector(s);
export const e = (s) => String(s ?? '').replace(/[&<>"]/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));
const url = (p) => (/^https?:/.test(p) ? p : SEITE + p);
export const raus = (p, text, leise) => `<a class="knopf ${leise ? 'leise' : ''}" href="${e(url(p))}" target="_blank" rel="noopener">${e(text)}</a>`;
const euro = (c) => (c / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
export const ul = (l) => `<ul>${l.map((x) => `<li>${e(x)}</li>`).join('')}</ul>`;
export const titelVon = (a) => a.title.replace(' | callidus A&M', '');

let griffe = {};
export const tafelOffen = () => !$('#tafel').hidden;
export function zeig(html, h = {}) {
  griffe = h; $('#inhalt').innerHTML = html;
  const t = $('#inhalt').querySelector('h2'); if (t) t.id = 'tafel-titel';
  $('#tafel').hidden = false; document.body.classList.add('mit-tafel'); $('#inhalt').scrollTop = 0; $('#inhalt').focus({ preventScroll: true });
}
export function schliesse() { $('#tafel').hidden = true; document.body.classList.remove('mit-tafel'); griffe = {}; document.activeElement?.blur(); }
$('#zu').addEventListener('click', schliesse);
$('#inhalt').addEventListener('click', (ev) => {
  const k = ev.target.closest('[data-tu]'); if (k) griffe[k.dataset.tu]?.(k.dataset.wert, k);
});
$('#inhalt').addEventListener('submit', (ev) => { ev.preventDefault(); griffe.sende?.(ev.target, ev.submitter?.value); });
$('#inhalt').addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.matches('g[data-tu]')) griffe[ev.target.dataset.tu]?.(ev.target.dataset.wert); });

/* ---------- Bücher und Artikel ---------- */
export function zeigBuch(b) {
  const r = series[b.series];
  zeig(`<p class="art">${e(b.status)}</p><h2>${e(b.title)}</h2>${b.subtitle ? `<p>${e(b.subtitle)}</p>` : ''}
    <img class="cover" src="${e(b.cover)}" alt="Cover: ${e(b.title)}">
    <p>${e(b.teaser)}</p>${r ? `<h3>${e(r.title)}</h3><p>${e(r.teaser)}</p>` : ''}
    <div class="taten">${raus(b.href, 'Zur Buchseite')}${b.download ? raus(b.download.href, 'Vordrucke (PDF)', true) : ''}</div>`);
}
function block(b) {
  switch (b.type) {
    case 'answer': return `<p class="kurz">${e(b.text)}</p>`;
    case 'heading': return `<h3>${e(b.text)}</h3>`;
    case 'paragraph': return `<p>${e(b.text)}</p>`;
    case 'list': return ul(b.items);
    case 'table': return `<div class="rolle"><table>${b.caption ? `<caption class="klein">${e(b.caption)}</caption>` : ''}<tr>${(b.head || []).map((x) => `<th>${e(x)}</th>`).join('')}</tr>${b.rows.map((z) => `<tr>${z.map((x) => `<td>${e(x)}</td>`).join('')}</tr>`).join('')}</table></div>`;
    case 'links': return `<h3>${e(b.label)}</h3><ul class="liste">${b.items.map((x) => `<li><button type="button" data-tu="pfad" data-wert="${e(x.href)}">${e(x.title)}<small>${e(x.note)}</small></button></li>`).join('')}</ul>`;
    case 'cta': return `<p class="klein">${e(b.note)}</p><div class="taten">${raus(b.href, b.label, true)}</div>`;
    default: return '';
  }
}
export function zeigArtikel(a, zurueck) {
  const satire = a.app === 'momus';
  zeig(`<p class="art">${satire ? 'MOMUS · Satire' : 'Ratgeber'}</p><h2>${e(titelVon(a))}</h2>
    ${satire ? '<p class="hinweis"><b>Satire:</b> Dieser Beitrag stammt aus der MOMUS-App und ist bewusst überspitzt. Er ist keine Gesundheitsempfehlung, oft ist das Gegenteil gemeint.</p>' : ''}
    ${a.image ? `<img class="bild" src="${e(a.image)}" alt="">` : ''}${(a.blocks || []).map(block).join('')}
    <div class="taten">${zurueck ? '<button type="button" class="knopf" data-tu="zurueck">Zurück zum Lesetisch</button>' : ''}${raus(a.path, 'Mit Quellen auf der Webseite', true)}</div>`,
  { zurueck, pfad: oeffnePfad });
}
export function oeffnePfad(p) {
  const a = allArticles.find((x) => x.path === p);
  if (a) zeigArtikel(a); else window.open(url(p), '_blank', 'noopener');
}
export function zeigKategorie(k) {
  const sortiert = [...k.artikel].sort((a, b) => (a.app === 'momus') - (b.app === 'momus'));
  zeig(`<p class="art">Lesetisch</p><h2>${e(k.title)}</h2><p>${e(k.description)}</p>
    <ul class="liste">${sortiert.map((a) => `<li><button type="button" data-tu="lies" data-wert="${e(a.slug)}">${e(titelVon(a))}<small>${a.app === 'momus' ? 'MOMUS · Satire' : e(a.description)}</small></button></li>`).join('')}</ul>`,
  { lies: (s) => zeigArtikel(k.artikel.find((a) => a.slug === s), () => zeigKategorie(k)) });
}

/* ---------- Wissensgarten ---------- */
export function zeigWissen(k) {
  zeig(`<p class="art">${e(k.category)}</p><h2>${e(k.name)}</h2><p>${e(k.subtitle)}</p><p class="kurz">${e(k.summary)}</p>
    ${k.wirkung?.length ? `<h3>Wirkung</h3>${ul(k.wirkung)}` : ''}
    ${k.dosierung ? `<h3>Dosierung</h3><p>${e(k.dosierung)}</p>` : ''}
    ${k.beste_form ? `<h3>Form</h3><p>${e(k.beste_form)}</p>` : ''}
    ${k.kontraindikationen?.length ? `<h3>Vorsicht</h3>${ul(k.kontraindikationen)}` : ''}
    ${k.wissenschaft ? `<h3>Was die Forschung sagt</h3><p>${e(k.wissenschaft)}</p>` : ''}
    <p class="klein">Allgemeine Information, kein Ersatz für ärztlichen Rat.</p>
    <div class="taten">${raus('/wissenskarten/', 'Alle Wissenskarten', true)}</div>`);
}

/* ---------- Klanggarten ---------- */
const spieler = new Audio(); spieler.preload = 'none';
export const klang = { spieler, aktuell: null };
const klangName = (a) => a.cardTitle || a.shortTitle || a.title;
export { klangName };
let pegelDaten = null, analyse = null, tonwerk = null;
export function pegel() { if (!analyse || spieler.paused) return null; analyse.getByteFrequencyData(pegelDaten); return pegelDaten; }
function schalte(a) {
  if (!tonwerk) try { tonwerk = new AudioContext(); analyse = tonwerk.createAnalyser(); analyse.fftSize = 256; pegelDaten = new Uint8Array(128); tonwerk.createMediaElementSource(spieler).connect(analyse); analyse.connect(tonwerk.destination); } catch { analyse = null; }
  tonwerk?.resume();
  if (klang.aktuell !== a) { klang.aktuell = a; spieler.src = a.path; }
  spieler.paused ? spieler.play().catch(() => {}) : spieler.pause();
}
function klangStand() {
  const a = klang.aktuell, k = $('#ton'), an = !spieler.paused;
  k.hidden = !a; if (a) { k.textContent = `${an ? '❚❚' : '▶'} ${klangName(a)}`; k.setAttribute('aria-label', `${klangName(a)} ${an ? 'pausieren' : 'abspielen'}`); }
  const t = $('#inhalt [data-tu=spiel]'); if (t) t.textContent = an && t.dataset.wert === a?.id ? 'Pause' : 'Anhören';
}
for (const ev of ['play', 'pause', 'ended']) spieler.addEventListener(ev, klangStand);
$('#ton').addEventListener('click', () => klang.aktuell && schalte(klang.aktuell));
export function zeigKlang(a) {
  zeig(`<p class="art">${e(a.duration)} Minuten</p><h2>${e(a.title)}</h2><p>${e(a.summary)}</p>
    <div class="taten"><button type="button" class="knopf" data-tu="spiel" data-wert="${e(a.id)}">Anhören</button></div>
    <p class="klein">Läuft weiter, wenn du durch die Welt gehst. Nicht beim Autofahren hören.</p>
    ${a.bestFor?.length ? `<h3>Passt für</h3>${ul(a.bestFor)}` : ''}${a.outcomes?.length ? `<h3>Worum es geht</h3>${ul(a.outcomes)}` : ''}
    ${a.production?.voice ? `<p class="klein">${e(a.production.voice)}${a.production.musicTitle ? ` · Musik: ${e(a.production.musicTitle)}${a.production.musicCreator ? `, ${e(a.production.musicCreator)}` : ''}` : ''}</p>` : ''}
    <div class="taten">${raus('/audio/', 'Audio-Seite öffnen', true)}</div>`, { spiel: () => schalte(a) });
  klangStand();
}

/* ---------- Laden ---------- */
const korb = {};
const anzahl = () => Object.values(korb).reduce((a, b) => a + b, 0);
function korbStand() { $('#korb-zahl').textContent = anzahl(); }
export function zeigProdukt(p) {
  zeig(`<p class="art">callidus A&amp;M Eigenmarke</p><h2>${e(p.name)}</h2><img class="bild" style="object-fit:contain;background:#fff" src="${p.bild}" alt="${e(p.name)}">
    <p>${e(p.text)}</p><p>${e(p.verzehr)}</p>${p.hinweis ? `<p class="hinweis">${e(p.hinweis)}</p>` : ''}<p class="preis">${euro(p.cent)}</p><p class="klein">${e(p.grund)} · zzgl. Versand · keine Umsatzsteuer nach § 19 UStG</p>
    <div class="taten"><button type="button" class="knopf" data-tu="rein">Auf die Merkliste</button>${raus(p.lab, 'Laborbericht', true)}</div>
    <p class="klein">Nahrungsergänzungsmittel ersetzen keine ausgewogene Ernährung und gesunde Lebensweise. Die empfohlene tägliche Verzehrmenge nicht überschreiten. Außerhalb der Reichweite von kleinen Kindern aufbewahren.</p>`,
  { rein: () => { korb[p.key] = (korb[p.key] || 0) + 1; korbStand(); zeigKorb(); } });
}
export function zeigKorb() {
  const l = produkte.filter((p) => korb[p.key]);
  if (!l.length) return zeig('<h2>Deine Merkliste ist leer</h2><p>Im Laden stehen drei Produkte. Geh hin und schau sie dir an, oder spring über die Karte direkt dorthin.</p>');
  const s = l.reduce((a, p) => a + p.cent * korb[p.key], 0), v = s >= 3500 ? 0 : 390;
  zeig(`<h2>Deine Merkliste</h2>${l.map((p) => `<div class="posten"><b>${e(p.name)}</b><span class="menge"><button type="button" data-tu="weg" data-wert="${p.key}" aria-label="Eins weniger">−</button>${korb[p.key]}<button type="button" data-tu="mehr" data-wert="${p.key}" aria-label="Eins mehr">+</button></span><span>${euro(p.cent * korb[p.key])}</span></div>`).join('')}
    <div class="posten"><span>Versand</span><span></span><span>${v ? euro(v) : 'kostenlos'}</span></div><div class="summe"><span>Gesamt</span><span>${euro(s + v)}</span></div>
    <p class="hinweis">Hier kannst du nichts bestellen, nur ansehen und rechnen. Kaufen geht im Shop auf der Webseite, die Merkliste wird nicht übertragen.</p>
    <div class="taten">${raus('/unsere-produkte/', 'Zum Shop auf der Webseite')}</div>`,
  { mehr: (k) => { korb[k]++; korbStand(); zeigKorb(); }, weg: (k) => { if (!--korb[k]) delete korb[k]; korbStand(); zeigKorb(); } });
}

/* ---------- Kurse, Apps, Spiele ---------- */
export const module = kurs.modules.filter((m) => m.number);
export const kurse = {
  stress: () => zeig(`<p class="art">Videokurs</p><h2>7-Tage-Stress-Reset</h2><p>Sieben kurze Module für mehr Ruhe im Alltag, jedes mit Video und Arbeitsblatt.</p>
    ${kurs.modules.filter((m) => m.number).map((m) => `<h3>${m.number}. ${e(m.title)}</h3><p>${e(m.subtitle)} ${e(m.description)}</p>`).join('')}
    <p class="preis">${euro(kurs.products.find((p) => p.id === 'bundle').priceCents)}</p><p class="klein">Kompletter Kurs. Module gibt es auch einzeln.</p>
    <div class="taten">${raus('/stress-reset-kurs/', 'Kurs auf der Webseite ansehen')}</div>`),
  mental: () => zeig(`<p class="art">Online-Kurs für Eltern</p><h2>Mental Load reduzieren</h2><img class="bild" src="/assets/kurse/mental-load/kursbild.jpg" alt="">
    <h3>1. Mental Load sichtbar machen</h3><p>Kopf-Inventar, die vier unsichtbaren Schritte und deine Aufgabenkarte.</p>
    <h3>2. Verantwortung übergeben</h3><p>Warum Mithelfen nicht Übernehmen ist, eine passende erste Aufgabe und dein Übergabebogen.</p>
    <h3>3. Das Familiengespräch</h3><p>Eigene Wünsche klären, eine konkrete Bitte vorbereiten, mit Einwänden umgehen.</p>
    <h3>4. Abschluss</h3><p>Dein 30-Tage-Plan und die Frage, wo „gut genug“ wirklich genügt.</p>
    <div class="taten">${raus('/mental-load-kurs/', 'Kurs auf der Webseite ansehen')}</div>`),
};
export function zeigApp(a) {
  zeig(`<p class="art">${e(a.art)}</p><h2>${a.name}</h2><img src="${a.logo}" alt="" width="96" height="96" style="border-radius:20px;margin:.6rem 0">
    ${a.frei ? `<p><b>Kostenlos:</b> ${e(a.frei)}</p>` : ''}<h3>Premium</h3>${ul(a.punkte)}<p><b>${e(a.preis)}</b></p>
    <div class="taten">${raus(`https://play.google.com/store/apps/details?id=${a.play}`, 'Im Google Play Store')}${raus('/nexus-app/', 'Mehr auf der Webseite', true)}</div>`);
}
export const spiele = {
  lucidus: () => zeig(`<p class="art">Browserspiel</p><h2>LUCIDUS</h2><p>Ein Spiel über deine Abwehr: Lerne Viren und Bakterien kennen und sieh die Welt in dir immer klarer.</p><div class="taten">${raus('/spiel/', 'Jetzt spielen')}</div>`),
  watt: () => zeig(`<p class="art">Kartrennen</p><h2>Wattrennen</h2><p>Kartrennen im Browser, allein oder online mit Code gegen Freunde.</p><div class="taten">${raus('/spiel/wattrennen/', 'Jetzt fahren')}</div>`),
};

/* ---------- Info und Kompass ---------- */
export function zeigInfo() {
  zeig(`<p class="art">Infostand</p><h2>Womit kann ich helfen?</h2><p>Hier findest du Antworten auf häufige Fragen. Wo was steht, zeigt dir die Karte.</p>
    <div class="taten"><button type="button" class="knopf" data-tu="karte">Karte öffnen</button>${raus('/uber-uns/', 'Über uns', true)}${raus('/quellen-methodik/', 'Unsere Quellen', true)}</div>
    ${faq.groups.slice(0, 3).map((g) => `<h3>${e(g.title)}</h3>${g.items.map((i) => `<details><summary>${e(i.question)}</summary><p>${e(i.answer)}</p></details>`).join('')}`).join('')}`, { karte: () => zeigKarte() });
}
export function zeigKompass(nr = 0, werte = []) {
  const q = kompass.questions[nr];
  if (q) return zeig(`<p class="art">Frage ${nr + 1} von ${kompass.questions.length}</p><h2>${e(q.text)}</h2>
    ${q.options.map((o) => `<button type="button" class="antwort" data-tu="w" data-wert="${o.value}">${e(o.label)}</button>`).join('')}
    <p class="klein">Keine Diagnose. Deine Antworten bleiben in deinem Browser und werden nicht gespeichert.</p>`, { w: (v) => zeigKompass(nr + 1, [...werte, +v]) });
  const punkte = Object.fromEntries(Object.keys(kompass.dimensions).map((k) => [k, 0]));
  kompass.questions.forEach((f, i) => { punkte[f.dimension] += werte[i]; });
  const summe = werte.reduce((a, b) => a + b, 0), p = kompass.profiles.find((x) => summe >= x.min && summe <= x.max);
  const d = kompass.dimensions[Object.entries(punkte).sort((a, b) => b[1] - a[1])[0][0]];
  zeig(`<p class="art">${summe} von 15 Kompass-Punkten</p><h2>${e(p.title)}</h2><p>${e(p.summary)}</p>
    ${summe ? `<h3>Dein Fokus: ${e(d.label)}</h3><p>${e(d.summary)}</p>` : `<h3>Zum Erhalten: ${e(d.label)}</h3>`}${ul(d.tips)}
    <h3>Dazu lesen</h3><ul class="liste">${d.articles.map((x) => allArticles.find((a) => a.path === x)).filter(Boolean).map((a) => `<li><button type="button" data-tu="pfad" data-wert="${e(a.path)}">${e(titelVon(a))}</button></li>`).join('')}</ul>
    <div class="taten"><button type="button" class="knopf leise" data-tu="neu">Noch einmal</button></div><p class="klein">Das ist keine Diagnose. Bei Beschwerden sprich mit deiner Ärztin oder deinem Arzt.</p>`, { pfad: oeffnePfad, neu: () => zeigKompass() });
}

/* ---------- Karte und Figur ---------- */
let kartenDaten = null;
export function setzeKarte(k) { kartenDaten = { ...kartenDaten, ...k }; }
export const gehe = (nr) => { schliesse(); kartenDaten.reise(kartenDaten.orte[nr]); }, hierIst = (nr) => { const o = kartenDaten.orte[nr], p = kartenDaten.spieler(); return Math.abs(p.x - o.x) < 10 && Math.abs(p.z - o.z) < 7; };
export function zeigKarte() {
  const { orte, spieler: sp, reise, haus: HX } = kartenDaten, p = sp(), neben = p.z > 60, hier = neben || p.x > HX / 2 ? 1 : 0, ge = (R, a) => [Math.cos(a) * R / Math.cos(Math.PI / 8), Math.sin(a) * R / Math.cos(Math.PI / 8)].map((n) => n.toFixed(2)).join(' ');
  const acht = (R) => Array.from({ length: 8 }, (_, k) => ge(R, Math.PI / 8 + k * Math.PI / 4)).join(' L'), teil = (i) => { const a = -Math.PI / 2 + (i - 1) * Math.PI / 4, b = Math.PI / 8; return `M${ge(13.3, a - b)} L${ge(26, a - b)} L${ge(26, a + b)} L${ge(13.3, a + b)}Z`; };
  // Räume zum Entdecken: fünf eigene Räume unter dem Gartenhaus; die farbigen Punkte in den Innenhöfen zeigen die Tore
  const punkt = (k, i) => { const a = Math.PI / 8 + k * Math.PI / 2 + Math.PI / 4, o = orte[18 + i]; return `<circle class="ziel" data-tu="hin" data-wert="${18 + i}" cx="${(Math.sin(a) * 9.6).toFixed(2)}" cy="${(Math.cos(a) * 9.6).toFixed(2)}" r="1.3" fill="${o.farbe}" stroke="#fff0d4" stroke-width=".35"/>`; };
  const extra = () => orte.slice(18).map((o, i) => { const x = i === 4 ? 0 : i % 2 ? 14.5 : -14.5, z = i === 4 ? 79 : i > 1 ? 60 : 41, da = neben && Math.abs(p.x - o.x) < 20 && Math.abs(p.z - o.z) < 20, eng = (n) => Math.max(-7, Math.min(7, n));
    return `<g class="ziel" tabindex="0" role="button" aria-label="${e(o.name)}" data-tu="hin" data-wert="${18 + i}"><path d="M${x - 13} ${z - 8.5}h26v17h-26Z" fill="#e9ecd5" stroke="${o.farbe}" stroke-width=".9"/><circle cx="${x - 9.9}" cy="${z - 5.4}" r="1.3" fill="${o.farbe}"/><text x="${x}" y="${z + .8}" text-anchor="middle" font-size="2.5" font-weight="650" fill="#263026">${e(o.name)}</text></g>${da ? `<circle cx="${x + eng(p.x - o.x)}" cy="${z + eng(p.z - o.z)}" r=".95" fill="#d9512c" stroke="#fff" stroke-width=".35"/>` : ''}`; }).join('');
  const tuer = ((o, k) => `<circle class="ziel" data-tu="hin" data-wert="22" cx="${((k.x - HX) * .755).toFixed(2)}" cy="${(k.z * .755).toFixed(2)}" r="1.3" fill="${o.farbe}" stroke="#5d6b3a" stroke-width=".35"/>`)(orte[22], orte[14]);
  const plan = (h) => `<h3>${h ? 'Gartenhaus' : 'callidus Haus'}</h3><svg class="karte" viewBox="-29 -29 58 ${h ? 119 : 58}">${orte.slice(h * 9, h * 9 + 9).map((o, i) => { const kurz = o.kurz || o.name.split(' & ').map((t, j, l) => (j < l.length - 1 ? t + ' &' : t)); return `<g class="ziel" tabindex="0" role="button" aria-label="${e(o.name)}" data-tu="hin" data-wert="${h * 9 + i}"><path d="${i ? teil(i) : `M${acht(12.7)}Z`}" fill="${i ? '#e9ecd5' : h ? '#6a7049' : '#1b2f3a'}" stroke="#838961" stroke-width=".5"/>${i ? '' : h ? '<circle r="3.6" fill="#a3ab7c"/><circle r=".8" fill="#6b4326"/>' : '<circle r="4.4" fill="#0a141c" stroke="#e6b85c" stroke-width=".3"/><circle r="1.2" fill="#ffd98a"/>'}${kurz.map((t, j, l) => `<text x="${o.x - h * HX}" y="${o.z + .7 + (j - (l.length - 1) / 2) * 2.4 + (i ? 0 : 8)}" text-anchor="middle" font-size="1.95" font-weight="650" fill="${i ? '#263026' : '#fff0d4'}">${e(t)}</text>`).join('')}</g>`; }).join('')}${h === hier && !neben ? `<circle cx="${p.x - h * HX}" cy="${p.z}" r=".95" fill="#d9512c" stroke="#fff" stroke-width=".35"/>` : ''}${h ? punkt(0, 0) + punkt(1, 1) + punkt(2, 3) + tuer + extra() : punkt(2, 2)}</svg><p class="leise">${h ? 'Die farbigen Punkte im Innenhof sind die Tore zum Globusraum, zum Körperraum und zum Atemgarten. Das Tor zum Gewächshaus steht in der Küche.' : 'Der farbige Punkt in der Sternenhalle ist das Tor zur Sternwarte.'}</p>
    <ul class="liste">${orte.slice(h * 9, h * 9 + 9).map((o, i) => `<li><button type="button" data-tu="hin" data-wert="${h * 9 + i}">${e(o.name)}<small>${e(o.was || '')}</small></button></li>`).join('')}</ul>`;
  zeig(`<h2>Karte</h2><p>Tippe auf einen Ort, um direkt dort zu sein.</p><div class="taten"><button type="button" class="knopf" data-tu="schatz">Schatzsuche</button></div><h3>Entdecken</h3><ul class="liste">${orte.slice(18).map((o, i) => `<li><button type="button" data-tu="hin" data-wert="${18 + i}">${e(o.name)}<small>${e(o.was)}</small></button></li>`).join('')}</ul>${plan(hier)}${plan(1 - hier)}`, { hin: (i) => { schliesse(); reise(orte[+i]); }, schatz: () => kartenDaten.schatz() });
}
const BILD = { // kleine Zeichen vor den Namen der Figuren
  mensch: '<circle cx="12" cy="7" r="4.5"/><path d="M3.5 22c0-6 3.5-9 8.5-9s8.5 3 8.5 9z"/>', dot: '<circle cx="12" cy="12" r="9.5"/>', keim: '<circle cx="12" cy="15" r="7.5"/><path d="M12 8C11 4 8 2 4.500 3 5 6.500 8 8.500 12 8zM12 8c.5-3.500 3-5.500 7-5-.5 3.500-3.500 5.500-7 5z"/>', tropfen: '<path d="M12 1.500c2.500 5 7.500 8 7.500 13.200a7.500 7.500 0 0 1-15 0C4.500 9.500 9.500 6.500 12 1.500z"/>',
  wolke: '<path d="M6.500 19.500a5 5 0 0 1-.8-9.900 6.500 6.500 0 0 1 12.400-.6 5.300 5.300 0 0 1-.6 10.500z"/>', stern: '<path d="M12 1.500l3.200 6.700 7.300 1-5.300 5.100 1.300 7.300L12 18.100l-6.500 3.500 1.300-7.300L1.500 9.200l7.300-1z"/>', planet: '<circle cx="12" cy="12" r="7"/><path d="M4 14.500C1.500 17 1 18.800 2 19.500c2 1.400 8-1.500 13-5.600s8.500-8.500 7.200-10.200c-.8-1-2.700-.6-5.200.7" fill="none" stroke="currentColor" stroke-width="1.8"/>' };
const gesicht = (y) => `<g fill="#fff"><circle cx="9" cy="${y}" r="2.1"/><circle cx="15" cy="${y}" r="2.1"/></g><g fill="#20271c"><circle cx="9.2" cy="${y}" r="1.2"/><circle cx="14.800" cy="${y}" r="1.2"/></g><path d="M10 ${y + 3.6}q2 1.600 4 0" fill="none" stroke="#20271c" stroke-width="1.1" stroke-linecap="round"/>`, GESICHT = { dot: gesicht(11), keim: gesicht(14), tropfen: gesicht(14), wolke: gesicht(12.5), stern: gesicht(11.5) };
export function figurWahl(ziel, avatar) {
  const mal = () => {
    const dot = istDot(avatar.figur.art); ziel.innerHTML = Object.entries(AUSWAHL).filter(([k]) => !dot || k === 'art' || k === 'oben').map(([k, werte]) => `<div class="wahl"><span>${dot && k === 'oben' ? 'Farbe' : NAMEN[k]}</span><div class="reihe">${(dot && k === 'oben' ? DOTFARBEN : werte).map((w, i) => {
      const wert = Array.isArray(w) ? w[0] : w, an = avatar.figur[k] === wert;
      return Array.isArray(w) ? `<button type="button" class="form" data-k="${k}" data-w="${wert}" aria-pressed="${an}">${k === 'art' ? `<svg viewBox="0 0 24 24" aria-hidden="true" style="color:${DOTS[wert] ? (an ? avatar.figur.oben : DOTS[wert].farbe) : 'inherit'}">${BILD[wert]}${DOTS[wert] ? GESICHT[wert] || GESICHT.dot : ''}</svg>` : ''}${w[1]}</button>` : `<button type="button" class="farbe" style="background:${w}" data-k="${k}" data-w="${wert}" aria-pressed="${an}" aria-label="${dot ? 'Farbe' : NAMEN[k]} ${i + 1}"></button>`;
    }).join('')}</div></div>`).join('');
  };
  mal();
  ziel.onclick = (ev) => { const b = ev.target.closest('[data-k]'); if (!b) return; const f = { ...avatar.figur, [b.dataset.k]: b.dataset.w }; if (b.dataset.k === 'art' && f.art !== avatar.figur.art) f.oben = DOTS[f.art]?.farbe || AUSWAHL.oben[0]; avatar.setze(f); merkeFigur(avatar.figur); avatar.beiAenderung?.(); const { k, w } = b.dataset; mal(); ziel.querySelector(`[data-k="${k}"][data-w="${w}"]`)?.focus(); };
}
export function nameFeld(feld, avatar) { feld.value = avatar.name || ''; feld.oninput = () => { avatar.nenne(nameRein(feld.value)); merkeName(avatar.name); }; feld.onchange = () => avatar.beiAenderung?.(); }
export function zeigFigur(avatar) { zeig('<h2>Deine Figur</h2><label class="feld">Name über deinem Kopf<input id="name2" maxlength="12" autocomplete="off" placeholder="Spitzname"></label><p class="klein">Nimm am besten einen Spitznamen. In einer Gruppe sehen ihn auch die anderen.</p><div id="figur2"></div>'); nameFeld($('#name2'), avatar); figurWahl($('#figur2'), avatar); }

export function zeigEinstellungen(q) {
  zeig(`<h2>Bildqualität</h2><p>„Automatisch“ passt sich deinem Gerät an, damit alles flüssig bleibt.</p>
    ${q.stufen.map((x) => `<button type="button" class="antwort" data-tu="q" data-wert="${x.id}" aria-pressed="${q.wahl === x.id}"><b>${x.name}</b><small>${x.text}</small></button>`).join('')}
    <p class="klein">Gerade: ${e(q.stand())}</p>`, { q: (id) => { q.setze(id); zeigEinstellungen(q); } });
}

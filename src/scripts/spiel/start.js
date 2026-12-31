import erregerDaten from '../../data/spiel-erreger.json';
import kartenDaten from '../../data/spiel-karten.json';
import weltDaten from '../../data/spiel-welten.json';
import * as R from './regeln.js';
import * as F from './rutsche.js';
import * as W from './wall.js';
import * as B from './flug.js';
import * as S from './speicher.js';
import { erstelleTon } from './ton.js';
import { erstelleEingabe } from './eingabe.js';
import { erstelleEffekte } from './darstellung/effekte.js';
import { erstellePixel } from './darstellung/pixel.js';
import { erstelleWeich, zeichneErreger } from './darstellung/weich.js';
import { erstelleRutsche } from './darstellung/rutsche.js';
import { erstelleWall } from './darstellung/wall.js';
import { erstelleFlug, weiteFuer } from './darstellung/flug.js';
import { zeichneSzene, zeichneSprechbild } from './darstellung/szenen.js';
import { zeichnePortraet } from './darstellung/calli.js';
import { erstelleHub } from './hub.js';
import { erstelleFigurwahl } from './figurwahl.js';
import { erstelleAtemballon } from './atemballon.js';
import { erstelleTellerturm } from './tellerturm.js';
import { INSELSPIELE, erstelleInselspiel } from './inselspiel.js';

const { erreger } = erregerDaten;
const { karten, kraefte, rutsche: rutschkarten, wall: wallkarten, flug: flugkarten } = kartenDaten;
const { welten, inseln } = weltDaten;
const ANSICHT = { 1: 'pixel', 2: 'weich', 3: 'raum' };
const SICHTNAME = { 1: 'Reflex', 2: 'Achtsamkeit', 3: 'Klarheit' };
// Welten mit eigenem Spiel: Regeln, Bild und die wenigen Sätze, die sich unterscheiden.
const EIGENE = {
  rutsche: {
    regeln: F, bau: erstelleRutsche, boss: ' Jedes gute Bakterium trifft ihn!', tipp: 'Schau weit nach vorn und spring rechtzeitig über die Falten.',
    hilfe: [['↔️', 'Wischen: Spur wechseln'], ['⬆️', 'Hochwischen: springen'], ['🟢', 'Gute Bakterien sammeln']], bosszeichen: '🟢➜💥',
    antibiotikum: (e) => (e.unnoetig ? 'Kaum schädliche Bakterien da! Und deine guten Bakterien hat es auch getroffen.' : 'Es wirkt, trifft aber auch gute Bakterien. Bei Durchfall ist es nur selten nötig.'),
    leiste: (w) => (w.schutz > 0 ? ['Schutz!', w.schutz / 4.5] : ['Gute Bakterien', w.xp / w.xpZiel]),
  },
  wall: {
    regeln: W, bau: erstelleWall, boss: '', tipp: 'Zieh kurze Linien erst dann, wenn sie nah sind. So reicht dein Wall länger.',
    hilfe: [['👆', 'Linie ziehen: Erreger stoppen'], ['🔋', 'Vorrat lädt von selbst nach'], ['🥗', 'Über Symbole ziehen: einsammeln']], bosszeichen: '👆➜🛡️',
    antibiotikum: (e) => (e.unnoetig ? 'Kaum Bakterien da! Gegen Pilze wirkt es nicht, aber unnötiger Einsatz fördert Resistenzen.' : ''),
    leiste: (w) => ['Schutzwall', w.vorrat / w.vorratMax],
  },
  flug: {
    regeln: B, bau: erstelleFlug, boss: '', tipp: 'Sammle rote Blutkörperchen, dann schießt du stärker. Lass wenige Erreger durch.',
    hilfe: [['👆', 'Irgendwo ziehen: Schiff fliegt'], ['🔴', 'Blutkörperchen: stärkere Schüsse'], ['🥗', 'Grüner Ring tut gut, oranger kostet später']], bosszeichen: '💊❌',
    antibiotikum: (e) => (e.unnoetig ? `${e.resistente ? 'MRSA hält das aus.' : 'Kaum Bakterien da!'} Unnötiger Einsatz fördert Resistenzen.` : e.resistente ? 'Es wirkt, aber MRSA hält es aus.' : ''),
    leiste: (w) => ['Sauerstoff', w.xp / w.xpZiel],
  },
};
const EFFEKTBILD = { fastfood: '🍔', uebertraining: '🥵', erschoepft: '😮‍💨', wach: '🌙', muede: '😴' };

function starte(wurzel) {
  const abbruch = new AbortController(); const { signal } = abbruch;
  const $ = (n) => wurzel.querySelector(`[data-lc="${n}"]`);
  const alle = (n) => [...wurzel.querySelectorAll(`[data-lc-${n}]`)];
  const speicher = (() => { try { return window.localStorage; } catch (_) { return null; } })();
  const stand = S.lade(speicher); const sichere = () => S.sichere(speicher, stand);
  const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ton = erstelleTon(); ton.setze(stand.ton); ton.setzeMusik(stand.musik);
  // Nur zum Testen: /spiel/?alle=1 öffnet alle Welten.
  const alleOffen = new URLSearchParams(window.location.search).has('alle');
  let region = welten[0]; let ausHub = false; let held = null; let spiel = R; let eigen = null; let modus = 'welt'; let rundenHier = 0; let sprechListe = []; let letzterSatz = '';
  const buehne = $('buehne'); const eingabe = erstelleEingabe($('feld'), $('knauf'), signal);
  let welt = null; let effekte = null; let ansicht = null; let ansichtName = ''; let raum = null; let raumLaedt = false;
  let halt = ''; let rahmen = 0; let letzte = 0; let uhr = 0; let rest = 0; let langsam = 0; let gemessen = 0;
  let sprechBis = 0; let stimmung = 'froh'; let frei = 0; let nadel = -1.57; const gezeigt = new Set();
  const el = (art, klasse, text) => { const e = document.createElement(art); if (klasse) e.className = klasse; if (text !== undefined) e.textContent = text; return e; };
  const setzeText = (n, t) => { const e = $(n); if (e.textContent !== t) e.textContent = t; };

  // ---- Startbereich ----
  const heute = () => S.tagSchluessel();
  const zeitText = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const offen = (i) => i === 0 || alleOffen || Boolean(stand.welten[welten[i - 1].id]?.sterne?.[0]);
  const naechsteWelt = () => welten.find((x, i) => offen(i) && !stand.welten[x.id]?.sterne?.[0]) || welten.at(-1);
  // Immer nur das eine nächste Ziel, das gerade erreichbar ist.
  function zeigeZiel(sterne) {
    const funde = Object.keys(erreger).filter((t) => stand.buch[t]).length; setzeText('entdeckt', `${funde} von ${Object.keys(erreger).length} entdeckt`); $('kurzwerte').hidden = !stand.runden;
    const offenerStern = welten.find((x, i) => offen(i) && sterne(x.id).filter(Boolean).length < 3);
    const [bild, titel, text] = !funde ? ['🎯', 'Dein erstes Ziel', 'Besiege einen Erreger.'] : !sterne(region.id)[0] ? ['👑', 'Nächstes Ziel', `Endgegner besiegen: ${erreger[region.boss].boss.name}`]
      : offenerStern ? ['⭐', 'Nächstes Ziel', `Hol den nächsten Stern: ${offenerStern.name}.`] : ['🏆', 'Alle Sterne geholt', 'Knack deinen Rekord in einer Endlos-Runde.'];
    setzeText('zielbild', bild); setzeText('zieltitel', titel); setzeText('zieltext', text);
  }
  function zeigeStand() {
    const streak = S.berechneStreak([...stand.tage, ...S.ladeAufgabenTage(speicher)], heute());
    setzeText('streak', `${streak} ${streak === 1 ? 'Tag' : 'Tage'}`); setzeText('xp', stand.xp.toLocaleString('de-DE'));
    const sterne = (id) => stand.welten[id]?.sterne || [];
    setzeText('sterne', `${[...welten, ...inseln].reduce((n, x) => n + sterne(x.id).filter(Boolean).length, 0)} von ${(welten.length + inseln.length) * 3}`);
    region = naechsteWelt(); zeigeZiel(sterne);
    alle('welt').forEach((b) => {
      const id = b.dataset.lcWelt; const i = welten.findIndex((x) => x.id === id); const auf = offen(i); const st = sterne(id); const rek = stand.welten[id]?.rekord || 0;
      b.classList.toggle('ist-zu', !auf); b.classList.toggle('ist-dran', auf && region.id === id);
      const k = b.querySelector('[data-spiel]'); k.disabled = !auf; k.setAttribute('aria-label', auf ? `${welten[i].name} spielen, ${st.filter(Boolean).length} von 3 Sternen` : `${welten[i].name}, noch verschlossen`);
      b.querySelector('[data-sterne]').textContent = auf ? [0, 1, 2].map((n) => (st[n] ? '★' : '☆')).join('') : `🔒 Besiege zuerst: ${erreger[welten[i - 1].boss].boss.name}`;
      const e = b.querySelector('[data-endlos]'); e.hidden = !st[0]; e.textContent = rek ? `∞ Endlos · Rekord ${zeitText(rek)}` : '∞ Endlos spielen';
      zeichneSzene(b.querySelector('canvas'), welten[i], erreger);
    });
    const wahl = S.heuteWahl(stand, heute());
    alle('heute').forEach((b) => { const an = wahl.includes(b.dataset.lcHeute); b.setAttribute('aria-pressed', String(an)); b.disabled = !an && wahl.length >= 3; });
    alle('stufe').forEach((b) => { b.checked = b.value === stand.stufe; });
    $('impfung').checked = Boolean(stand.impfung); $('hinweise').value = stand.hinweise; $('ansicht').value = stand.ansicht;
    for (const o of $('ansicht').options) o.disabled = o.value !== 'auto' && Number(o.dataset.stufe) > stand.sichtMax;
    for (const [id, k] of Object.entries(kraefte)) {
      const punkte = stand.kraefte[id] || 0; const stufe = S.kraftStufe(punkte); const box = wurzel.querySelector(`[data-lc-kraft="${id}"]`);
      box.querySelector('b').textContent = `Stufe ${stufe}`;
      const von = 4 * stufe ** 2; const bis = 4 * (stufe + 1) ** 2;
      box.querySelector('i').style.width = `${stufe >= 5 ? 100 : Math.max(4, (punkte - von) / (bis - von) * 100)}%`;
      box.title = `${k.name}: ${punkte} Symbole gesammelt, stärkt ${k.bonus}`;
    }
    alle('buch').forEach((a) => {
      const offen = Boolean(stand.buch[a.dataset.lcBuch]); a.classList.toggle('ist-offen', offen);
      a.querySelector('[data-zu]').hidden = offen; a.querySelector('[data-offen]').hidden = !offen;
      a.querySelector('summary').tabIndex = offen ? 0 : -1; a.title = offen ? '' : 'Noch unbekannt'; if (!offen) a.open = false;
      a.querySelector('h3').textContent = offen ? erreger[a.dataset.lcBuch].name : 'Noch unbekannt';
      const c = a.querySelector('canvas').getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 144, 144); c.translate(72, 72);
      zeichneErreger(c, a.dataset.lcBuch, 44, offen ? erreger[a.dataset.lcBuch].farbe : '#8b9088');
    });
  }
  alle('calli').forEach((l) => zeichnePortraet(l, l.dataset.lcCalli, { nadel: -0.7, zeit: 0.3 }));
  alle('buch').forEach((a) => a.querySelector('summary').addEventListener('click', (e) => { if (!a.classList.contains('ist-offen')) e.preventDefault(); }, { signal }));
  alle('heute').forEach((b) => b.addEventListener('click', () => {
    const wahl = new Set(S.heuteWahl(stand, heute())); const id = b.dataset.lcHeute;
    if (wahl.has(id)) wahl.delete(id); else if (wahl.size < 3) wahl.add(id);
    stand.heute = { tag: heute(), wahl: [...wahl] }; sichere(); zeigeStand();
  }, { signal }));
  alle('stufe').forEach((b) => b.addEventListener('change', () => { stand.stufe = b.value; sichere(); }, { signal }));
  $('impfung').addEventListener('change', (e) => { stand.impfung = e.target.checked ? 'ja' : ''; sichere(); }, { signal });
  for (const n of ['hinweise', 'ansicht']) $(n).addEventListener('change', (e) => { stand[n] = e.target.value; if (n === 'ansicht') stand.kein3d = false; sichere(); }, { signal });

  // ---- Ansichten ----
  const wunsch = () => {
    if (eigen) return region.spiel;
    let n = stand.ansicht === 'auto' ? ANSICHT[welt.sicht] : stand.ansicht;
    if (n === 'raum' && (stand.kein3d || !raum)) n = 'weich';
    return n;
  };
  // Oben liegt ein fester Streifen nur für die Anzeigen. Gegner tauchen erst darunter auf.
  const kopfHoehe = () => Math.round($('oben').getBoundingClientRect().top + (window.innerWidth <= 820 ? 137 : 68) + (eigen ? 0 : window.innerWidth <= 820 ? 26 : 22));
  const masse = (a) => { const kopf = kopfHoehe(); buehne.style.setProperty('--kopf', `${kopf}px`); a?.groesse(window.innerWidth, window.innerHeight, Math.min(window.devicePixelRatio || 1, 2), kopf); };
  async function bereiteRaumVor() {
    if (eigen || raum || raumLaedt || stand.kein3d || ['pixel', 'weich'].includes(stand.ansicht)) return;
    raumLaedt = true; const fuer = welt;
    try {
      const modul = await import('./darstellung/raum.js');
      if (signal.aborted || welt !== fuer || !fuer) return;
      const leinwand = el('canvas', 'lc-leinwand'); leinwand.hidden = true; $('feld').append(leinwand);
      const neu = await modul.erstelleRaum(leinwand, welt).catch((fehler) => { leinwand.remove(); throw fehler; });
      if (signal.aborted || welt !== fuer) { neu.zerstoere(); leinwand.remove(); return; }
      raum = neu; raum.leinwand = leinwand; raum.region = fuer.region.id; masse(raum);
      raum.zeichne(welt, { effekte, zeit: uhr });
      leinwand.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (raum?.leinwand === leinwand) faelltAus(); });
      wechsle();
    } catch (fehler) { console.warn('3D nicht verfügbar, es bleibt bei 2D.', fehler); stand.kein3d = true; } finally { raumLaedt = false; if (welt && welt !== fuer && (stand.ansicht === 'raum' || welt.sicht > 1)) bereiteRaumVor(); }
  }
  function faelltAus() { if (!welt) { raeumeRaum(); return; } stand.kein3d = true; sichere(); const alt = raum; raum = null; wechsle(); alt?.zerstoere(); alt?.leinwand.remove(); }
  function wechsle() {
    const neu = wunsch(); if (neu === ansichtName) return;
    const zwei = $('zwei');
    if (ansichtName && !ruhig) { // Das alte Bild blendet über dem neuen aus.
      const bild = el('canvas', 'lc-leinwand lc-blende'); const quelle = ansichtName === 'raum' && ansicht?.leinwand ? ansicht.leinwand : zwei;
      bild.width = quelle.width; bild.height = quelle.height; try { bild.getContext('2d').drawImage(quelle, 0, 0); } catch (_) { /* leer */ }
      $('feld').append(bild); setTimeout(() => bild.remove(), 1100);
    }
    ansichtName = neu; buehne.dataset.ansicht = neu;
    if (neu === 'raum') ansicht = raum; else if (eigen) { ansicht = eigen.bau(zwei, welt, ruhig); masse(ansicht); } else { ansicht = neu === 'pixel' ? erstellePixel(zwei, welt) : erstelleWeich(zwei, welt); masse(ansicht); }
    zwei.hidden = neu === 'raum'; if (raum) raum.leinwand.hidden = neu !== 'raum';
    langsam = 0; gemessen = 0;
  }

  // ---- Calli: zeigt im Spiel nur ein Bild. Den Satz dazu gibt es in der Pause und für Vorleseprogramme ----
  const sage = (text, dauer = 5, laune = 'froh', wichtig = true, zeichen = '💡', typ = '') => {
    letzterSatz = text; if (stand.hinweise === 'aus') return;
    if (sprechBis && !wichtig) { if (sprechListe.length < 2) sprechListe.push([text, dauer, laune, true, zeichen, typ]); return; }
    setzeText('sprech', text); setzeText('sprechzeichen', zeichen); $('sprechbild').hidden = !typ; if (typ) zeichneSprechbild($('sprechbild'), typ, erreger[typ].farbe); $('begleiter').hidden = false; sprechBis = uhr + dauer; stimmung = laune;
  };
  function stelleVor(typ) {
    if (gezeigt.has(typ)) return;
    gezeigt.add(typ); if (stand.gesehen.includes(typ)) return;
    stand.gesehen.push(typ); sichere(); sage(erreger[typ].calli, 6, 'staunt', false, erreger[typ].art === 'bakterium' && !erreger[typ].immerResistent ? '💊✅' : '💊❌', typ);
  }

  // ---- Fenster (Anleitung, Pause und Ende) ----
  function oeffne(n) {
    halt = n; eingabe.leere(); frei = performance.now() + 350; ton.stimmung({ leise: true });
    for (const f of ['anleitung', 'pause', 'ende']) $(f).hidden = f !== n;
    $(n).querySelector('button')?.focus({ preventScroll: true });
  }
  function weiter() { if (performance.now() < frei) return; $('pause').hidden = true; $('anleitung').hidden = true; halt = ''; letzte = 0; ton.stimmung({ leise: false }); $('feld').focus({ preventScroll: true }); }
  let meldungEnde = 0;
  const ansage = (text) => setzeText('ansage', text);
  function meldung(zeichen, art = 'gut', text = '') { if (text) ansage(text); const m = $('meldung'); m.textContent = zeichen; m.dataset.art = art; m.hidden = false; m.classList.remove('ist-da'); void m.offsetWidth; m.classList.add('ist-da'); meldungEnde = uhr + 3; }
  const banner = (titel, text) => { setzeText('sichtname', titel); setzeText('sichttext', text); const b = $('sichtbanner'); b.hidden = false; b.classList.remove('ist-da'); void b.offsetWidth; b.classList.add('ist-da'); };
  // Eine Belohnung fliegt von der Figur dorthin, wo sie wirkt.
  function belohne(zeichen, ziel = '', zahl = '', art = 'gut') {
    const [x, y] = ansicht?.figur?.(welt) || [window.innerWidth / 2, window.innerHeight / 2]; const vorn = spiel === F || spiel === B; const hoch = vorn ? 62 : -46; const f = el('span', 'lc-gewinn', zeichen); // Wo man nach vorn schauen muss, erscheint sie unter der Figur.
    f.dataset.art = art; f.style.left = `${x}px`; f.style.top = `${y}px`; buehne.append(f);
    const da = ziel ? $(ziel).closest('button,.lc-hp,.lc-erf') : null; const r = da?.getBoundingClientRect(); const weg = r ? `translate(${r.left + r.width / 2 - x}px,${r.top + r.height / 2 - y}px) scale(.7)` : `translate(0,${hoch}px) scale(1.4)`;
    const ruhe = ruhig ? `translate(0,${hoch}px) scale(1.4)` : weg; const lauf = f.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: `translate(0,${hoch}px) scale(1.4)`, opacity: 1, offset: 0.25 }, { transform: `translate(0,${hoch}px) scale(1.4)`, opacity: 1, offset: 0.55 }, { transform: ruhe, opacity: r && !ruhig ? 1 : 0 }], { duration: 1000, easing: 'ease-in-out' });
    lauf.onfinish = () => { f.remove(); if (!da || !welt) return; da.classList.remove('ist-satt'); void da.offsetWidth; da.classList.add('ist-satt'); if (!zahl) return; const z = el('span', 'lc-plus', zahl); const q = da.getBoundingClientRect(); z.style.left = `${q.left + q.width / 2}px`; z.style.top = `${da.matches('button') ? q.top + q.height / 2 : q.bottom + 18}px`; buehne.append(z); setTimeout(() => z.remove(), 900); };
  }
  function zeigeGewinn(k, riskant) {
    const v = k.werte; const ladung = v.antibiotika || v.ladungen; const ziel = ladung ? 'antibiotikum' : v.ausdauer || v.erholung ? 'hp' : v.still || k.id === 'atempause' ? 'stille' : v.fuelle || v.ladung ? 'erfahrung' : '';
    belohne(riskant ? `${k.bild}❗` : k.bild, ziel, ladung ? `+${ladung}` : v.ausdauer ? `+${v.ausdauer}` : '', riskant ? 'riskant' : 'gut'); ansage(`${k.name}: ${k.kurz}${k.kurzpreis ? `, ${k.kurzpreis}` : ''}`);
  }
  const HILFE = [['👆', 'Ziehen zum Laufen'], ['⚔️', 'Angreifen geht von selbst'], ['🥗', 'Grüner Ring tut gut, oranger kostet später']];
  function zeigeHilfe() { $('hilfe').replaceChildren(...(eigen?.hilfe || HILFE).map(([b, t]) => { const li = el('li'); li.append(el('i', '', b), el('span', '', t)); return li; })); setzeText('pausensatz', letzterSatz); $('pausencalli').hidden = !letzterSatz; }
  const pausiere = () => { if (welt && spiel.laeuft(welt) && !halt) { zeigeHilfe(); oeffne('pause'); } };

  function verarbeite(e) {
    effekte.ereignis(e, welt); ton.spiele(e.art === 'ende' ? (e.gewonnen ? 'sieg' : 'aus') : e.art === 'karte' && e.note === 'riskant' ? 'riskant' : e.art, ansichtName === 'pixel');
    const bd = erreger[welt.region.boss].boss;
    if (e.art === 'neu') stelleVor(e.typ);
    if (e.art === 'boss') { sprechListe = []; banner(bd.name, '👑'); sage(bd.calli + (eigen?.boss || ''), 6, 'staunt', true, eigen?.bosszeichen || '💊❌', welt.region.boss); ton.stimmung({ boss: true }); }
    if (e.art === 'bossweg') { ton.stimmung({ boss: false }); banner('Geschafft!', `👑 ×${welt.bosse}`); }
    if (e.art === 'elite') meldung('👑➜🎁', 'riskant', `Anführer: ${erreger[e.typ].name}! Er lässt einen Schatz fallen.`);
    if (e.art === 'schatz') { belohne('🎁', 'hp', '+30', 'top'); ansage('Schatz: +30 Ausdauer'); }
    if (e.art === 'kette') { belohne(`🔥×${e.anzahl}`, eigen === EIGENE.wall ? 'hp' : 'erfahrung', '', 'top'); ansage(`${e.anzahl} in Folge! Bonus`); }
    if (e.art === 'karte') zeigeGewinn(welt.karten.find((x) => x.id === e.id), e.note === 'riskant');
    if (e.art === 'leer') { meldung('💊 0', 'riskant', 'Leer! Sammle ein Antibiotikum ein.'); wackle('antibiotikum'); }
    if (e.art === 'schild' && !gezeigt.has('schild')) { gezeigt.add('schild'); sage('Sein Schild ist oben! Weich aus und warte, bis er fällt.', 4, 'staunt', true, '🛡️⏳', welt.region.boss); }
    if (e.art === 'volltreffer') { belohne(`💥×${e.anzahl}`, 'erfahrung', '', 'top'); ansage(`${e.anzahl} auf einen Streich! Mehr Vorrat`); }
    if (e.art === 'waffe') { belohne('🚀⬆️', '', '', 'top'); ansage(`Waffe Stufe ${e.stufe}`); }
    if (e.art === 'abgefangen') meldung('🛡️💥', 'top', 'Abgeprallt!');
    if (e.art === 'schutz') { belohne('🛡️', '', '', 'top'); ansage('Schutz! Jetzt prallt alles ab'); }
    if (e.art === 'stroemung' && spiel === F) { meldung('🌊🟢🟢', 'top', 'Darmwelle: festhalten und sammeln!'); return; }
    if (e.art === 'stroemung' && !gezeigt.has('stroemung')) { gezeigt.add('stroemung'); sage('Der Puls! Jeder Schlag schiebt alles mit.', 4, 'staunt', false, '💓➜'); }
    if (e.art === 'wandel') sage(bd.wandel, 6, 'staunt', true, '⚡😠', welt.region.boss);
    if (e.art === 'befallen' && !gezeigt.has('befallen')) { gezeigt.add('befallen'); sage('Eine Zelle ist befallen! Schalte sie aus, bevor sie neue Viren freisetzt.', 5, 'staunt', false, '🎯⏳'); }
    if (e.art === 'teilung' && !gezeigt.has('teilung')) { gezeigt.add('teilung'); sage('Siehst du? Bakterien teilen sich ganz ohne fremde Zelle.', 4, 'froh', false, '🟡➜🟡🟡'); }
    if (e.art === 'antibiotikum') {
      if (eigen) { const text = eigen.antibiotikum(e); if (text) sage(text, 5, 'staunt', true, spiel === F ? '💊➜🟢❌' : '💊❌'); }
      else if (e.unnoetig) sage(e.resistente ? 'Diese Bakterien sind resistent. Das Antibiotikum prallt ab.' : 'Kaum Bakterien da! Gegen Viren und Pilze wirkt es nicht, aber es fördert Resistenzen.', 6, 'staunt', true, '💊❌');
      meldung(e.getroffen ? `💊💥${e.getroffen}${e.ueberlebt ? ` 🛡️${e.ueberlebt}` : ''}` : '💊❌', e.unnoetig ? 'riskant' : 'top', e.getroffen ? `${e.getroffen} Bakterien besiegt${e.ueberlebt ? `, ${e.ueberlebt} jetzt resistent` : ''}` : 'Keine Wirkung');
    }
    if (e.art === 'preis') sage(e.effekt === 'muede' ? 'Jetzt kommt die Müdigkeit nach der langen Nacht.' : 'Dein Körper holt sich die Pause, die gefehlt hat.', 5, 'froh', true, '😴');
    if (e.art === 'stille') sage('Erst hören, dann entscheiden.', welt.still.dauer, 'ruhig', true, '🧘');
    if (e.art === 'sicht') {
      stand.sichtMax = Math.max(stand.sichtMax, e.stufe); wechsle();
      banner(SICHTNAME[e.stufe], e.stufe === 2 ? '👁️' : '🧘🔓');
      if (e.stufe === 2) setTimeout(() => { if (welt && !signal.aborted) bereiteRaumVor(); }, 1600);
      if (e.stufe === 3) bereiteRaumVor();
    }
    if (e.art === 'ende') setTimeout(() => { if (welt) beende(e.gewonnen); }, e.gewonnen ? 1500 : 700);
  }

  const wackle = (n) => { const b = $(n); b.classList.remove('ist-leer'); void b.offsetWidth; b.classList.add('ist-leer'); };

  // ---- Runde ----
  function beginne(neu = region, art = 'welt') {
    region = neu; modus = art; ton.wecke(); ton.musik(region.id); eigen = EIGENE[region.spiel] || null; spiel = eigen?.regeln || R; buehne.dataset.spiel = region.spiel || 'feld'; eingabe.wischmodus(spiel === F ? lenke : null); eingabe.ziehmodus(spiel === W ? zeichneWall : spiel === B ? fliege : null); if (raum?.region !== region.id) raeumeRaum(); sprechListe = []; meldungEnde = 0;
    const stufen = Object.fromEntries(Object.keys(kraefte).map((k) => [k, S.kraftStufe(stand.kraefte[k])]));
    welt = spiel.erstelleWelt({ erreger, karten, rutschkarten, wallkarten, flugkarten, region, modus, stufe: stand.stufe, weite: spiel === B ? weiteFuer(window.innerWidth, window.innerHeight, window.innerWidth <= 820 ? 148 : 80) : 1, impfung: stand.impfung && region.impfung ? region.impfung : null, heute: S.heuteWahl(stand, heute()), kraefte: stufen });
    const arten = new Set([region.boss, ...region.phasen.flatMap((p) => p.arten)].map((t) => erreger[t].art)); [...$('legende').children].forEach((x) => { x.hidden = !arten.has(x.dataset.art); });
    effekte = eigen ? { ereignis: (e, w) => ansicht?.ereignis(e, w), schritt() {} } : erstelleEffekte(ruhig); gezeigt.clear(); ansichtName = ''; ansicht = null; uhr = 0; rest = 0; letzte = 0; halt = ''; sprechBis = 0; frei = 0;
    setzeText('beenden', ausHub ? 'Zurück zur Spielwelt' : 'Runde beenden'); letzterSatz = ''; ansage(''); for (const f of ['anleitung', 'pause', 'ende', 'begleiter', 'sichtbanner', 'meldung']) $(f).hidden = true; wurzel.querySelectorAll('.lc-gewinn,.lc-plus').forEach((x) => x.remove());
    held?.schalte(false); $('zurueck').textContent = ausHub ? 'Zurück zur Spielwelt' : 'Übersicht'; buehne.hidden = false; document.documentElement.classList.add('lc-spielt'); if (raum) { raum.neustart(welt); masse(raum); raum.leinwand.hidden = true; } wechsle(); $('feld').focus({ preventScroll: true });
    if (stand.ansicht === 'raum' || welt.sicht > 1) bereiteRaumVor();
    banner(region.name, modus === 'endlos' ? '∞' : '');
    // Beim ersten Besuch zeigt ein kurzes Bild, wie die Welt geht. Danach steht die Hilfe in der Pause.
    if (!stand.gesehen.includes(`anleitung-${region.id}`)) { stand.gesehen.push(`anleitung-${region.id}`); sichere(); setzeText('demotitel', region.name); oeffne('anleitung'); $('sichtbanner').hidden = true; }
    cancelAnimationFrame(rahmen); rahmen = requestAnimationFrame(bild);
  }
  function lenke(x, y) { if (halt || !welt) return; if (x) spiel.lenke(welt, x); else if (y < 0) spiel.springe(welt); }
  let finger = null;
  function fliege(art, px, py) {
    if (art === 'ab') { finger = null; return; }
    if (art === 'zug' && finger && welt && !halt && ansicht) { const m = ansicht.massstab(); B.schiebe(welt, (px - finger[0]) * m, (py - finger[1]) * m); } finger = [px, py];
  }
  function zeichneWall(art, px, py) {
    if (!welt || spiel !== W) return; if (art === 'ab') { W.setzeAb(welt); return; }
    if (halt || !ansicht) return; const [x, y] = ansicht.zuWelt(px, py); if (art === 'an') W.setzeAn(welt, x, y); else W.ziehe(welt, x, y);
  }
  function bild(t) {
    if (!welt) return;
    rahmen = requestAnimationFrame(bild);
    const roh = letzte ? (t - letzte) / 1000 : 0; letzte = t; const dt = Math.min(roh, 0.05);
    if (!halt) {
      uhr += dt; rest += dt;
      while (rest >= 1 / 60) { rest -= 1 / 60; spiel.schritt(welt, 1 / 60, eingabe.lies()); }
      effekte.schritt(dt);
      for (const e of spiel.holeEreignisse(welt)) verarbeite(e);
      if (meldungEnde && uhr > meldungEnde) { $('meldung').hidden = true; meldungEnde = 0; }
      if (ansichtName === 'raum' && roh > 0 && roh < 0.4) { // Schwache Geräte fallen von selbst auf 2D zurück.
        gemessen += 1; langsam += roh; if (gemessen >= 120) { if (langsam / gemessen > 0.045) faelltAus(); langsam = 0; gemessen = 0; }
      }
    }
    if (halt === 'anleitung') zeichneSzene($('demo'), region, erreger, ruhig ? 1 : t / 1000);
    ansicht?.zeichne(welt, { effekte, zeit: uhr }); anzeige();
  }
  function anzeige() {
    const s = welt.spieler; const voll = s.hp / s.maxHp;
    $('hp').style.transform = `scaleX(${voll})`; setzeText('hpzahl', String(Math.ceil(s.hp)));
    const lage = voll < 0.3 ? 'not' : voll < 0.6 ? 'mittel' : 'gut'; if (buehne.dataset.lage !== lage) buehne.dataset.lage = lage;
    const [leiste, fuellung] = eigen ? eigen.leiste(welt) : ['Erfahrung', welt.xp / welt.xpZiel]; $('erfahrung').style.transform = `scaleX(${Math.min(1, fuellung)})`; setzeText('erfname', leiste); setzeText('level', String(welt.level));
    $('klar').style.transform = `scaleX(${Math.min(1, spiel.sichtFortschritt(welt))})`; setzeText('sicht', SICHTNAME[welt.sicht]);
    const bossDa = welt.boss && !welt.boss.tot; $('bossbalken').hidden = !bossDa;
    if (bossDa) $('bosshp').style.transform = `scaleX(${Math.max(0, welt.boss.hp / welt.boss.maxHp)})`;
    const bis = Math.max(0, Math.ceil(welt.naechsterBoss - welt.zeit)); const fertig = welt.phase === 'gewonnen'; setzeText('uhr', fertig ? 'Geschafft!' : bossDa ? erreger[welt.region.boss].boss.name : zeitText(modus === 'endlos' ? welt.zeit : bis)); setzeText('uhrhinweis', modus === 'endlos' ? `Endgegner in ${zeitText(bis)}` : 'bis zum Endgegner'); $('uhrhinweis').hidden = bossDa || fertig;
    $('kette').hidden = welt.kette < 5; setzeText('kettenzahl', `×${welt.kette}`);
    $('legende').hidden = !spiel.artErkennbar(welt);
    const a = $('antibiotikum'); a.classList.toggle('ist-alle', !welt.antibiotika); setzeText('ladungen', String(welt.antibiotika));
    const q = $('stille'); const wartet = welt.still.pause > 0 && !welt.still.rest; q.classList.toggle('ist-alle', welt.sicht < 3 || wartet); setzeText('stillzeit', welt.sicht < 3 ? '🔒' : wartet ? `${Math.ceil(welt.still.pause)}` : '');
    setzeText('effekte', welt.effekte.map((e) => `${EFFEKTBILD[e.art] || ''} ${Math.ceil(e.rest)}`).join('  '));
    if (sprechBis && uhr > sprechBis) { sprechBis = 0; stimmung = 'froh'; const n = sprechListe.shift(); if (n) sage(...n); else $('begleiter').hidden = true; }
    if (sprechBis) {
      const z = spiel.naechsteGefahr(welt);
      if (z) { const soll = Math.atan2(z.y - s.y, z.x - s.x); nadel += Math.atan2(Math.sin(soll - nadel), Math.cos(soll - nadel)) * 0.18; }
      zeichnePortraet($('calli'), eigen ? 'weich' : ansichtName, { nadel, zeit: ruhig ? 0 : uhr, stimmung });
    }
  }
  function rueckblick(gewonnen) {
    const st = welt.statistik; const saetze = [];
    if (st.unnoetig) saetze.push('Beim Antibiotikum lohnt sich Geduld: Es wirkt nur gegen empfindliche Bakterien, und unnötiger Einsatz fördert Resistenzen.');
    if (st.geholfen.impfung > 60) saetze.push(`Deine Impfung hat geholfen: Die Abwehr hat ${erreger[welt.impfung].name} früher erkannt.`);
    if (st.zellenVerloren > 4) saetze.push(`${st.zellenVerloren}-mal haben Viren eine Zelle zum Platzen gebracht. Befallene Zellen früh auszuschalten bremst sie am stärksten.`);
    if (!welt.impfung && !gewonnen && welt.region.impfung) saetze.push(`Tipp: In den Einstellungen kannst du geimpft starten. Hier schützt das gegen ${erreger[welt.region.impfung].name}.`);
    if (st.teilungen > 12) saetze.push(spiel === W ? 'Bakterien hatten viel Zeit, sich zu teilen. Fang sie nah bei deiner Abwehrzelle ab.' : 'Bakterien hatten viel Zeit, sich zu teilen. Triff sie früh.');
    if (!saetze.length) saetze.push(gewonnen ? 'Stark gespielt! Deine Abwehr hat den Überblick behalten.' : eigen ? eigen.tipp : 'Bleib in Bewegung, dann erwischen sie dich seltener.');
    return saetze.slice(0, 2).join(' ');
  }
  function beende(gewonnen) {
    const xp = spiel.berechneXp(welt); const neu = Object.keys(welt.statistik.besiegt).filter((t) => !stand.buch[t]);
    neu.forEach((t) => { stand.buch[t] = true; });
    for (const [k, n] of Object.entries(welt.statistik.kraftpunkte)) stand.kraefte[k] = (stand.kraefte[k] || 0) + n;
    stand.xp += xp; stand.runden += 1; stand.siege += gewonnen ? 1 : 0; rundenHier += 1;
    const alt = stand.welten[region.id] || {}; const sterne = spiel.berechneSterne(welt); const erstmals = gewonnen && !alt.sterne?.[0];
    const rekord = modus === 'endlos' && welt.zeit > (alt.rekord || 0);
    stand.welten[region.id] = { sterne: sterne.map((x, i) => x || Boolean(alt.sterne?.[i])), rekord: modus === 'endlos' ? Math.max(alt.rekord || 0, Math.floor(welt.zeit)) : alt.rekord || 0 };
    if (!stand.tage.includes(heute())) stand.tage = [...stand.tage, heute()].slice(-400);
    const gesichert = sichere(); const folge = welten[welten.indexOf(region) + 1];
    setzeText('endtitel', modus === 'endlos' ? (rekord ? `Neuer Rekord: ${zeitText(welt.zeit)}` : `${zeitText(welt.zeit)} durchgehalten`) : gewonnen ? `${region.name} geschützt!` : 'Diesmal waren sie stärker.');
    $('endsterne').hidden = modus === 'endlos';
    ['Endgegner besiegt', 'Mindestens halbe Ausdauer übrig', 'Kein unnötiges Antibiotikum'].forEach((t, i) => { const li = $('endsterne').children[i]; li.textContent = `${sterne[i] ? '★' : '☆'} ${t}`; li.classList.toggle('ist-an', sterne[i]); });
    setzeText('endneu', erstmals ? (folge ? `Neue Welt geöffnet: ${folge.name}` : 'Alle Welten geschützt! Jetzt warten die Endlos-Runden.') : '');
    setzeText('endtext', `${rueckblick(gewonnen)}${rundenHier % 5 === 0 ? ' Und jetzt du: kurz aufstehen, strecken, etwas trinken?' : ''}`); setzeText('endxp', `+${xp}`);
    setzeText('endzahl', String(Object.values(welt.statistik.besiegt).reduce((a, b) => a + b, 0))); setzeText('endkette', `×${welt.kettenMax}`);
    const wahl = $('endkarten'); wahl.replaceChildren();
    const zaehl = new Map(); for (const v of welt.verlauf) { const z = zaehl.get(v.id) || { n: 0, note: v.note }; z.n += 1; zaehl.set(v.id, z); }
    for (const [id, z] of zaehl) { const k = welt.karten.find((x) => x.id === id); const li = el('li', '', `${k.bild} ${k.name.split(',')[0]}${z.n > 1 ? ` ×${z.n}` : ''}: ${k.kurz}${k.kurzpreis ? `, ${k.kurzpreis}` : ''}`); li.dataset.art = z.note; wahl.append(li); }
    $('endwahl').hidden = !zaehl.size;
    setzeText('endbuch', neu.length ? `Neu im Abwehrbuch: ${neu.map((t) => erreger[t].name).join(', ')}` : ''); $('endspeicher').hidden = gesichert;
    const vor = gewonnen && folge && modus === 'welt'; $('naechste').hidden = !vor; if (vor) setzeText('naechste', `Weiter: ${folge.name}`); $('nochmal').classList.toggle('lc-haupt', !vor);
    zeichnePortraet($('endbild'), eigen ? 'weich' : ansichtName, { stimmung: gewonnen || rekord ? 'jubel' : 'froh', nadel: -1.57 }); const hier = region; zeigeStand(); region = hier; ton.stimmung({ boss: false }); oeffne('ende');
    if (vor) $('naechste').focus({ preventScroll: true });
  }
  // Dieselbe Welt behält ihre 3D-Ansicht, damit die nächste Runde ohne Hänger startet.
  function raeumeRaum() { const alt = raum; raum = null; alt?.zerstoere(); alt?.leinwand.remove(); }
  function schliesse() {
    cancelAnimationFrame(rahmen); welt = null; ansicht = null; ansichtName = ''; if (signal.aborted) raeumeRaum(); eingabe.leere(); halt = ''; ton.musik(null);
    buehne.hidden = true; document.documentElement.classList.remove('lc-spielt'); held?.schalte(true); zeigeStand();
  }

  const klick = (n, f) => $(n).addEventListener('click', f, { signal });
  // Aus der Körperwelt gestartet? Dann geht es nach der Runde auch dorthin zurück.
  const figur = erstelleFigurwahl({ wurzel, signal, ton, stand, sichere, ruhig });
  const hub = erstelleHub({ figur, wurzel, signal, ton, stand, sichere, heute, welten, inseln, erreger, offen, naechsteWelt, ruhig, spiele: (w, art) => { if (['wattrennen', 'zeitbande'].includes(w.id)) { window.location.assign(`/spiel/${w.id}/index.html`); return; } ausHub = true; if (w.id === 'ballon') { ballon.oeffne(); return; } if (w.id === 'teller') { teller.oeffne(); return; } if (INSELSPIELE.includes(w.id)) { insel.oeffne(w.id); return; } beginne(w, art); }, verlassen: (inGruppe = false) => { ausHub = false; $('zurgruppe').hidden = !inGruppe; held?.schalte(true); zeigeStand(); $(inGruppe ? 'zurgruppe' : 'start').focus({ preventScroll: true }); }, faelltAus: () => { ausHub = false; $('ersatz').hidden = false; held?.schalte(true); zeigeStand(); $('ersatz').scrollIntoView({ block: 'center' }); } });
  const ballon = erstelleAtemballon({ wurzel, signal, ton, stand, sichere, heute, ruhig, zurueck: () => hub.oeffne('ballon') });
  const teller = erstelleTellerturm({ wurzel, signal, ton, stand, sichere, heute, ruhig, zurueck: () => hub.oeffne('teller') });
  const insel = erstelleInselspiel({ wurzel, signal, ton, stand, sichere, heute, ruhig, zurueck: (id) => hub.oeffne(id) });
  const heim = () => { const hier = region.id; const zurueck = ausHub; schliesse(); if (zurueck) { held?.schalte(false); hub.oeffne(hier); } else $('start').focus(); };
  klick('figur', () => { held?.schalte(false); figur.oeffne(() => { document.documentElement.classList.remove('lc-spielt'); held?.schalte(true); $('figur').focus({ preventScroll: true }); }); });
  klick('start', () => { if (!$('ersatz').hidden) { $('ersatz').scrollIntoView({ block: 'center' }); return; } const tor = $('start'); tor.classList.add('ist-auf'); setTimeout(() => { tor.classList.remove('ist-auf'); if (signal.aborted) return; held?.schalte(false); hub.oeffne(); }, ruhig ? 0 : 480); }); klick('nochmal', () => { if (performance.now() > frei) beginne(region, modus); }); klick('weiter', weiter); klick('anleitung', weiter);
  klick('naechste', () => { if (performance.now() > frei) beginne(welten[welten.indexOf(region) + 1]); });
  alle('welt').forEach((b) => { const x = welten.find((y) => y.id === b.dataset.lcWelt); b.querySelector('[data-spiel]').addEventListener('click', () => { ausHub = false; beginne(x); }, { signal }); b.querySelector('[data-endlos]').addEventListener('click', () => { ausHub = false; beginne(x, 'endlos'); }, { signal }); }); klick('pauseknopf', pausiere);
  for (const n of ['beenden', 'zurueck', 'haus']) klick(n, heim); klick('zurgruppe', () => { held?.schalte(false); hub.oeffne(); });
  klick('zumbuch', () => { ausHub = false; schliesse(); $('abwehrbuch').scrollIntoView({ behavior: ruhig ? 'auto' : 'smooth' }); });
  klick('antibiotikum', () => { if (!halt) spiel.nutzeAntibiotikum(welt); }); klick('stille', () => { if (!halt) stille(); });
  const stille = () => { if (spiel.nutzeStille(welt)) return; wackle('stille'); if (welt.sicht < 3) meldung('🧘🔒', 'riskant', 'Der stille Moment öffnet sich mit der Stufe Klarheit.'); else meldung('🧘⏳', 'riskant', 'Der stille Moment braucht noch etwas Zeit.'); };
  const musikknopf = () => { $('musik').setAttribute('aria-pressed', String(stand.musik)); $('musik').setAttribute('aria-label', stand.musik ? 'Musik ausschalten' : 'Musik einschalten'); };
  klick('musik', () => { stand.musik = !stand.musik; ton.setzeMusik(stand.musik); sichere(); musikknopf(); }); musikknopf();
  const tonknopf = () => { $('ton').setAttribute('aria-pressed', String(stand.ton)); $('ton').setAttribute('aria-label', stand.ton ? 'Ton ausschalten' : 'Ton einschalten'); };
  klick('ton', () => { stand.ton = !stand.ton; ton.setze(stand.ton); sichere(); tonknopf(); }); tonknopf(); wurzel.addEventListener('lc-ton', () => { tonknopf(); musikknopf(); }, { signal });
  window.addEventListener('keydown', (e) => {
    if (!welt || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (halt === 'pause' || halt === 'anleitung') weiter(); else pausiere(); return; }
    if (e.code === 'Tab' && halt) { // Fokus bleibt im offenen Fenster.
      const k = [...$(halt).querySelectorAll('button')]; const i = k.indexOf(document.activeElement); e.preventDefault(); k[(i + (e.shiftKey ? -1 : 1) + k.length) % k.length]?.focus(); return;
    }
    if (halt) return;
    if (eingabe.taste(e)) e.preventDefault();
    else if (e.code === 'Space') { e.preventDefault(); if (e.repeat) return; stille(); } else if (e.code === 'KeyE') { if (!e.repeat) spiel.nutzeAntibiotikum(welt); }
  }, { signal });
  window.addEventListener('resize', () => { if (welt) { masse(ansicht); if (raum !== ansicht) masse(raum); } }, { signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausiere(); }, { signal });
  window.addEventListener('blur', pausiere, { signal });
  // Am Handy macht der Chat-Knopf dem Eingangstor Platz und kommt darunter wieder.
  const waechter = new IntersectionObserver(([x]) => document.documentElement.classList.toggle('lc-welten-da', x.isIntersecting)); waechter.observe(wurzel.querySelector('.lc-tor'));
  signal.addEventListener('abort', () => { waechter.disconnect(); document.documentElement.classList.remove('lc-welten-da'); });
  // Calli auf der Startseite: erst als Bild, dann lebendig in 3D, sobald die Seite Luft hat.
  const wecke3d = () => import('./darstellung/calli3d.js').then(({ erstelleCalliBild }) => {
    if (signal.aborted) return; const flach = wurzel.querySelector('.lc-held'); const neu = el('canvas', 'lc-held'); neu.setAttribute('aria-hidden', 'true'); neu.style.position = 'absolute'; neu.style.opacity = '0'; flach.after(neu);
    try { held = erstelleCalliBild(neu, ruhig); neu.removeAttribute('style'); flach.remove(); if (welt || figur.auf || hub.auf || ballon.auf || teller.auf || insel.auf) held.schalte(false); neu.addEventListener('webglcontextlost', () => { held = null; neu.replaceWith(flach); }); } catch (_) { neu.remove(); }
  }).catch(() => {});
  if (!navigator.connection?.saveData) (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(wecke3d, { timeout: 1500 });
  zeigeStand(); $('start').disabled = false;
  // Zurück aus Wattrennen oder Zeitbande geht es gleich wieder in die Spielwelt.
  { const adresse = new URL(window.location.href); const von = adresse.searchParams.get('von'); if (['wattrennen', 'zeitbande'].includes(von)) { adresse.searchParams.delete('von'); window.history.replaceState(window.history.state, '', adresse); if ($('ersatz').hidden) hub.oeffne(von); } }
  // Einladung: /spiel/#gruppe=CODE öffnet die Spielwelt, beigetreten wird erst mit einem Tipp.
  { const c = /^#gruppe=([A-Za-z2-9]{5})$/.exec(window.location.hash)?.[1]; if (c) { window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search); if ($('ersatz').hidden) { held?.schalte(false); hub.oeffne('', c.toUpperCase()); } } }
  if (import.meta.env.DEV) window.__lucidus = { hub, figur, ballon, teller, insel, get welt() { return welt; }, get ansicht() { return ansichtName; }, get halt() { return halt; }, stand, R, F };
  return () => { abbruch.abort(); schliesse(); held?.zerstoere(); ton.ende(); };
}

// Der ClientRouter tauscht Seiten ohne Neuladen: genau einmal starten, beim Verlassen alles stoppen.
let stoppe = null;
const pruefe = () => { const w = document.querySelector('[data-lucidus]'); if (!w || w.dataset.bereit) return; w.dataset.bereit = 'true'; stoppe = starte(w); };
document.addEventListener('astro:page-load', pruefe);
document.addEventListener('astro:before-swap', () => { stoppe?.(); stoppe = null; });
pruefe();

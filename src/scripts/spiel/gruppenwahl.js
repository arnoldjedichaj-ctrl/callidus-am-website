// Fenster „Zusammen spielen“ und die Emojis. Ohne Tippen auf „Eröffnen“ oder „Beitreten“ entsteht keine Verbindung.
import { aktuell, farbeVon } from './avatar.js';
import { EMOJIS, PLAETZE, codeOk, packeFigur, packeLage, saeubereCode, saeubereName } from './gruppe.js';

const MERKER = 'callidus.spiel.gruppe';
const merke = (code) => { try { if (code) sessionStorage.setItem(MERKER, code); else sessionStorage.removeItem(MERKER); } catch (_) { /* dann eben ohne Rückkehr */ } };
const gemerkt = () => { try { const c = sessionStorage.getItem(MERKER) || ''; return codeOk(c) ? c : ''; } catch (_) { return ''; } };

export function erstelleGruppe({ wurzel, signal, ton, stand, sichere, sage, bild, ort }) {
  const $ = (n) => wurzel.querySelector(`[data-lg="${n}"]`); const fenster = $('fenster'); const taste = $('taste'); const knopf = $('emojiknopf'); const leiste = $('emojis');
  let netz = null; let leute = []; let auf = false; let danach = null; let sucht = false; let spielt = false; let lauf = 0;
  const andere = () => leute.filter((p) => !p.ich && !p.fort && p.lage && !p.lage.spielt); const fertig = () => !netz && !sucht;
  const lage = () => packeLage(ort() || { x: 0, y: 0, z: 11, dreh: 0 }, spielt);
  function zeige() {
    taste.dataset.zahl = netz ? String(leute.length || 1) : ''; taste.setAttribute('aria-label', netz ? `Gruppe ${netz.code}, ${leute.length} von ${PLAETZE}` : 'Zusammen spielen'); knopf.hidden = !netz; if (!netz) klappe(false);
    $('ohne').hidden = Boolean(netz); $('mit').hidden = !netz; for (const n of ['neu', 'rein', 'code', 'name']) $(n).disabled = sucht;
    if (!netz) return; $('zeigecode').textContent = netz.code; $('zahl').textContent = `${leute.length} von ${PLAETZE}`;
    $('leute').replaceChildren(...leute.map((p) => { const li = document.createElement('li'); const punkt = document.createElement('i'); punkt.style.setProperty('--f', farbeVon(p.figur).f); const b = document.createElement('b'); b.textContent = p.name; const s = document.createElement('small'); s.textContent = p.ich ? 'Du' : p.fort ? '💤 kurz weg' : p.lage?.spielt ? '🎮 gerade woanders' : ''; li.append(punkt, b, s); return li; }));
  }
  const info = (t) => { $('info').textContent = t; $('info').hidden = !t; };
  function beiStand(neu) {
    const alt = leute; leute = neu; zeige(); bild()?.leute(andere());
    if (alt.length) { const kam = neu.find((p) => !p.ich && !alt.some((q) => q.id === p.id)); const ging = alt.find((p) => !p.ich && !neu.some((q) => q.id === p.id)); if (kam) { ton.spiele('sicht'); sage(`👋 ${kam.name}`, `${kam.name} ist jetzt dabei.`); } else if (ging) sage(`🚪 ${ging.name}`, `${ging.name} ist gegangen.`); }
  }
  async function verbinde(code, auchLeer = false) {
    if (!fertig()) return false; sucht = true; info(code ? 'Suche die Gruppe …' : 'Gruppe wird eröffnet …'); zeige(); const dieser = ++lauf; let neu = null; let grund = '';
    try {
      const modul = await import('./netz.js');
      neu = await modul.verbinde({
        code, auchLeer, name: saeubereName(stand.name), figur: packeFigur(aktuell()), lage: lage(), beiStand,
        beiLage: (id, l) => { const p = leute.find((q) => q.id === id); if (!p) return; const war = Boolean(p.lage) && !p.lage.spielt; const weg = Boolean(p.lage?.spielt); p.lage = l; if (war === l.spielt || !war) { bild()?.leute(andere()); if (auf) zeige(); } if (war && l.spielt) sage(`🎮 ${p.name}`, `${p.name} ist gerade in einem Spiel.`); if (weg && !l.spielt) sage(`👋 ${p.name}`, `${p.name} ist wieder da.`); bild()?.weg(id, l); },
        beiEmoji: (id, i) => { const p = andere().find((q) => q.id === id); if (!p || spielt) return; bild()?.emoji(id, i); ton.spiele('karte'); if (!auf) $('sagt').textContent = `${p.name}: ${EMOJIS[i].name}`; },
        beiEnde: (t) => { netz = null; leute = []; merke(''); bild()?.leute([]); info(t); zeige(); sage(`👥 ${t}`, t); },
      });
    } catch (f) { grund = f.fuerSpieler ? f.message : 'Das hat nicht geklappt. Prüfe die Internetverbindung.'; }
    if (dieser !== lauf || signal.aborted) { neu?.verlasse(); return false; } sucht = false; netz = neu; info(grund); if (netz) { merke(netz.code); netz.lage(lage()); } else leute = []; zeige(); return Boolean(netz);
  }
  function verlasse(vergiss = true) { lauf += 1; sucht = false; const n = netz; netz = null; leute = []; if (vergiss) merke(''); n?.verlasse(); bild()?.leute([]); info(''); zeige(); }
  function name() { stand.name = $('name').value.trim() ? saeubereName($('name').value) : ''; $('name').value = stand.name; sichere(); }
  async function oeffnen() { name(); if (await verbinde('')) { ton.spiele('sicht'); if (auf) $('teilen').focus(); } else $('neu').focus(); }
  async function beitreten() { name(); const c = saeubereCode($('code').value); $('code').value = c; if (!codeOk(c)) { info('Der Code hat 5 Zeichen.'); $('code').focus(); return; } if (await verbinde(c)) { ton.spiele('sicht'); if (auf) zu(); } else if (auf) $('code').focus(); }
  async function teile() {
    const adresse = `${window.location.origin}/spiel/#gruppe=${netz.code}`; const knopftext = $('teilen');
    if (navigator.share && window.matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: 'LUCIDUS', text: `Komm in meine Gruppe: ${netz.code}`, url: adresse }); } catch (_) { /* abgebrochen */ } return; }
    try { await navigator.clipboard.writeText(adresse); knopftext.textContent = 'Link kopiert ✓'; } catch (_) { knopftext.textContent = 'Sag einfach den Code weiter'; } setTimeout(() => { knopftext.textContent = 'Link teilen'; }, 2200);
  }
  function oeffne(zurueck, code = '') { auf = true; danach = zurueck; klappe(false); $('name').value = stand.name || ''; if (code) $('code').value = code; info(''); fenster.hidden = false; fenster.scrollTop = 0; zeige(); (netz ? $('teilen') : code ? $('rein') : $('neu')).focus({ preventScroll: true }); }
  function zu() { if (!auf) return; auf = false; fenster.hidden = true; const f = danach; danach = null; f?.(); }

  // ---- Emojis ----
  function klappe(an) { leiste.hidden = !an; knopf.setAttribute('aria-expanded', String(an)); }
  function emoji(i) { if (!netz || auf || !netz.emoji(i)) return false; bild()?.emoji('', i); ton.spiele('karte'); klappe(false); return true; }
  knopf.addEventListener('click', () => klappe(leiste.hidden), { signal }); for (const b of leiste.querySelectorAll('button')) b.addEventListener('click', () => { emoji(Number(b.dataset.i)); }, { signal });

  $('neu').addEventListener('click', oeffnen, { signal }); $('teilen').addEventListener('click', teile, { signal }); $('zu').addEventListener('click', zu, { signal }); $('raus').addEventListener('click', () => { verlasse(); $('neu').focus(); }, { signal }); $('weiter').addEventListener('click', zu, { signal });
  $('form').addEventListener('submit', (e) => { e.preventDefault(); if (fertig()) beitreten(); }, { signal }); $('code').addEventListener('input', () => { const e = $('code'); const c = saeubereCode(e.value); if (e.value !== c) e.value = c; }, { signal });
  window.addEventListener('keydown', (e) => {
    if (!auf) return; if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); zu(); return; }
    if (e.code === 'Tab') { const k = [...fenster.querySelectorAll('button,input,a')].filter((x) => !x.disabled && x.getClientRects().length); const i = k.indexOf(document.activeElement); e.preventDefault(); k[(i + (e.shiftKey ? -1 : 1) + k.length) % k.length].focus(); }
  }, { signal, capture: true });
  signal.addEventListener('abort', () => { danach = null; zu(); verlasse(false); });
  zeige();
  return {
    oeffne, zu, emoji, verlasse, get an() { return Boolean(netz); }, get leute() { return leute; }, get code() { return netz?.code || ''; }, zeigeLeute() { bild()?.leute(andere()); },
    lage() { netz?.lage(lage()); }, setzeSpielt(an) { spielt = an; netz?.lage(lage()); }, setzeFigur() { netz?.figur(packeFigur(aktuell())); },
    // Nach einem Wattrennen (eigene Seite) geht es in dieselbe Gruppe zurück.
    async kehreZurueck() { const c = gemerkt(); if (!c || !fertig()) return; if (!(await verbinde(c, true))) { merke(''); sage('👥 Gruppe nicht mehr da', 'Die Gruppe ist nicht mehr erreichbar.'); } },
  };
}

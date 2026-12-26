// Steuert die Körperwelt: laden, Eingabe, Anzeige und der Weg durch ein Tor ins Spiel.
import * as K from './koerperwelt.js';
import { erstelleEingabe } from './eingabe.js';

export function erstelleHub({ wurzel, signal, ton, stand, sichere, heute, welten, inseln, erreger, offen, naechsteWelt, ruhig, spiele, verlassen, faelltAus }) {
  const $ = (n) => wurzel.querySelector(`[data-lh="${n}"]`); const box = $('hub'); const eingabe = erstelleEingabe($('feld'), $('knauf'), signal);
  let h = null; let bild = null; let leinwand = null; let gebaut = ''; let auf = false; let rahmen = 0; let letzte = 0; let uhr = 0; let rest = 0; let bilder = 0; let dauer = 0; let lauf = 0; let hinweisEnde = 0;
  const RENNEN = { id: K.RENNTOR.id, name: 'Wattrennen', torfarbe: '#063e6b' };
  const sterne = (id) => stand.welten[id]?.sterne || [];
  const tagesstand = () => { if (stand.hub.tag !== heute()) stand.hub = { tag: heute(), funken: [], krone: false }; return stand.hub; };
  const setze = (n, t) => { const e = $(n); if (e.textContent !== t) e.textContent = t; };
  const zeigeZahlen = () => { setze('funken', `${tagesstand().funken.length}/${K.FUNKEN.length}`); setze('sterne', `${[...welten, ...inseln].reduce((n, w) => n + sterne(w.id).filter(Boolean).length, 0)}/${(welten.length + inseln.length) * 3}`); };
  const merke = () => JSON.stringify([welten.map((w, i) => [offen(i), sterne(w.id), stand.welten[w.id]?.rekord || 0]), inseln.map((w) => sterne(w.id)), Object.keys(stand.buch)]);
  const huepf = (n) => { const e = $(n).parentElement; e.classList.remove('ist-satt'); void e.offsetWidth; e.classList.add('ist-satt'); };
  function sage(zeichen, text) { setze('hinweis', zeichen); setze('ansage', text); $('hinweis').hidden = false; hinweisEnde = uhr + 2.4; }
  const raeume = () => { bild?.zerstoere(); leinwand?.remove(); bild = null; leinwand = null; gebaut = ''; };
  const messe = () => bild?.groesse(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);

  async function oeffne(von = '') {
    if (auf) return; auf = true; const dieser = ++lauf; const tag = tagesstand();
    box.hidden = false; box.classList.add('ist-laden'); $('kreis').hidden = true; $('hinweis').hidden = true; document.documentElement.classList.add('lc-spielt'); wurzel.querySelectorAll('.section').forEach((s) => { s.inert = true; });
    h = K.erstelleKoerperwelt({ tore: welten.map((w, i) => ({ id: w.id, offen: offen(i), endlos: Boolean(sterne(w.id)[0]) })), ziel: naechsteWelt().id, gesammelt: tag.funken, krone: tag.krone, von }); zeigeZahlen(); $('geste').hidden = Boolean(von); stumm = von === RENNEN.id; if (!stumm) { ton.wecke(); ton.musik('atemwege'); }
    try {
      const jetzt = merke();
      if (!bild || gebaut !== jetzt) {
        raeume(); const modul = await import('./darstellung/koerperwelt.js'); if (dieser !== lauf || signal.aborted) return;
        const neu = document.createElement('canvas'); neu.className = 'lc-leinwand'; $('feld').append(neu); let fertig;
        try { fertig = await modul.erstelleKoerperweltbild(neu, h, { welten, inseln, erreger, buch: stand.buch, sterne, rekord: (id) => stand.welten[id]?.rekord || 0, ruhig }); } catch (fehler) { neu.remove(); throw fehler; }
        if (dieser !== lauf || signal.aborted) { fertig.zerstoere(); neu.remove(); return; }
        bild = fertig; leinwand = neu; gebaut = jetzt; if (von) bild.setze(h);
        neu.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (leinwand === neu) { const war = auf; zu(); raeume(); if (war) verlassen(); } });
      } else bild.setze(h);
    } catch (fehler) { console.warn('Körperwelt nicht verfügbar.', fehler); zu(); raeume(); faelltAus(); return; }
    messe(); uhr = 0; rest = 0; letzte = 0; bilder = 0; dauer = 0; bild.zeichne(0.016); box.classList.remove('ist-laden'); $('feld').focus({ preventScroll: true }); cancelAnimationFrame(rahmen); rahmen = requestAnimationFrame(male);
  }
  function zu() { lauf += 1; auf = false; cancelAnimationFrame(rahmen); eingabe.leere(); box.hidden = true; box.classList.remove('ist-laden'); document.documentElement.classList.remove('lc-spielt'); wurzel.querySelectorAll('.section').forEach((s) => { s.inert = false; }); }

  function verarbeite(e) {
    bild.ereignis(e); const tag = stand.hub;
    if (e.art === 'sprung') ton.spiele('sprung');
    if (e.art === 'feder') ton.spiele('waffe');
    if (e.art === 'funke') { if (!tag.funken.includes(e.i)) { tag.funken.push(e.i); stand.xp += e.alle ? 11 : 1; sichere(); } ton.spiele(e.alle ? 'sicht' : 'karte'); zeigeZahlen(); huepf('funken'); if (e.alle) { K.freue(h, 3); sage('✨🏆 +10 XP', 'Alle Funken gefunden! 10 Spiel-XP extra.'); } }
    if (e.art === 'krone') { tag.krone = true; stand.xp += 10; sichere(); ton.spiele('sieg'); K.freue(h, 5); sage('👑 +10 XP', 'Du hast die Krone! 10 Spiel-XP.'); }
    if (e.art === 'zu') { const i = welten.findIndex((w) => w.id === e.id); ton.spiele('leer'); K.staune(h); sage(`🔒➜👑 ${erreger[welten[i - 1].boss].boss.name}`, `${welten[i].name} ist noch verschlossen. Besiege zuerst: ${erreger[welten[i - 1].boss].boss.name}.`); }
    if (e.art === 'tor') durchs([...welten, ...inseln, RENNEN].find((w) => w.id === e.id), e.modus);
  }
  function durchs(welt, modus = 'welt') {
    ton.spiele('schutz'); const k = $('kreis'); k.style.setProperty('--farbe', welt.torfarbe || welt.farben.boden); setze('kreisname', modus === 'endlos' ? `∞ ${welt.name}` : welt.name); k.hidden = false; const dieser = lauf;
    setTimeout(() => { if (dieser !== lauf || signal.aborted) return; zu(); spiele(welt, modus); }, ruhig ? 250 : 750);
  }
  function male(t) {
    if (!auf) return; rahmen = requestAnimationFrame(male); const roh = letzte ? (t - letzte) / 1000 : 0; letzte = t; const dt = Math.min(roh, 0.05); uhr += dt; rest += dt;
    while (rest >= 1 / 60) { rest -= 1 / 60; K.schritt(h, 1 / 60, eingabe.lies()); }
    for (const e of K.holeEreignisse(h)) verarbeite(e); if (!auf) return;
    if (hinweisEnde && uhr > hinweisEnde) { hinweisEnde = 0; $('hinweis').hidden = true; } if (h.gelaufen > 1) $('geste').hidden = true;
    if (roh > 0 && roh < 0.4) { bilder += 1; dauer += roh; if (bilder >= 90) { if (dauer / bilder > 0.036 && bild.vereinfache()) messe(); bilder = 0; dauer = 0; } }
    bild.zeichne(uhr);
  }
  const springe = () => { if (auf && bild) K.springe(h); };
  $('sprung').addEventListener('pointerdown', (e) => { e.preventDefault(); springe(); }, { signal }); $('sprung').addEventListener('click', (e) => { if (e.detail === 0) springe(); }, { signal });
  $('raus').addEventListener('click', () => { zu(); ton.musik(null); raeume(); verlassen(); }, { signal });
  window.addEventListener('keydown', (e) => {
    if (!auf || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape') { e.preventDefault(); $('raus').click(); } else if (e.code === 'Space') { if (e.target.closest?.('button')) return; e.preventDefault(); if (!e.repeat) springe(); } else if (eingabe.taste(e)) e.preventDefault();
  }, { signal });
  window.addEventListener('resize', messe, { signal });
  // Wer direkt aus dem Wattrennen kommt, hat hier noch nichts berührt: Ton erst mit der ersten Berührung.
  let stumm = false; const wecke = () => { if (stumm && auf) { stumm = false; ton.wecke(); ton.musik('atemwege'); } };
  window.addEventListener('pointerdown', wecke, { signal }); window.addEventListener('keydown', wecke, { signal });
  document.addEventListener('visibilitychange', () => { if (auf) ton.musik(document.hidden ? null : 'atemwege'); }, { signal });
  signal.addEventListener('abort', () => { zu(); raeume(); });
  return { oeffne, get auf() { return auf; }, get h() { return h; }, get bild() { return bild; } };
}

// Steuert den Atem-Ballon: Anleitung, Fahrt, Pause und Ankunft.
import * as A from './ballon.js';

export function erstelleAtemballon({ wurzel, signal, ton, stand, sichere, heute, ruhig, zurueck }) {
  const $ = (n) => wurzel.querySelector(`[data-la="${n}"]`); const box = $('ballon'); const ring = $('ring');
  let w = null; let bild = null; let leinwand = null; let auf = false; let halt = ''; let haelt = false; let rahmen = 0; let letzte = 0; let uhr = 0; let rest = 0; let bilder = 0; let dauer = 0; let lauf = 0; let malt = null; let frei = 0;
  const setze = (n, t) => { const e = $(n); if (e.textContent !== t) e.textContent = t; };
  const messe = () => bild?.groesse(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
  function fenster(n) { halt = n; haelt = false; frei = performance.now() + 350; for (const f of ['anleitung', 'pause', 'ende']) $(f).hidden = f !== n; ton.atem.leise(Boolean(n)); if (n) $(n).querySelector('.lc-haupt').focus({ preventScroll: true }); else $('feld').focus({ preventScroll: true }); }
  const tonknopf = () => { $('ton').setAttribute('aria-pressed', String(stand.ton)); $('ton').setAttribute('aria-label', stand.ton ? 'Ton ausschalten' : 'Ton einschalten'); };
  function neu() { w = A.erstelleFlug({ stufe: stand.stufe }); uhr = 0; rest = 0; letzte = 0; bilder = 0; dauer = 0; setze('lichter', '0'); $('weg').style.setProperty('--weg', 0); bild?.neustart(w); }

  async function oeffne() {
    if (auf) return; auf = true; const dieser = ++lauf; box.hidden = false; box.classList.add('ist-laden'); for (const f of ['anleitung', 'pause', 'ende']) $(f).hidden = true; document.documentElement.classList.add('lc-spielt'); wurzel.querySelectorAll('.section').forEach((s) => { s.inert = true; }); neu(); tonknopf(); ton.wecke(); ton.musik(null); ton.atem.start();
    try {
      const [modul, form] = await Promise.all([import('./darstellung/ballon.js'), import('./darstellung/ballonform.js')]); if (dieser !== lauf || signal.aborted) return; malt = form.zeichneBallonbild;
      const neue = document.createElement('canvas'); neue.className = 'lc-leinwand'; $('feld').append(neue); let fertig; try { fertig = await modul.erstelleBallonbild(neue, w, ruhig); } catch (fehler) { neue.remove(); throw fehler; }
      if (dieser !== lauf || signal.aborted) { fertig.zerstoere(); neue.remove(); return; }
      bild = fertig; leinwand = neue; neue.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (leinwand === neue && auf) { zu(); zurueck(); } });
    } catch (fehler) { console.warn('Atem-Ballon nicht verfügbar.', fehler); if (dieser === lauf) { zu(); zurueck(); } return; }
    messe(); bild.zeichne(0.016, false); box.classList.remove('ist-laden');
    if (stand.gesehen.includes('anleitung-ballon')) fenster(''); else { stand.gesehen.push('anleitung-ballon'); sichere(); fenster('anleitung'); }
    cancelAnimationFrame(rahmen); rahmen = requestAnimationFrame(male);
  }
  function zu() { lauf += 1; auf = false; haelt = false; halt = ''; cancelAnimationFrame(rahmen); ton.atem.stopp(); bild?.zerstoere(); leinwand?.remove(); bild = null; leinwand = null; w = null; box.hidden = true; box.classList.remove('ist-laden'); document.documentElement.classList.remove('lc-spielt'); wurzel.querySelectorAll('.section').forEach((s) => { s.inert = false; }); }
  const heim = () => { if (!auf) return; zu(); zurueck(); };

  function verarbeite(e) {
    bild.ereignis(e);
    if (e.art === 'zug') ton.atem.zug(e.nr, e.ein, e.aus);
    if (e.art === 'licht' || e.art === 'stern') { ton.atem.glocke(e.hoehe, e.art === 'stern'); setze('lichter', String(w.geholt)); }
    if (e.art === 'ende') { ton.spiele('sieg'); const dieser = lauf; setTimeout(() => { if (dieser === lauf && w?.phase === 'fertig') lande(); }, 1600); }
  }
  function lande() {
    const xp = A.berechneXp(w); const sterne = A.berechneSterne(w); const alt = stand.welten.ballon || {}; const ruhige = w.zuege.filter((z) => z.geholt / z.da >= 0.75).length;
    stand.welten.ballon = { sterne: sterne.map((x, i) => x || Boolean(alt.sterne?.[i])), rekord: Math.max(alt.rekord || 0, w.geholt) }; stand.xp += xp; stand.runden += 1; stand.kraefte.geist = (stand.kraefte.geist || 0) + Math.floor(ruhige / 2);
    if (!stand.tage.includes(heute())) stand.tage = [...stand.tage, heute()].slice(-400); sichere();
    ['Angekommen', 'Die Hälfte der Lichter geholt', 'Fast alle Lichter geholt'].forEach((t, i) => { const li = $('endsterne').children[i]; li.textContent = `${sterne[i] ? '★' : '☆'} ${t}`; li.classList.toggle('ist-an', sterne[i]); });
    setze('endxp', `+${xp}`); setze('endlichter', `${w.geholt} von ${w.lichter.length}`); setze('endruhig', `${ruhige} von ${w.zuege.length}`); fenster('ende');
  }
  function male(t) {
    if (!auf) return; rahmen = requestAnimationFrame(male); const roh = letzte ? (t - letzte) / 1000 : 0; letzte = t; const dt = Math.min(roh, 0.05);
    if (halt === 'anleitung') malt($('demo'), ruhig ? 1.4 : t / 1000);
    if (halt && halt !== 'ende') return; uhr += dt; rest += dt;
    while (rest >= 1 / 60) { rest -= 1 / 60; A.schritt(w, 1 / 60, haelt); }
    for (const e of A.holeEreignisse(w)) verarbeite(e);
    const lage = A.spur(w, w.zeit); const ein = lage.ein || Boolean(lage.bald); ring.dataset.phase = w.phase === 'fertig' ? 'weg' : ein ? 'ein' : 'aus'; ring.classList.toggle('ist-gut', ein === haelt); ring.classList.toggle('ist-neu', lage.zug < 2); ring.style.setProperty('--voll', (0.62 + lage.hoehe * 0.38).toFixed(3)); setze('wort', ein ? 'Ein' : 'Aus'); $('weg').style.setProperty('--weg', A.fortschritt(w).toFixed(4)); ton.atem.wind(Math.abs(w.tempo) * 2.6, w.hoehe);
    if (roh > 0 && roh < 0.4) { bilder += 1; dauer += roh; if (bilder >= 90) { if (dauer / bilder > 0.036 && bild.vereinfache()) messe(); bilder = 0; dauer = 0; } }
    bild.zeichne(uhr, haelt);
  }
  const pausiere = () => { if (auf && bild && !halt && w.phase === 'laeuft') fenster('pause'); }; const weiter = () => { if (performance.now() < frei) return; letzte = 0; fenster(''); };
  const feld = $('feld'); let zeiger = null;
  feld.addEventListener('pointerdown', (e) => { if (halt || zeiger !== null || e.button > 0) return; e.preventDefault(); zeiger = e.pointerId; haelt = true; try { feld.setPointerCapture(e.pointerId); } catch (_) { /* Zeiger schon weg */ } }, { signal });
  for (const art of ['pointerup', 'pointercancel', 'lostpointercapture']) feld.addEventListener(art, (e) => { if (e.pointerId === zeiger) { zeiger = null; haelt = false; } }, { signal });
  feld.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  const HALTEN = ['Space', 'ArrowUp', 'KeyW'];
  window.addEventListener('keydown', (e) => {
    if (!auf || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (halt === 'pause' || halt === 'anleitung') weiter(); else if (halt === 'ende') heim(); else pausiere(); return; }
    if (e.code === 'Tab' && halt) { const k = [...$(halt).querySelectorAll('button')]; const i = k.indexOf(document.activeElement); e.preventDefault(); k[(i + (e.shiftKey ? -1 : 1) + k.length) % k.length]?.focus(); return; }
    if (!halt && HALTEN.includes(e.code) && !(e.code === 'Space' && e.target.closest?.('button'))) { e.preventDefault(); haelt = true; }
  }, { signal });
  window.addEventListener('keyup', (e) => { if (HALTEN.includes(e.code) && zeiger === null) haelt = false; }, { signal });
  const klick = (n, f) => $(n).addEventListener('click', f, { signal }); klick('los', weiter); klick('weiter', weiter); klick('pauseknopf', pausiere); klick('beenden', heim); klick('heim', heim); klick('nochmal', () => { if (performance.now() < frei) return; neu(); fenster(''); });
  klick('ton', () => { stand.ton = !stand.ton; stand.musik = stand.ton; ton.setze(stand.ton); ton.setzeMusik(stand.musik); sichere(); tonknopf(); wurzel.dispatchEvent(new Event('lc-ton')); });
  window.addEventListener('resize', messe, { signal }); document.addEventListener('visibilitychange', () => { if (document.hidden) pausiere(); }, { signal }); window.addEventListener('blur', pausiere, { signal }); signal.addEventListener('abort', () => { if (auf) zu(); });
  return { oeffne, get auf() { return auf; }, get w() { return w; }, halte(x) { haelt = x; } };
}

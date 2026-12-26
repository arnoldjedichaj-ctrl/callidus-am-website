// Steuert den Teller-Turm: Anleitung, Spiel, Pause und Ergebnis.
import * as T from './teller.js';

export function erstelleTellerturm({ wurzel, signal, ton, stand, sichere, heute, ruhig, zurueck }) {
  const $ = (n) => wurzel.querySelector(`[data-lt="${n}"]`); const box = $('teller'); const feld = $('feld');
  let w = null; let bild = null; let leinwand = null; let auf = false; let halt = ''; let rahmen = 0; let letzte = 0; let uhr = 0; let rest = 0; let bilder = 0; let dauer = 0; let lauf = 0; let malt = null; let frei = 0; let kettenEnde = 0;
  const setze = (n, t) => { const e = $(n); if (e.textContent !== t) e.textContent = t; }; const zucke = (e, k) => { e.classList.remove(k); void e.offsetWidth; e.classList.add(k); };
  const messe = () => bild?.groesse(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
  function fenster(n) { halt = n; frei = performance.now() + 350; for (const f of ['anleitung', 'pause', 'ende']) $(f).hidden = f !== n; ton.stimmung({ leise: Boolean(n) }); if (n) [...$(n).querySelectorAll('.lc-haupt')].find((b) => !b.hidden)?.focus({ preventScroll: true }); else feld.focus({ preventScroll: true }); }
  const tonknopf = () => { $('ton').setAttribute('aria-pressed', String(stand.ton)); $('ton').setAttribute('aria-label', stand.ton ? 'Ton ausschalten' : 'Ton einschalten'); };
  // Der Teller unten links füllt sich Stück für Stück. Halb grün, ein Viertel gold, ein Viertel blau.
  function zeigeTeller() {
    const z = T.soll(w); const n = T.summe(z); const farbe = { g: '#35c04e', k: '#ffb52e', e: '#3f8cff' }; const teile = []; let i = 0;
    for (const [k, um] of [['k', false], ['e', false], ['g', false]]) for (let j = 0; j < z[k]; j += 1) { const voll = um ? j >= z[k] - w.voll[k] : j < w.voll[k]; teile.push(`${voll ? farbe[k] : `color-mix(in srgb,${farbe[k]} 24%,#fff)`} ${i / n * 360 + 1.2}deg ${(i + 1) / n * 360 - 1.2}deg`, `#fff ${(i + 1) / n * 360 - 1.2}deg ${(i + 1) / n * 360 + 1.2}deg`); i += 1; }
    $('kreis').style.background = `conic-gradient(${teile.join(',')})`; for (const k of ['g', 'k', 'e']) { const b = $(`gruppe-${k}`); b.classList.toggle('ist-voll', w.voll[k] >= z[k]); }
    $('kreis').setAttribute('aria-label', `Gemüse und Obst ${w.voll.g} von ${z.g}, Vollkorn ${w.voll.k} von ${z.k}, Eiweiß ${w.voll.e} von ${z.e}`);
    setze('herzen', '❤️'.repeat(w.herzen) + '🤍'.repeat(w.s.herzen - w.herzen)); [...$('stufen').children].forEach((e, j) => { e.classList.toggle('ist-fertig', j < w.fertig); e.classList.toggle('ist-dran', j === w.teller && w.fertig <= j); });
  }
  function neu() { w = T.erstelleTurm({ stufe: stand.stufe }); uhr = 0; rest = 0; letzte = 0; bilder = 0; dauer = 0; kettenEnde = 0; $('kette').hidden = true; $('finger').hidden = false; zeigeTeller(); bild?.neustart(w); }

  async function oeffne() {
    if (auf) return; auf = true; const dieser = ++lauf; box.hidden = false; box.classList.add('ist-laden'); for (const f of ['anleitung', 'pause', 'ende']) $(f).hidden = true; document.documentElement.classList.add('lc-spielt'); wurzel.querySelectorAll('.section').forEach((s) => { s.inert = true; }); neu(); tonknopf(); ton.wecke(); ton.musik('darm');
    try {
      const [modul, form] = await Promise.all([import('./darstellung/teller.js'), import('./darstellung/speisen.js')]); if (dieser !== lauf || signal.aborted) return; malt = form.zeichneTellerbild;
      const neue = document.createElement('canvas'); neue.className = 'lc-leinwand'; feld.append(neue); let fertig; try { fertig = await modul.erstelleTellerbild(neue, w, ruhig); } catch (fehler) { neue.remove(); throw fehler; }
      if (dieser !== lauf || signal.aborted) { fertig.zerstoere(); neue.remove(); return; }
      bild = fertig; leinwand = neue; neue.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (leinwand === neue && auf) { zu(); zurueck(); } });
    } catch (fehler) { console.warn('Teller-Turm nicht verfügbar.', fehler); if (dieser === lauf) { zu(); zurueck(); } return; }
    messe(); bild.zeichne(0.016); box.classList.remove('ist-laden');
    if (stand.gesehen.includes('anleitung-teller')) fenster(''); else { stand.gesehen.push('anleitung-teller'); sichere(); fenster('anleitung'); }
    cancelAnimationFrame(rahmen); rahmen = requestAnimationFrame(male);
  }
  function zu() { lauf += 1; auf = false; halt = ''; cancelAnimationFrame(rahmen); ton.musik(null); bild?.zerstoere(); leinwand?.remove(); bild = null; leinwand = null; w = null; box.hidden = true; box.classList.remove('ist-laden'); document.documentElement.classList.remove('lc-spielt'); wurzel.querySelectorAll('.section').forEach((s) => { s.inert = false; }); }
  const heim = () => { if (!auf) return; zu(); zurueck(); };

  function verarbeite(e) {
    bild.ereignis(e); if (e.art === 'los') ton.spiele('lenken');
    if (e.art === 'stapel') { ton.stapel(e.genau ? e.kette : 0); if (e.gruppe) zucke($(`gruppe-${e.kat}`), 'ist-neu'); if (e.genau && e.kette > 1) { setze('kette', `×${e.kette}`); $('kette').hidden = false; zucke($('kette'), 'ist-da'); kettenEnde = uhr + 1.1; } if (w.gestapelt > 2) $('finger').hidden = true; }
    if (e.art === 'suess' || e.art === 'zuviel') { ton.spiele('riskant'); zucke($('kreis').parentElement, 'ist-leer'); }
    if (e.art === 'daneben') { ton.spiele('entkommen'); zucke($('herzen'), 'ist-leer'); }
    if (e.art === 'teller') ton.spiele(e.boss ? 'bossweg' : 'aufstieg'); if (e.art === 'boss') { ton.stimmung({ boss: true }); ton.spiele('elite'); } if (e.art === 'luft') ton.spiele('schild'); if (e.art === 'wind') ton.spiele('stroemung');
    if (e.art !== 'los' && e.art !== 'luft') zeigeTeller();
    if (e.art === 'ende') { ton.stimmung({ boss: false }); ton.spiele(e.gewonnen ? 'sieg' : 'aus'); const dieser = lauf; const dies = w; setTimeout(() => { if (dieser === lauf && w === dies) ergebnis(e.gewonnen); }, e.gewonnen ? 2600 : 1100); }
  }
  function ergebnis(gewonnen) {
    const xp = T.berechneXp(w); const sterne = T.berechneSterne(w); const alt = stand.welten.teller || {}; const rekord = w.punkte > (alt.rekord || 0);
    stand.welten.teller = { sterne: sterne.map((x, i) => x || Boolean(alt.sterne?.[i])), rekord: Math.max(alt.rekord || 0, w.punkte) }; stand.xp += xp; stand.runden += 1; stand.siege += gewonnen ? 1 : 0; stand.kraefte.koerper = (stand.kraefte.koerper || 0) + w.fertig;
    if (!stand.tage.includes(heute())) stand.tage = [...stand.tage, heute()].slice(-400); sichere();
    setze('endtitel', gewonnen ? 'Heißhunger gezähmt!' : 'Hoppla, zu viel daneben!'); ['Alle fünf Teller geschafft', 'Höchstens ein Herz verloren', 'Die Hälfte genau getroffen'].forEach((t, i) => { const li = $('endsterne').children[i]; li.textContent = `${sterne[i] ? '★' : '☆'} ${t}`; li.classList.toggle('ist-an', sterne[i]); });
    setze('endxp', `+${xp}`); setze('endpunkte', `${w.punkte}${rekord ? ' 🏆' : ''}`); setze('endteller', `${w.fertig} von 5`); fenster('ende');
  }
  function male(t) {
    if (!auf) return; rahmen = requestAnimationFrame(male); const roh = letzte ? (t - letzte) / 1000 : 0; letzte = t; const dt = Math.min(roh, 0.05);
    if (halt === 'anleitung') malt($('demo'), ruhig ? 5.2 : t / 1000); if (halt && halt !== 'ende') return; uhr += dt; rest += dt;
    while (rest >= 1 / 60) { rest -= 1 / 60; T.schritt(w, 1 / 60); } for (const e of T.holeEreignisse(w)) verarbeite(e);
    if (kettenEnde && uhr > kettenEnde) { kettenEnde = 0; $('kette').hidden = true; }
    if (roh > 0 && roh < 0.4) { bilder += 1; dauer += roh; if (bilder >= 90) { if (dauer / bilder > 0.036 && bild.vereinfache()) messe(); bilder = 0; dauer = 0; } } bild.zeichne(uhr);
  }
  const lasse = () => { if (auf && bild && !halt) T.lasse(w); };
  const pausiere = () => { if (auf && bild && !halt && w.phase === 'laeuft') fenster('pause'); }; const weiter = () => { if (performance.now() < frei) return; letzte = 0; fenster(''); };
  feld.addEventListener('pointerdown', (e) => { if (halt || e.button > 0) return; e.preventDefault(); lasse(); }, { signal }); feld.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  window.addEventListener('keydown', (e) => {
    if (!auf || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (halt === 'pause' || halt === 'anleitung') weiter(); else if (halt === 'ende') heim(); else pausiere(); return; }
    if (e.code === 'Tab' && halt) { const k = [...$(halt).querySelectorAll('button,a')]; const i = k.indexOf(document.activeElement); e.preventDefault(); k[(i + (e.shiftKey ? -1 : 1) + k.length) % k.length]?.focus(); return; }
    if (!halt && ['Space', 'ArrowDown', 'KeyS'].includes(e.code) && !(e.code === 'Space' && e.target.closest?.('button'))) { e.preventDefault(); if (!e.repeat) lasse(); }
  }, { signal });
  const klick = (n, f) => $(n).addEventListener('click', f, { signal }); klick('los', weiter); klick('weiter', weiter); klick('pauseknopf', pausiere); klick('beenden', heim); klick('heim', heim); klick('nochmal', () => { if (performance.now() < frei) return; ton.musik('darm'); neu(); fenster(''); });
  klick('ton', () => { stand.ton = !stand.ton; stand.musik = stand.ton; ton.setze(stand.ton); ton.setzeMusik(stand.musik); sichere(); tonknopf(); wurzel.dispatchEvent(new Event('lc-ton')); });
  window.addEventListener('resize', messe, { signal }); document.addEventListener('visibilitychange', () => { if (document.hidden) pausiere(); }, { signal }); window.addEventListener('blur', pausiere, { signal }); signal.addEventListener('abort', () => { if (auf) zu(); });
  return { oeffne, get auf() { return auf; }, get w() { return w; } };
}

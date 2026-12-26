// Steuert die kleinen Inselspiele: Anleitung, Spiel, Pause und Ergebnis. Regeln und Bild bringt jedes Spiel selbst mit.
import daten from '../../data/spiel-inseln.json';
import { erstelleEingabe } from './eingabe.js';
const SPIELE = {
  puls: { regeln: () => import('./puls.js'), bild: () => import('./darstellung/puls.js'), kraft: 'sport' },
  kraft: { regeln: () => import('./kraftwerk.js'), bild: () => import('./darstellung/kraftwerk.js'), kraft: 'sport', musik: 'haut' },
  schlaf: { regeln: () => import('./schlaf.js'), bild: () => import('./darstellung/schlaf.js'), kraft: 'geist', musik: 'atemwege', ziel: true },
  zucker: { regeln: () => import('./zucker.js'), bild: () => import('./darstellung/zucker.js'), kraft: 'koerper', musik: 'darm', ziel: true },
  labor: { regeln: () => import('./labor.js'), bild: () => import('./darstellung/labor.js'), kraft: 'zukunft', musik: 'blut', ziel: true },
  // steuern: 'lauf' heißt ziehen wie ein Steuerknüppel, 'dreh' heißt den Turm mit dem Finger drehen.
  murmel: { regeln: () => import('./murmel.js'), bild: () => import('./darstellung/murmel.js'), kraft: 'geist', musik: 'atemwege', steuern: 'lauf' },
  wolken: { regeln: () => import('./wolken.js'), bild: () => import('./darstellung/wolken.js'), kraft: 'sport', musik: 'darm', steuern: 'lauf', sprung: true },
  helix: { regeln: () => import('./helix.js'), bild: () => import('./darstellung/helix.js'), kraft: 'sport', musik: 'blut', steuern: 'dreh' },
};
export const INSELSPIELE = Object.keys(SPIELE);

export function erstelleInselspiel({ wurzel, signal, ton, stand, sichere, heute, ruhig, zurueck }) {
  const $ = (n) => wurzel.querySelector(`[data-ls="${n}"]`); const box = $('spiel'); const feld = $('feld'); const kurz = document.documentElement;
  let id = ''; let R = null; let w = null; let bild = null; let leinwand = null; let auf = false; let halt = ''; let rahmen = 0; let letzte = 0; let uhr = 0; let rest = 0; let bilder = 0; let dauer = 0; let lauf = 0; let malt = null; let frei = 0; let kettenEnde = 0; let zeiger = null; let eingabe = null; let griff = null;
  const setze = (n, t) => { const e = $(n); if (e.textContent !== t) e.textContent = t; }; const zucke = (e, k) => { e.classList.remove(k); void e.offsetWidth; e.classList.add(k); }; const el = (art, text, klasse) => { const e = document.createElement(art); if (text !== undefined) e.textContent = text; if (klasse) e.className = klasse; return e; };
  const messe = () => bild?.groesse(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
  function fenster(n) { halt = n; eingabe?.leere(); frei = performance.now() + 350; for (const f of ['anleitung', 'pause', 'ende']) $(f).hidden = f !== n; ton.stimmung({ leise: Boolean(n) }); if (n) $(n).querySelector('.lc-haupt').focus({ preventScroll: true }); else feld.focus({ preventScroll: true }); }
  const tonknopf = () => { $('ton').setAttribute('aria-pressed', String(stand.ton)); $('ton').setAttribute('aria-label', stand.ton ? 'Ton ausschalten' : 'Ton einschalten'); };
  function zeigeStand() { setze('herzen', '❤️'.repeat(w.herzen) + '🤍'.repeat(Math.max(0, w.herzenMax - w.herzen))); }
  function beschrifte() { // Alle Texte stehen in spiel-inseln.json.
    const d = daten[id]; for (const n of ['name', 'name2']) setze(n, d.name); setze('satz', d.satz); setze('laden', d.laden); setze('ziel', d.zeichen); setze('finger', d.finger || '👆'); box.setAttribute('aria-label', `${d.name}: ${d.satz}`); $('demo').setAttribute('aria-label', d.demo);
    for (const n of ['hilfe1', 'hilfe2']) $(n).replaceChildren(...d.hilfe.map(([z, t]) => { const li = el('li'); li.append(el('i', z), el('span', t)); return li; })); const q = $('quelle'); q.hidden = !d.quelle; $('regel').hidden = !d.regel; if (d.quelle) { q.textContent = `Quelle: ${d.quelle.name}`; q.href = d.quelle.url; } setze('regel', d.regel || '');
  }
  function neu() { w = R.erstelle({ stufe: stand.stufe }); uhr = 0; rest = 0; letzte = 0; bilder = 0; dauer = 0; kettenEnde = 0; zeiger = null; $('kette').hidden = true; $('finger').hidden = false; $('extra').replaceChildren(); zeigeStand(); bild?.neustart(w, $('extra')); }

  async function oeffne(neueId) {
    if (auf) return; auf = true; id = neueId; const s = SPIELE[id]; const dieser = ++lauf; $('sprung').hidden = !s.sprung; if (s.steuern) steuere(s.steuern); box.dataset.spiel = id; beschrifte(); box.hidden = false; box.classList.add('ist-laden'); for (const f of ['anleitung', 'pause', 'ende']) $(f).hidden = true; $('extra').replaceChildren(); setze('herzen', ''); $('kette').hidden = true; $('finger').hidden = true; kurz.classList.add('lc-spielt'); wurzel.querySelectorAll('.section').forEach((x) => { x.inert = true; }); tonknopf(); ton.wecke(); ton.musik(s.musik || null);
    try {
      const [regeln, modul, vorschau] = await Promise.all([s.regeln(), s.bild(), import('./darstellung/vorschau.js')]); if (dieser !== lauf || signal.aborted) return; R = regeln; malt = vorschau.VORSCHAU[id]; neu();
      const neue = document.createElement('canvas'); neue.className = 'lc-leinwand'; feld.append(neue); let fertig; try { fertig = await modul.erstelleBild(neue, w, ruhig); } catch (fehler) { neue.remove(); throw fehler; }
      if (dieser !== lauf || signal.aborted) { fertig.zerstoere(); neue.remove(); return; }
      bild = fertig; leinwand = neue; neue.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (leinwand === neue && auf) heim(); });
    } catch (fehler) { console.warn('Inselspiel nicht verfügbar.', fehler); if (dieser === lauf) heim(); return; }
    messe(); bild.neustart(w, $('extra')); bild.zeichne(0.016); box.classList.remove('ist-laden'); const merk = `anleitung-${id}`; if (stand.gesehen.includes(merk)) fenster(''); else { stand.gesehen.push(merk); sichere(); fenster('anleitung'); }
    cancelAnimationFrame(rahmen); rahmen = requestAnimationFrame(male);
  }
  // Nur für Spiele mit Steuerung: Der Knüppel hört auf dasselbe Feld und wird beim Verlassen wieder abgemeldet.
  function steuere(art) { griff = new AbortController(); eingabe = erstelleEingabe(feld, $('knauf'), griff.signal); if (art !== 'dreh') return; let x0 = 0; eingabe.ziehmodus((was, x) => { if (was === 'an') x0 = x; if (was === 'zug' && w && !halt) { R.drehe(w, (x - x0) * 0.0095); x0 = x; } }); }
  function zu() { eingabe?.leere(); griff?.abort(); griff = null; eingabe = null; lauf += 1; auf = false; halt = ''; cancelAnimationFrame(rahmen); ton.musik(null); bild?.zerstoere(); leinwand?.remove(); bild = null; leinwand = null; w = null; box.hidden = true; box.classList.remove('ist-laden'); kurz.classList.remove('lc-spielt'); wurzel.querySelectorAll('.section').forEach((x) => { x.inert = false; }); }
  const heim = () => { if (!auf) return; const von = id; zu(); zurueck(von); };

  function verarbeite(e) {
    if (e.art === 'takt') { ton.takt(e.nr, e.warte, e.abschnitt); return; } bild.ereignis(e); if (e.klang) ton.spiele(e.klang); if (e.stapel !== undefined) ton.stapel(e.stapel); if (e.art === 'boss' || e.boss) ton.stimmung({ boss: true });
    if (e.herz || e.art === 'herz') { zeigeStand(); if (e.herz) zucke($('herzen'), 'ist-leer'); } if (e.kette > 1) { setze('kette', `×${e.kette}`); $('kette').hidden = false; zucke($('kette'), 'ist-da'); kettenEnde = uhr + 1; } if (w.punkte > 40) $('finger').hidden = true;
    if (e.art === 'ende') { ton.stimmung({ boss: false }); ton.spiele(e.gewonnen ? 'sieg' : 'aus'); $('finger').hidden = true; const dieser = lauf; const dies = w; setTimeout(() => { if (dieser === lauf && w === dies) ergebnis(e.gewonnen); }, e.gewonnen ? 2600 : 1200); }
  }
  function ergebnis(gewonnen) {
    const d = daten[id]; const xp = R.berechneXp(w); const sterne = R.berechneSterne(w); const alt = stand.welten[id] || {}; const rekord = w.punkte > (alt.rekord || 0); const k = SPIELE[id].kraft;
    stand.welten[id] = { sterne: sterne.map((x, i) => x || Boolean(alt.sterne?.[i])), rekord: Math.max(alt.rekord || 0, w.punkte) }; stand.xp += xp; stand.runden += 1; stand.siege += gewonnen ? 1 : 0; stand.kraefte[k] = (stand.kraefte[k] || 0) + (gewonnen ? 5 : 2); if (!stand.tage.includes(heute())) stand.tage = [...stand.tage, heute()].slice(-400); sichere();
    setze('endtitel', gewonnen ? d.sieg : d.aus); $('endsterne').replaceChildren(...d.sterne.map((t, i) => el('li', `${sterne[i] ? '★' : '☆'} ${t}`, sterne[i] ? 'ist-an' : '')));
    $('werte').replaceChildren(...[['Spiel-XP', `+${xp}`], ...R.werte(w).map(([n, x]) => [n, `${x}${n === 'Punkte' && rekord ? ' 🏆' : ''}`])].map(([n, x]) => { const q = el('div'); q.append(el('dt', n), el('dd', x)); return q; })); fenster('ende');
  }
  function male(t) {
    if (!auf) return; rahmen = requestAnimationFrame(male); const roh = letzte ? (t - letzte) / 1000 : 0; letzte = t; const dt = Math.min(roh, 0.05);
    if (halt === 'anleitung') malt($('demo'), ruhig ? 2.4 : t / 1000); if (halt && halt !== 'ende') return; uhr += dt; rest += dt;
    if (eingabe) R.lenke(w, eingabe.lies()); while (rest >= 1 / 60) { rest -= 1 / 60; R.schritt(w, 1 / 60); } for (const e of R.holeEreignisse(w)) verarbeite(e);
    $('balken').style.transform = `scaleX(${R.fortschritt(w).toFixed(3)})`; if (kettenEnde && uhr > kettenEnde) { kettenEnde = 0; $('kette').hidden = true; }
    if (roh > 0 && roh < 0.4) { bilder += 1; dauer += roh; if (bilder >= 90) { if (dauer / bilder > 0.036 && bild.vereinfache()) messe(); bilder = 0; dauer = 0; } } bild.zeichne(uhr, zeiger);
  }
  const pausiere = () => { if (auf && bild && !halt && w.phase === 'laeuft') fenster('pause'); }; const weiter = () => { if (performance.now() < frei) return; letzte = 0; fenster(''); };
  const treffe = (px, py) => { const q = bild.treffe(px / window.innerWidth, py / window.innerHeight); if (q !== null && q !== undefined) R.tippe(w, q); };
  feld.addEventListener('pointerdown', (e) => { if (halt || !bild || e.button > 0 || eingabe) return; e.preventDefault(); zeiger = null; if (SPIELE[id].ziel) treffe(e.clientX, e.clientY); else R.tippe(w); }, { signal }); feld.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  // Mit der Tastatur: Pfeile wandern von Ziel zu Ziel, die Leertaste tippt.
  function wandere(dx, dy) { const l = R.ziele(w); if (!l.length) return; const hier = l.find((q) => q.id === zeiger); if (!hier) { zeiger = l[0].id; return; } let best = null; let weit = 1e9; for (const q of l) { const a = (q.x - hier.x) * dx + (q.y - hier.y) * dy; if (q === hier || a <= 0.01) continue; const m = Math.hypot(q.x - hier.x, q.y - hier.y) * 2 - a; if (m < weit) { weit = m; best = q; } } if (best) zeiger = best.id; }
  window.addEventListener('keydown', (e) => {
    if (!auf || !bild || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (halt === 'pause' || halt === 'anleitung') weiter(); else if (halt === 'ende') heim(); else pausiere(); return; }
    if (e.code === 'Tab' && halt) { const k = [...$(halt).querySelectorAll('button,a')]; const i = k.indexOf(document.activeElement); e.preventDefault(); k[(i + (e.shiftKey ? -1 : 1) + k.length) % k.length]?.focus(); return; } if (halt || (e.code === 'Space' && e.target.closest?.('button'))) return;
    if (eingabe?.taste(e)) { e.preventDefault(); return; }
    const pfeil = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, 1], KeyS: [0, -1] }[e.code];
    if (SPIELE[id].ziel && pfeil) { e.preventDefault(); wandere(...pfeil); } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp') { e.preventDefault(); if (e.repeat) return; if (!SPIELE[id].ziel) R.tippe(w); else { const q = R.ziele(w).find((x) => x.id === zeiger) || R.ziele(w)[0]; if (q) R.tippe(w, id === 'schlaf' ? { x: q.x, y: q.y } : q.id); } }
  }, { signal });
  const klick = (n, f) => $(n).addEventListener('click', f, { signal }); klick('los', weiter); klick('weiter', weiter); klick('pauseknopf', pausiere); klick('beenden', heim); klick('heim', heim); klick('nochmal', () => { if (performance.now() < frei) return; ton.musik(SPIELE[id].musik || null); neu(); fenster(''); });
  klick('ton', () => { stand.ton = !stand.ton; stand.musik = stand.ton; ton.setze(stand.ton); ton.setzeMusik(stand.musik); sichere(); tonknopf(); wurzel.dispatchEvent(new Event('lc-ton')); });
  $('sprung').addEventListener('pointerdown', (e) => { e.preventDefault(); if (auf && bild && !halt) R.tippe(w); }, { signal }); $('sprung').addEventListener('click', (e) => { if (e.detail === 0 && auf && bild && !halt) R.tippe(w); }, { signal });
  window.addEventListener('resize', messe, { signal }); document.addEventListener('visibilitychange', () => { if (document.hidden) pausiere(); }, { signal }); window.addEventListener('blur', pausiere, { signal }); signal.addEventListener('abort', () => { if (auf) zu(); });
  return { oeffne, get auf() { return auf; }, get w() { return w; }, get R() { return R; }, get bild() { return bild; }, get zeiger() { return zeiger; } };
}

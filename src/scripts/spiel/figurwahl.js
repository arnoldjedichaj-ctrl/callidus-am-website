// Fenster „Deine Figur“: Farbe, Gesicht, Hut und Brille. Jede Wahl gilt sofort und bleibt im Browser.
import * as A from './avatar.js';

export function erstelleFigurwahl({ wurzel, signal, ton, stand, sichere, ruhig }) {
  const $ = (n) => wurzel.querySelector(`[data-lf="${n}"]`); const fenster = $('fenster'); const kacheln = [...fenster.querySelectorAll('[data-teil]')];
  let bild = null; let auf = false; let danach = null; let lauf = 0; let vorher = null; stand.avatar = A.setze(stand.avatar);
  const markiere = () => { for (const k of kacheln) k.setAttribute('aria-pressed', String(stand.avatar[k.dataset.teil] === k.dataset.wert)); };
  const male = () => { try { bild?.bilder(kacheln.filter((k) => k.dataset.teil !== 'farbe').map((k) => [k.querySelector('canvas'), A.pruefe({ farbe: stand.avatar.farbe, [k.dataset.teil]: k.dataset.wert })])); } catch (_) { /* Namen genügen */ } };
  function trage(neu) { const farbe = stand.avatar.farbe; stand.avatar = A.setze(neu); sichere(); markiere(); bild?.trage(stand.avatar); if (farbe !== stand.avatar.farbe) male(); ton.spiele('karte'); }
  async function oeffne(fertig) {
    if (auf) return; auf = true; danach = fertig; vorher = document.activeElement; const dieser = ++lauf; markiere(); fenster.hidden = false; document.documentElement.classList.add('lc-spielt'); ton.wecke(); $('fertig').focus({ preventScroll: true });
    try {
      const { erstelleUmkleide } = await import('./darstellung/umkleide.js'); if (dieser !== lauf || !auf || signal.aborted) return;
      const leinwand = document.createElement('canvas'); $('buehne').replaceChildren(leinwand); bild = erstelleUmkleide(leinwand, stand.avatar, ruhig); male(); bild.los(); fenster.classList.remove('ist-ohnebild');
    } catch (fehler) { console.warn('Umkleide ohne 3D.', fehler); fenster.classList.add('ist-ohnebild'); }
  }
  function zu() { if (!auf) return; auf = false; lauf += 1; fenster.hidden = true; bild?.zerstoere(); bild = null; $('buehne').replaceChildren(); const f = danach; danach = null; if (f) f(); else { document.documentElement.classList.remove('lc-spielt'); vorher?.focus?.({ preventScroll: true }); } }
  for (const k of kacheln) k.addEventListener('click', () => trage({ ...stand.avatar, [k.dataset.teil]: k.dataset.wert }), { signal });
  $('zufall').addEventListener('click', () => trage(A.wuerfle(stand.avatar)), { signal }); $('fertig').addEventListener('click', zu, { signal });
  window.addEventListener('keydown', (e) => {
    if (!auf) return; if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); zu(); return; }
    if (e.code === 'Tab') { const k = [...fenster.querySelectorAll('button')]; const i = k.indexOf(document.activeElement); e.preventDefault(); k[(i + (e.shiftKey ? -1 : 1) + k.length) % k.length].focus(); }
  }, { signal, capture: true });
  signal.addEventListener('abort', () => { danach = null; zu(); });
  return { oeffne, zu, get auf() { return auf; }, get bild() { return bild; } };
}

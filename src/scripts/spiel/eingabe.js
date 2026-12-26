// Ein Finger (oder die Maus) irgendwo auf dem Feld wirkt wie ein Steuerknüppel.
// Tastatur: Pfeile oder WASD.
const RICHTUNG = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };

// Im Wischmodus (Rutschpartie) meldet jede Wischbewegung sofort ihre Richtung, ein Tippen heißt springen.
const WISCHWEG = 26;

export function erstelleEingabe(feld, knauf, signal) {
  const tasten = new Set(); let zeiger = null; const start = { x: 0, y: 0 }; const zug = { x: 0, y: 0 }; let wisch = null; let gewischt = false; let stift = null;
  const los = () => { if (zeiger !== null) stift?.('ab'); zeiger = null; zug.x = 0; zug.y = 0; knauf.hidden = true; };
  feld.addEventListener('pointerdown', (e) => {
    if (zeiger !== null || e.button > 0) return;
    gewischt = false; zeiger = e.pointerId; start.x = e.clientX; start.y = e.clientY;
    try { feld.setPointerCapture(e.pointerId); } catch (_) { /* Zeiger schon weg */ }
    knauf.style.left = `${e.clientX}px`; knauf.style.top = `${e.clientY}px`; knauf.style.setProperty('--kx', '0px'); knauf.style.setProperty('--ky', '0px'); knauf.hidden = Boolean(wisch || stift); stift?.('an', e.clientX, e.clientY);
    e.preventDefault();
  }, { signal });
  feld.addEventListener('pointermove', (e) => {
    if (e.pointerId !== zeiger) return;
    if (stift) { const alle = e.getCoalescedEvents?.() || []; for (const p of alle.length ? alle : [e]) stift('zug', p.clientX, p.clientY); return; }
    const dx = e.clientX - start.x; const dy = e.clientY - start.y; const l = Math.hypot(dx, dy);
    if (wisch) { if (l >= WISCHWEG) { gewischt = true; start.x = e.clientX; start.y = e.clientY; wisch(Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0, Math.abs(dy) >= Math.abs(dx) ? Math.sign(dy) : 0); } return; }
    const f = l > 46 ? 46 / l : 1;
    zug.x = dx * f / 46; zug.y = dy * f / 46;
    knauf.style.setProperty('--kx', `${dx * f}px`); knauf.style.setProperty('--ky', `${dy * f}px`);
  }, { signal });
  for (const art of ['pointerup', 'pointercancel', 'lostpointercapture']) feld.addEventListener(art, (e) => { if (e.pointerId !== zeiger) return; if (wisch && !gewischt && art === 'pointerup') wisch(0, -1); los(); }, { signal });
  window.addEventListener('keyup', (e) => tasten.delete(e.code), { signal });
  window.addEventListener('blur', () => { tasten.clear(); los(); }, { signal });
  return {
    wischmodus(tu) { wisch = tu; },
    // Im Ziehmodus (Schutzwall) meldet der Finger jeden Punkt: 'an', 'zug', 'ab'.
    ziehmodus(tu) { stift = tu; },
    taste(e) { if (!RICHTUNG[e.code]) return false; if (wisch) { if (!e.repeat) wisch(...RICHTUNG[e.code]); return true; } tasten.add(e.code); return true; },
    lies() {
      if (zeiger !== null) return stift ? { x: 0, y: 0 } : zug;
      let x = 0; let y = 0;
      for (const t of tasten) { x += RICHTUNG[t][0]; y += RICHTUNG[t][1]; }
      return { x, y };
    },
    leere() { tasten.clear(); los(); },
  };
}

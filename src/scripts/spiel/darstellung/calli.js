// Calli, der kleine Messingkompass, nach dem Character-Sheet gezeichnet:
// runder Rahmen, mintgrünes Blatt, rot-cremefarbener Zeiger, Ring, rosige Wangen.
// Der Zeiger dreht frei und weist die Richtung, darum liegt er hinter dem Gesicht.
export function zeichneCalli(c, x, y, r, { nadel = -Math.PI / 2, zeit = 0, stimmung = 'froh', tiefe = 0 } = {}) {
  c.save();
  c.translate(x, y);
  c.lineCap = 'round';
  const gold = '#b98a34'; const dunkel = '#7c5a1c'; const hell = '#f0cd7a';
  const wipp = Math.sin(zeit * 3) * r * 0.04;
  c.translate(0, wipp);
  if (tiefe) { // plastische Kante für die 3D-Stufe
    c.fillStyle = dunkel;
    c.beginPath(); c.arc(r * 0.13, r * 0.09, r, 0, 7); c.fill();
  }
  c.strokeStyle = gold; c.lineWidth = r * 0.16;
  c.beginPath();
  if (stimmung === 'ruhig') {
    c.moveTo(-r * 0.75, r * 1.12); c.quadraticCurveTo(0, r * 1.42, r * 0.75, r * 1.12);
    c.moveTo(-r * 0.92, r * 0.3); c.lineTo(-r * 1.25, r * 0.75); c.moveTo(r * 0.92, r * 0.3); c.lineTo(r * 1.25, r * 0.75);
  } else {
    c.moveTo(-r * 0.35, r * 0.95); c.lineTo(-r * 0.38, r * 1.35); c.lineTo(-r * 0.58, r * 1.37);
    c.moveTo(r * 0.35, r * 0.95); c.lineTo(r * 0.38, r * 1.35); c.lineTo(r * 0.58, r * 1.37);
    const winken = stimmung === 'jubel' ? -1.05 : 0.45;
    c.moveTo(-r * 0.93, r * 0.15); c.lineTo(-r * 1.3, r * winken);
    c.moveTo(r * 0.93, r * 0.15); c.lineTo(r * 1.32, r * (stimmung === 'jubel' ? -1.05 : -0.3 + Math.sin(zeit * 5) * 0.12));
  }
  c.stroke();
  c.fillStyle = '#c4913a'; c.strokeStyle = '#8a641f'; c.lineWidth = r * 0.03;
  const teil = (x, y, a, b, w = 0) => { c.beginPath(); c.ellipse(x * r, y * r, a * r, b * r, w, 0, 7); c.fill(); c.stroke(); };
  const hand = (x, y, w) => { c.save(); c.translate(x * r, y * r); c.rotate(w); for (const f of [-0.6, 0, 0.6]) { c.save(); c.rotate(f); c.beginPath(); c.ellipse(0, -r * 0.17, r * 0.055, r * 0.12, 0, 0, 7); c.fill(); c.stroke(); c.restore(); } c.beginPath(); c.arc(0, 0, r * 0.12, 0, 7); c.fill(); c.stroke(); c.restore(); };
  if (stimmung === 'ruhig') { teil(-0.75, 1.14, 0.22, 0.11, -0.2); teil(0.75, 1.14, 0.22, 0.11, 0.2); hand(-1.25, 0.78, -2.6); hand(1.25, 0.78, 2.6); } else {
    teil(-0.5, 1.38, 0.24, 0.12); teil(0.5, 1.38, 0.24, 0.12);
    if (stimmung === 'jubel') { hand(-1.3, -1.05, -0.3); hand(1.32, -1.05, 0.3); } else { hand(-1.3, 0.45, -2.5); hand(1.32, -0.3 + Math.sin(zeit * 5) * 0.12, 0.5); }
  }
  c.strokeStyle = gold; c.lineWidth = r * 0.13;
  c.beginPath(); c.arc(0, -r * 1.32, r * 0.24, 0, 7); c.stroke();
  c.fillStyle = gold; c.fillRect(-r * 0.14, -r * 1.16, r * 0.28, r * 0.26);

  const rand = c.createLinearGradient(-r, -r, r, r);
  rand.addColorStop(0, hell); rand.addColorStop(0.5, gold); rand.addColorStop(1, dunkel);
  c.fillStyle = rand; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  const blatt = c.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r * 0.85);
  blatt.addColorStop(0, '#dff3df'); blatt.addColorStop(1, '#a5d0b4');
  c.fillStyle = blatt; c.beginPath(); c.arc(0, 0, r * 0.83, 0, 7); c.fill();
  c.strokeStyle = 'rgba(60,90,70,.45)'; c.lineWidth = r * 0.03;
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * 6.283;
    c.beginPath(); c.moveTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72); c.lineTo(Math.cos(a) * r * 0.79, Math.sin(a) * r * 0.79); c.stroke();
  }
  c.strokeStyle = 'rgba(70,50,15,.55)'; c.lineWidth = r * 0.035; c.beginPath(); c.arc(0, 0, r * 0.985, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.83, 0, 7); c.stroke();
  c.save();
  c.rotate(nadel + Math.PI / 2);
  c.fillStyle = '#f4ead2'; c.beginPath(); c.moveTo(-r * 0.13, 0); c.lineTo(0, r * 0.42); c.lineTo(r * 0.13, 0); c.fill();
  c.fillStyle = '#d8432f'; c.beginPath(); c.moveTo(-r * 0.15, 0); c.lineTo(0, -r * 0.8); c.lineTo(r * 0.15, 0); c.fill();
  c.restore();
  const auge = (ax) => {
    if (stimmung === 'ruhig') {
      c.strokeStyle = '#2b2a26'; c.lineWidth = r * 0.06; c.beginPath(); c.arc(ax, -r * 0.1, r * 0.13, 0.2, Math.PI - 0.2); c.stroke(); return;
    }
    c.fillStyle = '#fffdf4'; c.strokeStyle = '#2b2118'; c.lineWidth = r * 0.035; c.beginPath(); c.ellipse(ax, -r * 0.08, r * 0.19, r * 0.23, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#23211d'; c.beginPath(); c.arc(ax + Math.cos(nadel) * r * 0.06, -r * 0.08 + Math.sin(nadel) * r * 0.07, r * 0.12, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ax + r * 0.03, -r * 0.14, r * 0.04, 0, 7); c.fill();
  };
  auge(-r * 0.36); auge(r * 0.36);
  c.strokeStyle = '#2b2118'; c.lineWidth = r * 0.055; const hoch = stimmung === 'staunt' ? 0.08 : 0; // Augenbrauen
  for (const v of [-1, 1]) { c.beginPath(); c.arc(v * r * 0.37, -r * (0.24 + hoch), r * 0.17, Math.PI * 1.22, Math.PI * 1.78); c.stroke(); }
  c.fillStyle = 'rgba(240,130,95,.6)';
  c.beginPath(); c.ellipse(-r * 0.5, r * 0.24, r * 0.13, r * 0.08, 0, 0, 7); c.ellipse(r * 0.5, r * 0.24, r * 0.13, r * 0.08, 0, 0, 7); c.fill();
  c.fillStyle = gold; c.beginPath(); c.arc(0, 0, r * 0.08, 0, 7); c.fill();
  c.strokeStyle = '#4a2a20'; c.lineWidth = r * 0.06; c.fillStyle = '#93372c';
  c.beginPath();
  if (stimmung === 'staunt') { c.arc(0, r * 0.38, r * 0.09, 0, 7); c.fill(); } else {
    c.arc(0, r * 0.24, r * 0.24, 0.25, Math.PI - 0.25); if (stimmung === 'jubel') c.fill(); else c.stroke();
  }
  if (tiefe) {
    c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(-r * 0.32, -r * 0.48, r * 0.3, r * 0.13, -0.6, 0, 7); c.fill();
  }
  c.restore();
}

// Porträt in der Anzeige. In der Pixelstufe wird klein gezeichnet und hart vergrößert.
export function zeichnePortraet(leinwand, ansicht, optionen) {
  const c = leinwand.getContext('2d');
  const voll = leinwand.width;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, voll, voll);
  if (ansicht === 'pixel') {
    const klein = zeichnePortraet.klein ||= Object.assign(document.createElement('canvas'), { width: 34, height: 34 });
    const k = klein.getContext('2d');
    k.clearRect(0, 0, 34, 34);
    zeichneCalli(k, 17, 17.5, 10.5, { ...optionen, zeit: Math.round((optionen.zeit || 0) * 4) / 4 });
    c.imageSmoothingEnabled = false;
    c.drawImage(klein, 0, 0, voll, voll);
  } else zeichneCalli(c, voll / 2, voll * 0.52, voll * 0.31, { ...optionen, tiefe: ansicht === 'raum' ? 1 : 0 });
}

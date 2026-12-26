// Kurzlebige Teilchen in Weltkoordinaten. Alle Ansichten zeichnen dieselbe Liste.
export function erstelleEffekte(ruhig = false) {
  const teile = [];
  const ringe = [];
  let wackeln = 0;
  const stoss = (x, y, farbe, anzahl, tempo, dauer = 0.5) => {
    const n = ruhig ? Math.ceil(anzahl / 3) : anzahl;
    for (let i = 0; i < n && teile.length < 260; i += 1) {
      const a = Math.random() * 6.28; const v = tempo * (0.35 + Math.random() * 0.65);
      teile.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rest: dauer, dauer, farbe, r: 2 + Math.random() * 3 });
    }
  };
  const ring = (x, y, farbe, weite, dauer = 0.6) => ringe.push({ x, y, farbe, weite, rest: dauer, dauer });
  return {
    teile, ringe,
    wackeln: () => (ruhig ? 0 : wackeln),
    ereignis(e, welt) {
      const s = welt.spieler;
      if (e.art === 'besiegt') { stoss(e.x, e.y, welt.erreger[e.typ].farbe, e.boss ? 90 : 7, e.boss ? 380 : 130, e.boss ? 1.4 : 0.45); if (e.boss) wackeln = 1; }
      if (e.art === 'treffer') stoss(e.x, e.y, '#ffffff', 2, 90, 0.2);
      if (e.art === 'geplatzt') { stoss(e.x, e.y, '#ff6f91', 22, 200, 0.7); ring(e.x, e.y, '#ff6f91', 90); wackeln = Math.max(wackeln, 0.35); }
      if (e.art === 'gestoppt') { stoss(e.x, e.y, '#72f2b4', 12, 130); ring(e.x, e.y, '#72f2b4', 60); }
      if (e.art === 'teilung') ring(e.x, e.y, '#ffd98a', 34, 0.4);
      if (e.art === 'getroffen') { stoss(s.x, s.y, '#ff8a6b', 8, 160); wackeln = Math.max(wackeln, 0.45); }
      if (e.art === 'antibiotikum') { ring(s.x, s.y, '#ffe600', 560, 1); stoss(s.x, s.y, '#ffe600', 50, 620, 0.9); wackeln = Math.max(wackeln, 0.5); }
      if (e.art === 'stille') ring(s.x, s.y, '#84d7ff', 480, 1.1);
      if (e.art === 'aufstieg') { ring(s.x, s.y, '#f4c56a', 130); stoss(s.x, s.y, '#f4c56a', 16, 190, 0.7); }
      if (e.art === 'schatz') { ring(s.x, s.y, '#19e07a', 170, 0.8); stoss(s.x, s.y, '#8dffc0', 24, 230, 0.8); }
      if (e.art === 'ring') ring(e.x, e.y, '#ff5f7f', 150, 0.5);
      if (e.art === 'kette') ring(s.x, s.y, '#ffffff', 220, 0.7);
      if (e.art === 'karte') { ring(s.x, s.y, { top: '#19e07a', gut: '#84d7ff', riskant: '#ff9a3d' }[e.note], 150, 0.8); }
      if (e.art === 'stroemung') for (let i = 0; i < (ruhig ? 12 : 46) && teile.length < 260; i += 1) teile.push({ x: s.x + (Math.random() - 0.5) * 1100, y: s.y + (Math.random() - 0.5) * 800, vx: Math.cos(e.winkel) * 620, vy: Math.sin(e.winkel) * 620, rest: 1.3, dauer: 1.3, farbe: '#ffffff', r: 2.5 });
      if (e.art === 'wandel') { wackeln = 0.8; ring(welt.boss.x, welt.boss.y, '#d59bff', 260, 1); }
    },
    schritt(dt) {
      wackeln = Math.max(0, wackeln - dt * 2);
      for (let i = teile.length - 1; i >= 0; i -= 1) {
        const t = teile[i];
        t.rest -= dt; t.x += t.vx * dt; t.y += t.vy * dt; t.vx *= 0.94; t.vy *= 0.94;
        if (t.rest <= 0) teile.splice(i, 1);
      }
      for (let i = ringe.length - 1; i >= 0; i -= 1) { ringe[i].rest -= dt; if (ringe[i].rest <= 0) ringe.splice(i, 1); }
    },
  };
}

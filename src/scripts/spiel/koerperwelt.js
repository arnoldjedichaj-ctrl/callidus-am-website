// Körperwelt: die begehbare Insel, von der aus man in die Spiele läuft. Nur Regeln, ohne Bild und ohne Browser.
// x nach rechts, z zum Betrachter, y nach oben. Eine Einheit ist etwa ein Schritt.
export const RADIUS = 41;
export const FIGUR = 0.95;
const TEMPO = 9.5; const SPRUNG = 11.5; const FALL = 29; const STUFE = 0.55;

const WINKEL = [-68, -25, 25, 68];
const vorn = (grad, weit) => ({ x: Math.sin(grad * Math.PI / 180) * weit, z: 6 - Math.cos(grad * Math.PI / 180) * weit });
export const TORE = WINKEL.map((grad) => ({ ...vorn(grad, 27), dreh: -grad * Math.PI / 180 }));
// Neben jedem bezwungenen Tor öffnet sich ein kleines für die Endlos-Runde.
export const ENDLOS = TORE.map((t) => ({ x: t.x + Math.cos(t.dreh) * 5.6 + Math.sin(t.dreh) * 5, z: t.z - Math.sin(t.dreh) * 5.6 + Math.cos(t.dreh) * 5, dreh: t.dreh }));
// Kleine Inseln mit eigener Brücke: vorn rechts „Geist & Seele“, vorn links „Ernährung“, hinten links „Sport & Energie“, hinten rechts „Zukunft“, genau hinter dem Start „Abenteuer“.
export const BRUECKE = { von: 37, bis: 61, halb: 2, hoch: 1.9 };
const baueInsel = (ids, grad) => {
  const w = grad * Math.PI / 180; const dir = { x: Math.cos(w), z: Math.sin(w), winkel: w }; const x = dir.x * 74; const z = dir.z * 74;
  // Mehrere Tore stehen nebeneinander und schauen alle zur Brücke, bei dreien steht das mittlere weiter hinten.
  const platz = { 1: [[8, 0]], 2: [[7, 6.3], [7, -6.3]], 3: [[3.6, 9.4], [9.6, 0], [3.6, -9.4]] }[ids.length]; const tore = ids.map((id, i) => { const [l, q] = platz[i]; const tx = x + dir.x * l - dir.z * q; const tz = z + dir.z * l + dir.x * q; return { id, x: tx, z: tz, dreh: Math.atan2(x - dir.x * 13 - tx, z - dir.z * 13 - tz) }; });
  return { id: ids[0], dir, x, z, r: 17, tore, tor: tore[0], eingang: { x: x - dir.x * 10, z: z - dir.z * 10 } };
};
export const INSELN = [baueInsel(['ballon', 'schlaf'], 15), baueInsel(['teller', 'zucker'], 165), baueInsel(['puls', 'kraft'], 127), baueInsel(['labor'], 53), baueInsel(['murmel', 'wolken', 'helix'], 90)];
export const RICHTUNG = INSELN[0].dir; export const INSEL = INSELN[0]; export const INSELTOR = INSELN[0].tor;
const laengs = (i, x, z) => x * i.dir.x + z * i.dir.z; const quer = (i, x, z) => z * i.dir.x - x * i.dir.z;
export function brueckenhoehe(x, z) { for (const i of INSELN) { const l = laengs(i, x, z); if (l > BRUECKE.von && l < BRUECKE.bis && Math.abs(quer(i, x, z)) < BRUECKE.halb + 0.3) return BRUECKE.hoch * Math.sin((l - BRUECKE.von) / (BRUECKE.bis - BRUECKE.von) * Math.PI); } return 0; }
// Nächster begehbarer Punkt: große Insel, eine Brücke oder eine kleine Insel.
export function halteAufInsel(x, z) {
  const kreis = (cx, cz, r) => { const d = Math.hypot(x - cx, z - cz); const f = d > r ? r / d : 1; return { x: cx + (x - cx) * f, z: cz + (z - cz) * f }; };
  const bruecke = (i) => { const l = Math.min(BRUECKE.bis, Math.max(BRUECKE.von, laengs(i, x, z))); const q = Math.min(BRUECKE.halb - 0.4, Math.max(0.4 - BRUECKE.halb, quer(i, x, z))); return { x: l * i.dir.x - q * i.dir.z, z: l * i.dir.z + q * i.dir.x }; };
  return [kreis(0, 0, RADIUS - 1), ...INSELN.flatMap((i) => [bruecke(i), kreis(i.x, i.z, i.r - 1)])].map((p) => ({ ...p, d: Math.hypot(p.x - x, p.z - z) })).reduce((a, b) => (b.d < a.d ? b : a));
}
export const START = { x: 0, z: 11 };
// Großes Renntor mit Bildtafel mitten im Startblick: führt ins Kartrennen „Wattrennen“ auf eigener Seite.
export const RENNTOR = { id: 'wattrennen', x: 0, z: -9.5, dreh: 0 };
// Rechts dahinter das Zeittor: führt ins Hüpfspiel „Die Zeitbande“, auch eine eigene Seite.
export const ZEITTOR = { id: 'zeitbande', x: 19.5, z: -12.5, dreh: Math.atan2(-19.5, 23.5) };
const SEITENTORE = [RENNTOR, ZEITTOR];

// Callis Infostation: fester Platz neben dem Startweg, hier fragt man ihn nach dem Weg.
export const CALLI = { x: -2.7, z: 6.2, y: 0.34, r: 1.5, nah: 4.6 };

// Der Kletterpfad: schwebende Zellen, die sich zur Krone hochschrauben.
export const TURM = { x: 0, z: -27 };
export const PLATTEN = Array.from({ length: 12 }, (_, i) => { const a = 1.57 + i * 0.72; return { x: TURM.x + Math.cos(a) * 5.2, z: TURM.z + Math.sin(a) * 5.2, r: 1.75, y: 1.3 + i * 1.35 }; });
export const GIPFEL = { x: TURM.x, z: TURM.z, r: 2.7, y: PLATTEN.at(-1).y + 1.5 };
// Das vordere rechte Trampolin steht neben dem Weg zum Zeittor, sonst springt man darüber hinweg.
export const TRAMPOLINE = [[-12, -3], [10.5, -8], [-9, 17], [9, 17]].map(([x, z]) => ({ x, z, r: 2.1 }));
// Zwischen den Statuen bleiben die Wege zu den drei hinteren Brücken frei.
export const SOCKEL = [-78, -67, -56, -34, -22, -10, 10, 22, 34, 56, 67].map((grad) => { const a = grad * Math.PI / 180; return { x: Math.sin(a) * 27, z: 6 + Math.cos(a) * 27, r: 1.5 }; });

export const FUNKEN = [
  ...TORE.flatMap((t) => [0.35, 0.55, 0.75].map((q) => ({ x: START.x + (t.x - START.x) * q, z: 6 + (t.z - 6) * q, y: 1.1 }))),
  ...TRAMPOLINE.map((t) => ({ x: t.x, z: t.z, y: 6 })), ...[2, 5, 8, 11].map((i) => ({ x: PLATTEN[i].x, z: PLATTEN[i].z, y: PLATTEN[i].y + 1.2 })),
  { x: -31, z: 14, y: 1.1 }, { x: 31, z: 14, y: 1.1 }, { x: -13, z: -29, y: 1.1 }, { x: 13, z: -29, y: 1.1 },
];

const abstand = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const dreheZu = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

// tore: [{ id, offen }] in der Reihenfolge der Welten. ziel: id der nächsten Welt.
export function erstelleKoerperwelt({ tore, ziel, gesammelt = [], krone = false, von = '' }) {
  const h = {
    zeit: 0, ereignisse: [], blick: 0, ruhe: 0, gelaufen: 0, sperre: 1, ziel: Math.max(0, tore.findIndex((t) => t.id === ziel)), krone,
    grund: 0, trampoline: TRAMPOLINE.map((t) => ({ ...t })), tore: tore.map((t, i) => ({ ...TORE[i], ...t })), funken: FUNKEN.map((f, i) => ({ ...f, i, weg: gesammelt.includes(i) })),
    spieler: { ...START, y: 0, vx: 0, vz: 0, vy: 0, dreh: 0, steht: true, federt: 0 }, calli: { x: CALLI.x, z: CALLI.z, y: CALLI.y, dreh: 0.4, pose: 'winkt', seite: 1 }, nah: false, fuehrt: '', schau: null,
  };
  h.zeigt = 0; h.inseltore = INSELN.flatMap((i) => i.tore); h.zielort = h.tore[h.ziel];
  const tor = [...h.tore, ...h.inseltore, ZEITTOR].find((t) => t.id === von);
  if (tor) { // Nach einem Spiel steht man ein Stück vor dem Tor und schaut in die Welt.
    const s = h.spieler; s.x = tor.x + Math.sin(tor.dreh) * 13; s.z = tor.z + Math.cos(tor.dreh) * 13; h.blick = Math.atan2(s.x - START.x, s.z - 6); s.dreh = h.blick + Math.PI;
  }
  return h;
}

// Höhe des Bodens unter einem Punkt: Insel, Platten oder Gipfel. Von unten springt man hindurch.
export function boden(x, z, y) {
  let hoch = brueckenhoehe(x, z);
  for (const p of [...PLATTEN, GIPFEL]) if (p.y <= y + STUFE && p.y > hoch && Math.hypot(x - p.x, z - p.z) < p.r + 0.35) hoch = p.y;
  return hoch;
}

export function springe(h) { const s = h.spieler; if (!s.steht) return false; s.vy = SPRUNG; s.steht = false; h.ereignisse.push({ art: 'sprung' }); return true; }
export const holeEreignisse = (h) => h.ereignisse.splice(0);

export function schritt(h, dt, zug) {
  h.zeit += dt; h.sperre = Math.max(0, h.sperre - dt); const s = h.spieler;
  const kraft = Math.min(1, Math.hypot(zug.x, zug.y)); const an = kraft > 0.12;
  if (an) {
    // Seitwärts lenkt zugleich die Kamera, so reicht ein Finger.
    h.blick -= zug.x * 1.55 * dt; h.ruhe = 0; h.gelaufen += dt; h.schau = null;
  } else { h.ruhe += dt; if (h.schau !== null) h.blick = dreheZu(h.blick, h.schau, 1 - Math.exp(-dt * 4)); }
  const sin = Math.sin(h.blick); const cos = Math.cos(h.blick); const teiler = Math.max(1, Math.hypot(zug.x, zug.y));
  const zx = an ? (zug.x * cos + zug.y * sin) / teiler * TEMPO : 0; const zz = an ? (-zug.x * sin + zug.y * cos) / teiler * TEMPO : 0;
  const griff = 1 - Math.exp(-dt * (s.steht ? 14 : 7)); s.vx += (zx - s.vx) * griff; s.vz += (zz - s.vz) * griff;
  s.x += s.vx * dt; s.z += s.vz * dt; if (an) s.dreh = dreheZu(s.dreh, Math.atan2(s.vx, s.vz), 1 - Math.exp(-dt * 14));
  const rand = halteAufInsel(s.x, s.z); if (rand.d > 1e-6) { s.x = rand.x; s.z = rand.z; }
  for (const p of [...SOCKEL, CALLI]) { const d = abstand(s, p); const m = p.r + 0.7; if (d < m && s.y < 1.2) { s.x = p.x + (s.x - p.x) / (d || 1) * m; s.z = p.z + (s.z - p.z) / (d || 1) * m; } }

  const alt = s.y; s.vy -= FALL * dt; s.y += s.vy * dt; const grund = boden(s.x, s.z, alt); if (s.steht && s.vy <= 0 && s.y - grund < 0.25) s.y = grund; /* Bergab auf der Brücke am Boden bleiben. */ h.grund = grund; s.federt = Math.max(0, s.federt - dt * 4);
  if (s.vy <= 0 && s.y <= grund) {
    const feder = grund === 0 && h.trampoline.find((t) => abstand(s, t) < t.r);
    if (feder) { s.y = 0; s.vy = 19; s.steht = false; s.federt = 1; feder.takt = h.zeit; h.ereignisse.push({ art: 'feder' }); } else {
      if (!s.steht && s.vy < -7) { s.federt = 0.7; h.ereignisse.push({ art: 'landung' }); } s.y = grund; s.vy = 0; s.steht = true;
    }
  } else if (s.y > grund + 0.05) s.steht = false;

  for (const f of h.funken) if (!f.weg && Math.hypot(f.x - s.x, f.z - s.z, f.y - s.y - 0.9) < 1.7) { f.weg = true; h.ereignisse.push({ art: 'funke', i: f.i, alle: h.funken.every((q) => q.weg) }); }
  if (!h.krone && s.steht && s.y === GIPFEL.y) { h.krone = true; h.ereignisse.push({ art: 'krone' }); }
  for (const t of h.tore) {
    if (h.sperre || s.y > 4 || abstand(s, t) > 2.1) continue;
    if (t.offen) { h.sperre = 9; h.ereignisse.push({ art: 'tor', id: t.id }); } else {
      // Verschlossen: sanft zurückfedern, damit man es sofort versteht.
      const d = abstand(s, t) || 1; s.vx = (s.x - t.x) / d * 13; s.vz = (s.z - t.z) / d * 13; s.x = t.x + (s.x - t.x) / d * 2.15; s.z = t.z + (s.z - t.z) / d * 2.15; h.ereignisse.push({ art: 'zu', id: t.id }); h.sperre = 0.4;
    }
  }
  h.tore.forEach((t, i) => { if (!h.sperre && t.endlos && s.y < 3 && abstand(s, ENDLOS[i]) < 1.3) { h.sperre = 9; h.ereignisse.push({ art: 'tor', id: t.id, modus: 'endlos' }); } });
  for (const t of [...h.inseltore, ...SEITENTORE]) if (!h.sperre && s.y < 4 && abstand(s, t) < 2.1) { h.sperre = 9; h.ereignisse.push({ art: 'tor', id: t.id }); }
  weise(h, dt);
}

// Alle Tore, zu denen Calli den Weg kennt.
export const alleTore = (h) => [...h.tore, ...h.inseltore, ...SEITENTORE];
// Auf welcher kleinen Insel (oder Brücke dorthin) liegt der Punkt? Ohne Treffer ist es die große Insel.
const inselVon = (p) => INSELN.find((i) => laengs(i, p.x, p.z) > BRUECKE.von && Math.abs(quer(i, p.x, p.z)) < i.r);
const aufWeg = (i, l) => ({ x: i.dir.x * l, z: i.dir.z * l });
// Wegpunkte bis zum Ziel: zurück über die eigene Brücke, hinüber über die andere, dann zum Tor.
export function wegZu(h, ziel) {
  const s = h.spieler; const hier = inselVon(s); const dort = inselVon(ziel); const punkte = []; const l = hier && laengs(hier, s.x, s.z);
  if (hier && hier !== dort) { if (l > BRUECKE.bis + 1) punkte.push(aufWeg(hier, BRUECKE.bis)); punkte.push(aufWeg(hier, BRUECKE.von - 1)); }
  if (dort) { if (hier !== dort) punkte.push(aufWeg(dort, BRUECKE.von - 1)); if (hier !== dort || l < BRUECKE.bis) punkte.push(aufWeg(dort, BRUECKE.bis + 1)); }
  return umTore(h, ziel, [...punkte, { x: ziel.x, z: ziel.z }]);
}
// Liegt ein fremdes Tor auf dem Weg, geht es seitlich daran vorbei.
function umTore(h, ziel, punkte) {
  const fremd = [...alleTore(h), ...h.tore.flatMap((t, i) => (t.endlos ? [ENDLOS[i]] : [])), ...TRAMPOLINE].filter((t) => t.x !== ziel.x || t.z !== ziel.z); const aus = []; let a = h.spieler;
  for (const b of punkte) {
    const d = abstand(a, b) || 1; const rx = (b.x - a.x) / d; const rz = (b.z - a.z) / d; const im = [];
    for (const t of fremd) { const l = (t.x - a.x) * rx + (t.z - a.z) * rz; const q = (t.x - a.x) * -rz + (t.z - a.z) * rx; if (l > 0 && l < d && Math.abs(q) < 2.8) { const m = q - (Math.sign(q) || 1) * 4; im.push({ l, x: a.x + rx * l - rz * m, z: a.z + rz * l + rx * m }); } }
    aus.push(...im.sort((x, y) => x.l - y.l), b); a = b;
  }
  return aus;
}
// Pfeile am Boden ein Stück voraus, in gleichem Abstand auf dem Weg.
export function wegspur(h, n, schritt = 2.5) {
  const aus = []; let a = h.spieler; let offenerRest = 2.6;
  for (const b of wegZu(h, h.zielort)) {
    const d = abstand(a, b); if (d < 0.01) continue; const dreh = Math.atan2(b.x - a.x, b.z - a.z); let m = offenerRest;
    for (; m < d && aus.length < n; m += schritt) { const x = a.x + (b.x - a.x) * m / d; const z = a.z + (b.z - a.z) * m / d; aus.push({ x, z, y: brueckenhoehe(x, z), dreh }); }
    offenerRest = m - d; if (aus.length >= n) break; a = b;
  }
  return aus;
}
export function fuehreZu(h, id) {
  const t = alleTore(h).find((x) => x.id === id); if (!t || t.offen === false) return false;
  h.fuehrt = id; h.zielort = t; h.zeigt = h.zeit + 4; const p = wegZu(h, t)[0]; h.schau = Math.atan2(h.spieler.x - p.x, h.spieler.z - p.z); h.spieler.dreh = h.schau + Math.PI; return true;
}

// Calli bleibt an seiner Station, schaut zur Figur, winkt und zeigt auf Wunsch zum Ziel.
function weise(h, dt) {
  const c = h.calli; const s = h.spieler;
  if (!h.fuehrt) { const drueben = INSELN.find((i) => laengs(i, s.x, s.z) > (BRUECKE.von + BRUECKE.bis) / 2 && Math.abs(quer(i, s.x, s.z)) < i.r); h.zielort = drueben ? drueben.tore.reduce((a, b) => (abstand(b, s) < abstand(a, s) - (a === h.zielort ? 2 : 0) ? b : a)) : h.tore[h.ziel]; }
  const d = abstand(s, c); h.nah = d < CALLI.nah && s.y < 3; const t = h.zielort;
  c.dreh = dreheZu(c.dreh, d < 26 ? Math.atan2(s.x - c.x, s.z - c.z) : 0, 1 - Math.exp(-dt * 6));
  c.pose = h.jubel > h.zeit ? 'jubelt' : h.staunt > h.zeit ? 'staunt' : h.zeigt > h.zeit ? 'zeigt' : h.zeit < 4 || h.zeit % 7 < 2.2 ? 'winkt' : 'steht';
  c.seite = Math.sin(Math.atan2(t.x - c.x, t.z - c.z) - c.dreh) >= 0 ? 1 : -1;
}
export function freue(h, dauer = 1.6) { h.jubel = h.zeit + dauer; }
export function staune(h, dauer = 1.6) { h.staunt = h.zeit + dauer; }

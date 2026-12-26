// Atem-Ballon: halten heißt einatmen (steigen), loslassen heißt ausatmen (sinken).
// Nur Regeln, ohne Bild und ohne Browser. Man kann nichts falsch machen und nicht verlieren.
// Einatmen und Ausatmen in Sekunden: beginnt kurz und wird langsam ruhiger. Kein Luftanhalten.
export const STUFEN = {
  entspannt: { von: [2.6, 3.2], bis: [3.2, 4.4], zuege: 13, nah: 0.2 },
  normal: { von: [3, 3.8], bis: [4, 5.6], zuege: 12, nah: 0.17 },
  schwer: { von: [3.4, 4.4], bis: [4.8, 7], zuege: 11, nah: 0.14 },
};
const VORLAUF = 2.5; const ABSTAND = 0.42;

// Höhe der Lichterspur zu einer Zeit (0 unten, 1 oben) und die Phase dazu.
export function spur(w, zeit) {
  if (zeit <= VORLAUF) return { hoehe: 0, ein: false, zug: 0, bald: zeit > VORLAUF - 0.5 };
  for (const z of w.zuege) {
    if (zeit < z.oben) return { hoehe: 0.5 - 0.5 * Math.cos((zeit - z.ab) / z.ein * Math.PI), ein: true, zug: z.nr };
    if (zeit < z.ende) return { hoehe: 0.5 + 0.5 * Math.cos((zeit - z.oben) / z.aus * Math.PI), ein: false, zug: z.nr };
  }
  return { hoehe: 0, ein: false, zug: w.zuege.length - 1 };
}

export function erstelleFlug({ stufe = 'normal' } = {}) {
  const s = STUFEN[stufe] || STUFEN.normal; const zuege = []; let t = VORLAUF;
  for (let i = 0; i < s.zuege; i += 1) { const q = Math.min(1, i / 5); const ein = s.von[0] + (s.bis[0] - s.von[0]) * q; const aus = s.von[1] + (s.bis[1] - s.von[1]) * q; zuege.push({ nr: i, ab: t, ein, aus, oben: t + ein, ende: t + ein + aus, da: 0, geholt: 0 }); t += ein + aus; }
  const w = { zeit: 0, phase: 'laeuft', stufe, nah: s.nah, zuege, dauer: t + 1.5, hoehe: 0, tempo: 0, ruhe: 0.15, kette: 0, ketteMax: 0, geholt: 0, sterneGeholt: 0, lichter: [], ereignisse: [] };
  for (const z of zuege) { const n = Math.round((z.ein + z.aus) / ABSTAND); for (let i = 0; i < n; i += 1) { const zeit = z.ab + (i + 0.5) / n * (z.ein + z.aus); w.lichter.push({ zeit, hoehe: spur(w, zeit).hoehe, zug: z.nr, gross: false }); } w.lichter.push({ zeit: z.oben, hoehe: 1, zug: z.nr, gross: true }); }
  w.lichter.sort((a, b) => a.zeit - b.zeit); w.lichter.forEach((l, i) => { l.nr = i; zuege[l.zug].da += 1; }); w.naechstes = 0;
  return w;
}
export const holeEreignisse = (w) => w.ereignisse.splice(0);
export const fortschritt = (w) => Math.min(1, w.zeit / w.dauer);

export function schritt(w, dt, haelt) {
  if (w.phase !== 'laeuft') return; w.zeit += dt; const lage = spur(w, w.zeit); const z = w.zuege[lage.zug];
  // Der Ballon folgt weich, etwas zügiger als die Spur. So lässt sich ein verpasster Anfang aufholen.
  const soll = haelt ? 1.32 / z.ein : -1.32 / z.aus; w.tempo += (soll - w.tempo) * (1 - Math.exp(-dt * 3.2)); w.hoehe += w.tempo * dt;
  if (w.hoehe > 1) { w.hoehe = 1; w.tempo = Math.min(0, w.tempo); } if (w.hoehe < 0) { w.hoehe = 0; w.tempo = Math.max(0, w.tempo); }
  for (const q of w.zuege) if (!q.los && w.zeit >= q.ab) { q.los = true; w.ereignisse.push({ art: 'zug', nr: q.nr, ein: q.ein, aus: q.aus }); }
  while (w.naechstes < w.lichter.length && w.lichter[w.naechstes].zeit <= w.zeit) {
    const l = w.lichter[w.naechstes]; w.naechstes += 1;
    if (Math.abs(l.hoehe - w.hoehe) <= w.nah * (l.gross ? 1.25 : 1)) { l.geholt = true; w.geholt += 1; w.zuege[l.zug].geholt += 1; if (l.gross) w.sterneGeholt += 1; w.ruhe = Math.min(1, w.ruhe + (l.gross ? 0.03 : 0.012)); w.ereignisse.push({ art: l.gross ? 'stern' : 'licht', nr: l.nr, hoehe: l.hoehe, ein: lage.ein }); } else { l.verpasst = true; w.ruhe = Math.max(0, w.ruhe - 0.006); }
  }
  for (const q of w.zuege) if (!q.fertig && w.zeit >= q.ende) { q.fertig = true; const gut = q.geholt / q.da >= 0.75; w.kette = gut ? w.kette + 1 : 0; w.ketteMax = Math.max(w.ketteMax, w.kette); w.ereignisse.push({ art: 'atemzug', nr: q.nr, gut, kette: w.kette }); }
  if (w.zeit >= w.dauer) { w.phase = 'fertig'; w.ereignisse.push({ art: 'ende' }); }
}
export const quote = (w) => w.geholt / w.lichter.length;
export const berechneSterne = (w) => [w.phase === 'fertig', w.phase === 'fertig' && quote(w) >= 0.55, w.phase === 'fertig' && quote(w) >= 0.85];
export const berechneXp = (w) => Math.round(20 + 80 * quote(w));

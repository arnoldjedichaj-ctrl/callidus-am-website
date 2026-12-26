// Teller-Turm: Lebensmittel stapeln, bis der Teller ausgewogen ist. Nur Regeln, ohne Bild und ohne Browser.
// Gruppen: g = Gemüse und Obst (halber Teller), k = Vollkorn und Kartoffeln (Viertel), e = Eiweiß (Viertel), s = Süßes (zählt nicht, macht wackelig).
export const SPEISEN = { g: ['brokkoli', 'tomate', 'gurke', 'paprika', 'karotte', 'apfel'], k: ['brot', 'kartoffel', 'reis'], e: ['ei', 'kaese', 'fisch', 'bohnen'], s: ['donut', 'limo'] };
export const HOEHE = 0.72; export const FALLWEG = 3.4; const FALL = 30; const REICHWEITE = 1.7; const ABSTAND = 3.1; const RAND = 14;
export const TELLER = [{ g: 2, k: 1, e: 1, v: 2.3 }, { g: 4, k: 2, e: 2, v: 2.6 }, { g: 4, k: 2, e: 2, v: 3 }, { g: 4, k: 2, e: 2, v: 3.4 }, { g: 6, k: 3, e: 3, v: 3.2, boss: true }];
export const STUFEN = { entspannt: { v: 0.8, weit: 1.1, herzen: 5 }, normal: { v: 1, weit: 0.95, herzen: 4 }, schwer: { v: 1.22, weit: 0.84, herzen: 3 } };
const GRUPPEN = ['g', 'k', 'e'];

export function erstelleTurm({ stufe = 'normal', zufall = Math.random } = {}) {
  const s = STUFEN[stufe] || STUFEN.normal;
  const w = { zeit: 0, phase: 'laeuft', s, zufall, nr: 0, teller: 0, turm: [], band: [], fall: null, herzen: s.herzen, kette: 0, ketteMax: 0, perfekt: 0, gestapelt: 0, punkte: 0, fertig: 0, voll: { g: 0, k: 0, e: 0 }, pause: 0, takt: 0, amp: 0, unruhe: 0, oben: 0, boss: null, wind: 0, zuletzt: { g: 0, k: 0, e: 0 }, ereignisse: [] };
  for (let x = 0.8; x < RAND; x += ABSTAND) lege(w, x);
  return w;
}
export const holeEreignisse = (w) => w.ereignisse.splice(0);
export const soll = (w) => TELLER[w.teller];
export const summe = (t) => t.g + t.k + t.e;
export const offen = (w, kat) => kat !== 's' && w.voll[kat] < soll(w)[kat];

// Was noch fehlt, kommt oft genug vorbei. Süßes mischt sich ab dem zweiten Teller darunter.
function lege(w, x) {
  const z = soll(w); let kat = GRUPPEN.find((k) => offen(w, k) && w.zuletzt[k] >= 3);
  if (!kat) {
    const suess = w.teller && w.band.at(-1)?.kat !== 's' && w.zufall() < (z.boss ? 0.24 : 0.14);
    if (suess) kat = 's'; else { const rest = GRUPPEN.map((k) => 0.35 + Math.max(0, z[k] - w.voll[k])); let q = w.zufall() * rest.reduce((a, b) => a + b, 0); kat = GRUPPEN.find((k, i) => (q -= rest[i]) <= 0) || 'g'; }
  }
  for (const k of GRUPPEN) w.zuletzt[k] = k === kat ? 0 : w.zuletzt[k] + 1;
  const wahl = SPEISEN[kat].filter((a) => a !== w.band.at(-1)?.art); w.nr += 1; w.band.push({ nr: w.nr, kat, art: wahl[Math.floor(w.zufall() * wahl.length)] || SPEISEN[kat][0], x });
}

// Wie weit ein Stück gerade zur Seite schwankt. Oben mehr als unten.
export const schwankung = (w, i) => Math.sin(w.takt) * w.amp * Math.min(1.3, ((i + 1) / 8) ** 1.3);
export const spitze = (w) => (w.turm.length ? w.turm.at(-1).versatz + schwankung(w, w.turm.length - 1) : 0);
// Einseitig gestapelt? 0 = alle Gruppen gleich weit, 1 = eine ist voll und eine leer.
export function schieflage(w) { const q = GRUPPEN.map((k) => w.voll[k] / soll(w)[k]); return Math.max(...q) - Math.min(...q); }
export function naechstes(w) { let b = null; for (const x of w.band) if (Math.abs(x.x) <= REICHWEITE && (!b || Math.abs(x.x) < Math.abs(b.x))) b = x; return b; }

export function lasse(w) {
  if (w.phase !== 'laeuft' || w.pause || w.fall) return false; const b = naechstes(w); if (!b) return false;
  w.band.splice(w.band.indexOf(b), 1); w.fall = { ...b, y: w.oben + FALLWEG, vy: 0 }; w.ereignisse.push({ art: 'los' }); return true;
}

function lande(w) {
  const f = w.fall; w.fall = null; const leer = !w.turm.length; const d = f.x - spitze(w);
  if (Math.abs(d) > (leer ? 1.35 : w.s.weit)) {
    w.herzen -= 1; w.kette = 0; w.ereignisse.push({ art: 'daneben', stueck: f, seite: Math.sign(d) }); if (w.herzen <= 0) { w.phase = 'verloren'; w.ereignisse.push({ art: 'ende', gewonnen: false }); } return;
  }
  const genau = Math.abs(d) <= (leer ? 0.4 : 0.22); const vor = leer ? 0 : w.turm.at(-1).versatz; const zaehlt = offen(w, f.kat);
  w.turm.push({ nr: f.nr, kat: f.kat, art: f.art, versatz: Math.max(-0.9, Math.min(0.9, genau ? vor : vor + d * 0.6)), zaehlt });
  if (!zaehlt) { w.unruhe = Math.min(0.9, w.unruhe + (f.kat === 's' ? 0.4 : 0.25)); w.kette = 0; w.ereignisse.push({ art: f.kat === 's' ? 'suess' : 'zuviel', kat: f.kat }); return; }
  w.voll[f.kat] += 1; w.gestapelt += 1; if (genau) { w.kette += 1; w.ketteMax = Math.max(w.ketteMax, w.kette); w.perfekt += 1; w.unruhe *= 0.55; } else { w.kette = 0; w.unruhe = Math.min(0.9, w.unruhe + Math.abs(d) * 0.14); }
  w.punkte += genau ? 20 + Math.min(10, w.kette) * 5 : 10; w.ereignisse.push({ art: 'stapel', kat: f.kat, genau, kette: w.kette, gruppe: !offen(w, f.kat) });
  if (GRUPPEN.every((k) => !offen(w, k))) { w.fertig += 1; w.punkte += 50; const boss = Boolean(soll(w).boss); w.wind = 0; w.herzen = Math.min(w.s.herzen, w.herzen + 1); w.ereignisse.push({ art: 'teller', nr: w.teller, boss }); if (boss) { w.phase = 'gewonnen'; w.ereignisse.push({ art: 'ende', gewonnen: true }); } else w.pause = 2.6; }
}

export function schritt(w, dt) {
  w.zeit += dt; if (w.phase !== 'laeuft') { w.amp *= 1 - dt * 2; return; } const z = soll(w); w.takt += dt * 1.75;
  if (w.pause) {
    w.pause = Math.max(0, w.pause - dt); w.amp *= 1 - dt * 3;
    if (!w.pause) { w.teller += 1; w.turm = []; w.voll = { g: 0, k: 0, e: 0 }; w.unruhe = 0; w.amp = 0; w.oben = 0; for (const k of GRUPPEN) w.zuletzt[k] = 2; w.ereignisse.push({ art: 'neu', nr: w.teller }); if (soll(w).boss) { w.boss = { naechste: 5, holt: 0, blaest: 0 }; w.ereignisse.push({ art: 'boss' }); } } return;
  }
  for (const b of w.band) b.x -= z.v * w.s.v * dt; while (w.band.length && w.band[0].x < -RAND) w.band.shift(); while (w.band.at(-1).x < RAND) lege(w, w.band.at(-1).x + ABSTAND);
  if (w.boss) { // Der Heißhunger holt sichtbar Luft und pustet dann gegen den Turm.
    const b = w.boss; if (b.blaest) { b.blaest = Math.max(0, b.blaest - dt); w.wind = b.blaest ? 1 : 0; if (!b.blaest) b.naechste = 5.5; } else if (b.holt) { b.holt = Math.max(0, b.holt - dt); if (!b.holt) { b.blaest = 1.8; w.ereignisse.push({ art: 'wind' }); } } else { b.naechste -= dt; if (b.naechste <= 0) { b.holt = 1.2; w.ereignisse.push({ art: 'luft' }); } }
  }
  w.unruhe = Math.max(0, w.unruhe - dt * 0.035); const ziel = 0.1 + schieflage(w) * 0.42 + w.unruhe + w.wind * 0.45; w.amp += (ziel - w.amp) * (1 - Math.exp(-dt * 2.2));
  w.oben += (w.turm.length * HOEHE - w.oben) * (1 - Math.exp(-dt * 5));
  if (w.fall) { w.fall.vy += FALL * dt; w.fall.y -= w.fall.vy * dt; if (w.fall.y <= w.turm.length * HOEHE) lande(w); }
}
export const berechneSterne = (w) => { const g = w.phase === 'gewonnen'; return [g, g && w.herzen >= w.s.herzen - 1, g && w.perfekt / w.gestapelt >= 0.5]; };
export const berechneXp = (w) => Math.round((w.phase === 'gewonnen' ? 60 : 10) + w.fertig * 6 + w.perfekt);

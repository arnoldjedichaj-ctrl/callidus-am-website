// Regeln des Schutzwalls für die Haut: Linien ziehen, Erreger abfangen, Wunde schließen.
// Feld: x von -50 bis 50, die Haut liegt bei y = 0, Erreger kommen von oben (negatives y).
import { erstelleZufall, istRiskant } from './regeln.js';
import { laeuft } from './rutsche.js';

export { laeuft, holeEreignisse, artErkennbar, sichtFortschritt, naechsteGefahr, nutzeStille, berechneSterne } from './rutsche.js';

// Endgegner: boss = Treffer bis zum Sieg, ramm = Tempo beim Rammen, holt = Ausholzeit, wucht = Schaden, helfer = Erreger, die er nach jedem Angriff mitbringt, luft = Ausdauer, die man vor dem Endkampf zurückbekommt.
export const STUFEN = {
  entspannt: { tempo: 0.85, menge: 0.7, schaden: 0.75, boss: 0.45, ramm: 0.72, holt: 1.5, wucht: 0.6, helfer: 0, luft: 25, xp: 1 },
  normal: { tempo: 1, menge: 0.83, schaden: 1.1, boss: 0.6, ramm: 0.78, holt: 1.35, wucht: 0.65, helfer: 1, luft: 25, xp: 1.25 },
  schwer: { tempo: 1.08, menge: 1.08, schaden: 1.3, boss: 1.3, ramm: 1, holt: 1, wucht: 1, helfer: 2, luft: 0, xp: 1.75 },
};
export const HALB = 50; export const OBEN = -128; export const STUECK = 3;
export const BOSS_R = 14; export const HAELT = 4.6;
const RISS = 30; const RISS_MIN = 9; const BOSS_LEBEN = 7; const ORT = -108;
const MENGE = 5; const TAKT = 1.3; const FUELLE = 17;
const ART = { staph: { r: 4.2, tempo: 23, biss: 0.16, nagt: 0.55 }, pilz: { r: 5, tempo: 15, biss: 0.42, nagt: 1.3 } };

export function erstelleWelt({ erreger, wallkarten, region, stufe = 'normal', heute = [], kraefte = {}, saat = Date.now(), modus = 'welt' }) {
  const k = (n) => kraefte[n] || 0; const maxHp = 100 + k('koerper') * 4 + (heute.includes('gegessen') ? 10 : 0); const vorrat = 90 + k('zukunft') * 2;
  return {
    erreger, region, modus, karten: wallkarten, stufe: STUFEN[stufe] ? stufe : 'normal', impfung: null, zufall: erstelleZufall(saat), zeit: 0, phase: 'wellen', naechsteId: 1,
    spieler: { x: 0, y: -7, ziel: null, frisst: 0, tempo: 95 * (1 + k('sport') * 0.03), hp: maxHp, maxHp, erholung: heute.includes('geschlafen') ? 0.4 : 0 },
    // „vorrat“ ist das Material zum Ziehen. Er füllt sich von selbst nach.
    vorrat, vorratMax: vorrat, fuelle: 0, flink: heute.includes('bewegt') ? 8 : 0, riss: RISS, xp: 0, xpZiel: 12, level: 1, schutz: 0, gesammelt: 0,
    sicht: 3, still: { rest: 0, pause: 0, dauer: 3 + k('geist') * 0.15, abklingzeit: heute.includes('ruhe') ? 16 : 20 },
    antibiotika: 1, boss: null, bosse: 0, naechsterBoss: region.bossZeit,
    gegner: [], wall: [], linien: 0, linie: null, stift: { x: 0, y: -30, an: false, taste: 0 }, symbole: [], symbolZeit: 7, naechste: 1.2, schlange: [],
    genommen: {}, effekte: [], ereignisse: [], kette: 0, kettenMax: 0, verlauf: [],
    statistik: { besiegt: {}, geholfen: {}, erlitten: 0, zellenVerloren: 0, unnoetig: 0, resistentGeworden: 0, teilungen: 0, kraftpunkte: {} },
  };
}

const melde = (w, art, daten = {}) => w.ereignisse.push({ art, ...daten });
const waehle = (w, liste) => liste[Math.floor(w.zufall() * liste.length)];
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const fortschritt = (w) => Math.min(1, w.zeit / w.region.bossZeit);
function abstand(px, py, s) { const dx = s.x2 - s.x1; const dy = s.y2 - s.y1; const t = klemme(((px - s.x1) * dx + (py - s.y1) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(px - s.x1 - dx * t, py - s.y1 - dy * t); }

// ---- Ziehen ----
export function setzeAn(w, x, y) {
  if (!laeuft(w)) return;
  w.linie = { id: w.linien += 1, fang: 0 }; Object.assign(w.stift, { x: klemme(x, -HALB, HALB), y: klemme(y, OBEN, -3), an: true }); greifeSymbole(w, w.stift);
}
export function ziehe(w, x, y) {
  if (!laeuft(w) || !w.linie) return;
  const p = w.stift; const zx = klemme(x, -HALB, HALB); const zy = klemme(y, OBEN, -3);
  let weg = Math.hypot(zx - p.x, zy - p.y);
  while (weg >= STUECK) {
    const n = { x: p.x + (zx - p.x) / weg * STUECK, y: p.y + (zy - p.y) / weg * STUECK };
    if (w.vorrat >= STUECK) { w.vorrat -= STUECK; w.wall.push({ id: w.naechsteId++, linie: w.linie, x1: p.x, y1: p.y, x2: n.x, y2: n.y, rest: HAELT, alter: 0 }); } else if (!w.leer) { w.leer = true; melde(w, 'wallleer'); }
    p.x = n.x; p.y = n.y; greifeSymbole(w, p); weg -= STUECK;
  }
}
export function setzeAb(w) { w.linie = null; w.stift.an = false; }
function greifeSymbole(w, p) { for (const q of w.symbole) if (!q.weg && Math.hypot(q.x - p.x, q.y - p.y) < q.r + 1.5) { q.weg = true; wirke(w, q.karte, q); } }

// ---- Erreger ----
export function setzeErreger(w, typ, x, y = OBEN) {
  const a = ART[typ]; const g = { id: w.naechsteId++, typ, x, y, r: a.r, ziel: (w.zufall() * 2 - 1) * 0.85, tempo: a.tempo * (0.9 + w.zufall() * 0.2), phase: w.zufall() * 6, klebt: null, haft: 0 };
  w.gegner.push(g); melde(w, 'neu', { typ }); return g;
}
function legeGruppe(w) {
  const p = fortschritt(w); const st = STUFEN[w.stufe]; const phase = w.region.phasen.findLast((q) => w.zeit >= q.ab); const typ = waehle(w, phase.arten);
  const n = Math.max(1, Math.round((2.3 + p * MENGE + w.bosse * 0.8) * st.menge * (typ === 'pilz' ? 0.7 : 1))); const x = (w.zufall() * 2 - 1) * 34; const muster = Math.floor(w.zufall() * 4); const rein = (dx, warte, t = typ) => w.schlange.push({ typ: t, x: klemme(dx, -44, 44), warte });
  for (let i = 0; i < n; i += 1) {
    if (muster === 0) rein(x + (i - (n - 1) / 2) * 10, 0); // Reihe: ein langer Strich fängt alle.
    else if (muster === 1) rein(x, i * 0.55); // Strom: hintereinander
    else if (muster === 2) rein(x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 8, Math.ceil(i / 2) * 0.35); // Keil
    else rein(i % 2 ? 40 : -40, Math.floor(i / 2) * 0.6); // Zange von beiden Seiten
  }
  w.naechste = (3.2 - p * TAKT) / st.tempo;
}

function friss(w, g) {
  g.weg = true; w.statistik.besiegt[g.typ] = (w.statistik.besiegt[g.typ] || 0) + 1; w.gesammelt += 1; w.kette += 1; w.kettenMax = Math.max(w.kettenMax, w.kette);
  melde(w, 'besiegt', { typ: g.typ, x: g.x, y: g.y });
  if (w.kette % 25 === 0) { w.vorrat = w.vorratMax; melde(w, 'kette', { anzahl: w.kette }); }
  w.xp += 1; if (w.xp >= w.xpZiel) { w.xp = 0; w.xpZiel += 2; w.level += 1; w.vorratMax += 4; w.vorrat = w.vorratMax; melde(w, 'level', { stufe: w.level }); }
}
function verletze(w, menge, riss, x) {
  const verlust = menge * STUFEN[w.stufe].schaden; const s = w.spieler;
  s.hp = Math.max(0, s.hp - verlust); w.statistik.erlitten += verlust; w.riss = Math.min(RISS + 6, w.riss + riss); w.kette = 0; melde(w, 'getroffen', { x, y: 0 });
  if (s.hp <= 0) { w.phase = 'verloren'; setzeAb(w); melde(w, 'ende', { gewonnen: false }); }
}

function bewegeErreger(w, dt) {
  for (const g of w.gegner) {
    if (g.weg) continue; const a = ART[g.typ];
    if (g.klebt) {
      if (g.klebt.rest <= 0) { g.klebt = null; continue; }
      g.haft += dt; g.klebt.rest -= dt * a.nagt; // Wer klebt, nagt am Wall. Pilze wachsen schneller hindurch.
      if (g.typ === 'staph' && g.haft > 3.4 && !g.geteilt && w.gegner.length < 60) { g.geteilt = true; w.statistik.teilungen += 1; const n = setzeErreger(w, 'staph', klemme(g.x + 6, -46, 46), g.y - 6); n.geteilt = true; melde(w, 'teilung', { x: g.x, y: g.y }); }
      continue;
    }
    const zx = g.ziel * w.riss; const dx = zx - g.x; const dy = 2 - g.y; const l = Math.hypot(dx, dy) || 1; const v = g.tempo * STUFEN[w.stufe].tempo * (1 + fortschritt(w) * 0.25);
    g.x = klemme(g.x + (dx / l * v + Math.cos(w.zeit * 2.2 + g.phase) * 5) * dt, -48, 48); g.y += dy / l * v * dt;
    const s = w.wall.find((q) => q.rest > 0 && abstand(g.x, g.y, q) < g.r + 0.8);
    if (s) {
      g.klebt = s; g.haft = 0; melde(w, 'gefangen', { x: g.x, y: g.y });
      if (!g.gezaehlt) { g.gezaehlt = true; s.linie.fang += 1; if (s.linie.fang === 4 || s.linie.fang === 8) { w.vorrat = Math.min(w.vorratMax, w.vorrat + 25); w.gesammelt += 4; melde(w, 'volltreffer', { anzahl: s.linie.fang, x: g.x, y: g.y }); } }
    } else if (g.y >= 0) { g.weg = true; verletze(w, g.typ === 'pilz' ? 12 : 9, 2.2, g.x); if (!laeuft(w)) return; }
  }
  w.gegner = w.gegner.filter((g) => !g.weg);
}

// Die Abwehrzelle läuft von selbst zu allem, was am Wall klebt.
function bewegeZelle(w, dt) {
  const s = w.spieler; if (s.ziel && (s.ziel.weg || !s.ziel.klebt)) { s.ziel = null; s.frisst = 0; }
  if (!s.ziel) { let nah = 1e9; for (const g of w.gegner) if (g.klebt) { const d = Math.hypot(g.x - s.x, g.y - s.y) - g.haft * 12; if (d < nah) { nah = d; s.ziel = g; } } }
  const zx = s.ziel ? s.ziel.x : 0; const zy = s.ziel ? s.ziel.y : -7; const d = Math.hypot(zx - s.x, zy - s.y); const v = s.tempo * (w.flink > 0 ? 1.7 : 1) * (s.ziel ? 1 : 0.5) * dt;
  if (d > 3) { const q = Math.min(1, v / d); s.x += (zx - s.x) * q; s.y += (zy - s.y) * q; } else if (s.ziel) { s.frisst += dt; if (s.frisst >= ART[s.ziel.typ].biss) { friss(w, s.ziel); s.ziel = null; s.frisst = 0; } }
}

// ---- Endgegner: rammt den Wall. Genug Wall im Weg wirft ihn zurück. ----
function starteBoss(w) {
  const hp = Math.round(BOSS_LEBEN * STUFEN[w.stufe].boss) + w.bosse * 2; w.phase = 'boss'; w.schlange = []; w.spieler.hp = Math.min(w.spieler.maxHp, w.spieler.hp + STUFEN[w.stufe].luft);
  w.boss = { typ: w.region.boss, x: 0, y: OBEN - 20, hp, maxHp: hp, lage: 'schwebt', rest: 3, wucht: 0, ziel: 0, alter: 0, treffer: 0, gewandelt: false }; melde(w, 'boss');
}
function bewegeBoss(w, dt) {
  const b = w.boss; const st = STUFEN[w.stufe]; b.alter += dt; b.treffer = Math.max(0, b.treffer - dt); b.rest -= dt;
  if (b.lage === 'schwebt') {
    const zx = Math.sin(b.alter * 0.9) * 28; b.x += (zx - b.x) * Math.min(1, dt * 2.5); b.y += (ORT - b.y) * Math.min(1, dt * 2.5);
    if (b.rest <= 0) { b.lage = 'zielt'; b.rest = (b.gewandelt ? 0.85 : 1.1) * st.holt; b.ziel = (w.zufall() * 2 - 1) * w.riss * 0.6; melde(w, 'warnung'); }
  } else if (b.lage === 'zielt') { if (b.rest <= 0) { b.lage = 'rammt'; b.wucht = b.gewandelt ? 7 : 6; b.start = { x: b.x, y: b.y }; } } else if (b.lage === 'rammt') {
    const dx = b.ziel - b.x; const dy = -b.y; const l = Math.hypot(dx, dy) || 1; const v = (b.gewandelt ? 82 : 66) * st.tempo * st.ramm * dt; b.x += dx / l * v; b.y += dy / l * v;
    for (const s of w.wall) if (s.rest > 0 && b.wucht > 0 && abstand(b.x, b.y, s) < BOSS_R) { s.rest = 0; b.wucht -= 1; melde(w, 'bruch', { x: s.x1, y: s.y1 }); }
    if (b.wucht <= 0) { triffBoss(w, 1); if (!w.boss || b.tot) return; zurueck(w, b); } else if (b.y >= -BOSS_R * 0.55) { verletze(w, 20 * st.wucht, 7 * st.wucht, b.x); if (!laeuft(w)) return; zurueck(w, b); }
  }
}
function zurueck(w, b) {
  b.lage = 'schwebt'; b.rest = (b.gewandelt ? 1.7 : 2.4) / STUFEN[w.stufe].tempo;
  const n = STUFEN[w.stufe].helfer + (b.gewandelt ? 1 : 0); for (let i = 0; i < n; i += 1) w.schlange.push({ typ: i % 2 ? 'staph' : 'pilz', x: klemme(b.x + (i - 1) * 22, -44, 44), warte: 0.5 + i * 0.3 });
}
export function triffBoss(w, menge) {
  const b = w.boss; if (!b || b.tot) return;
  b.hp -= menge; b.treffer = 0.35; melde(w, 'abgefangen', { x: b.x, y: b.y });
  if (!b.gewandelt && b.hp <= b.maxHp / 2) { b.gewandelt = true; melde(w, 'wandel'); }
  if (b.hp > 0) return;
  b.tot = true; w.bosse += 1; w.statistik.besiegt[b.typ] = (w.statistik.besiegt[b.typ] || 0) + 1; w.schlange = []; melde(w, 'besiegt', { typ: b.typ, boss: true, x: b.x, y: b.y });
  if (w.modus === 'endlos') { w.boss = null; w.phase = 'wellen'; w.naechsterBoss = w.zeit + 55; w.riss = Math.max(w.riss, 18); melde(w, 'bossweg'); } else { w.phase = 'gewonnen'; w.gegner = []; setzeAb(w); melde(w, 'ende', { gewonnen: true }); }
}

// ---- Symbole und Werkzeuge ----
export function wirke(w, karte, ort = {}) {
  const v = karte.werte; const s = w.spieler;
  w.genommen[karte.id] = (w.genommen[karte.id] || 0) + 1; w.statistik.kraftpunkte[karte.kraft] = (w.statistik.kraftpunkte[karte.kraft] || 0) + 1;
  w.verlauf.push({ id: karte.id, note: istRiskant(karte) ? 'riskant' : 'gut', zeit: w.zeit });
  if (v.ausdauer) s.hp = Math.min(s.maxHp, s.hp + v.ausdauer);
  if (v.riss) w.riss = klemme(w.riss + v.riss, RISS_MIN, RISS + 6);
  if (v.fuelle) w.fuelle = v.fuelle;
  if (v.flink) w.flink = v.flink;
  if (v.antibiotika) w.antibiotika += v.antibiotika;
  if (v.still) { w.still.pause = 0; w.still.rest = w.still.dauer; w.still.pause = w.still.abklingzeit; melde(w, 'stille'); }
  if (v.waescht) for (const g of w.gegner) if (!g.weg && g.y > -70) friss(w, g);
  if (v.trocknet) for (const g of w.gegner) if (!g.weg && g.typ === 'pilz') friss(w, g);
  melde(w, 'karte', { id: karte.id, note: istRiskant(karte) ? 'riskant' : 'gut', x: ort.x ?? 0, y: ort.y ?? -30 });
}
function legeSymbol(w) {
  const frei = w.karten.filter((k) => (w.genommen[k.id] || 0) < k.max && (!k.werte.trocknet || w.gegner.some((g) => g.typ === 'pilz'))); const knapp = w.spieler.hp / w.spieler.maxHp < 0.6;
  const los = frei.flatMap((k) => Array(istRiskant(k) ? 2 : k.werte.ausdauer && knapp ? 7 : 3).fill(k)); const seite = w.zufall() < 0.5 ? -1 : 1;
  w.symbole.push({ id: w.naechsteId++, karte: waehle(w, los), x: seite * 56, y: -35 - w.zufall() * 50, vx: -seite * 11, r: 7, alter: 0 }); w.symbolZeit = w.zeit + 7.5;
}

// Wirkt nur gegen Bakterien. Pilze bleiben.
export function nutzeAntibiotikum(w) {
  if (!laeuft(w)) return null;
  if (w.antibiotika <= 0) { melde(w, 'leer'); return null; }
  w.antibiotika -= 1; const bakterien = w.gegner.filter((g) => !g.weg && w.erreger[g.typ].art === 'bakterium'); const andere = w.gegner.length - bakterien.length; const unnoetig = bakterien.length < 3;
  if (unnoetig) w.statistik.unnoetig += 1; bakterien.forEach((g) => friss(w, g)); w.gegner = w.gegner.filter((g) => !g.weg);
  const ergebnis = { unnoetig, getroffen: bakterien.length, ueberlebt: 0, viren: 0, pilze: andere, resistente: 0 }; melde(w, 'antibiotikum', ergebnis); return ergebnis;
}

export function schritt(w, dt, eingabe = { x: 0, y: 0 }) {
  if (!laeuft(w)) return;
  const s = w.spieler; const zeit = dt * (w.still.rest > 0 ? 0.42 : 1); w.zeit += dt;
  if (w.still.rest > 0) w.still.rest = Math.max(0, w.still.rest - dt); else w.still.pause = Math.max(0, w.still.pause - dt);
  w.fuelle = Math.max(0, w.fuelle - dt); w.flink = Math.max(0, w.flink - dt); s.hp = Math.min(s.maxHp, s.hp + s.erholung * dt);
  w.vorrat = Math.min(w.vorratMax, w.vorrat + dt * (w.fuelle > 0 ? 34 : FUELLE)); if (w.vorrat > 25) w.leer = false;
  w.riss = Math.max(RISS_MIN, w.riss - zeit * 0.26);
  // Tastatur: Die Pfeiltasten führen den Stift.
  if (eingabe.x || eingabe.y) { if (!w.stift.taste) setzeAn(w, w.stift.x, w.stift.y); w.stift.taste = 1; const l = Math.hypot(eingabe.x, eingabe.y); const z = w.stift.weiter || { x: w.stift.x, y: w.stift.y }; z.x = klemme(z.x + eingabe.x / l * 95 * dt, -HALB, HALB); z.y = klemme(z.y + eingabe.y / l * 95 * dt, OBEN, -3); w.stift.weiter = z; ziehe(w, z.x, z.y); } else if (w.stift.taste) { w.stift.taste = 0; w.stift.weiter = null; setzeAb(w); }
  if (w.phase === 'wellen') { if (w.zeit >= w.naechsterBoss) starteBoss(w); else { w.naechste -= zeit; if (w.naechste <= 0) legeGruppe(w); } }
  for (const q of w.schlange) { q.warte -= zeit; if (q.warte <= 0) setzeErreger(w, q.typ, q.x); } w.schlange = w.schlange.filter((q) => q.warte > 0);
  if (w.zeit >= w.symbolZeit) legeSymbol(w);
  for (const q of w.symbole) { q.alter += dt; q.x += q.vx * zeit; } w.symbole = w.symbole.filter((q) => !q.weg && Math.abs(q.x) < 58);
  for (const q of w.wall) { q.alter += dt; q.rest -= zeit; }
  bewegeErreger(w, zeit); if (!laeuft(w)) return;
  bewegeZelle(w, zeit);
  if (w.phase === 'boss') bewegeBoss(w, zeit);
  w.wall = w.wall.filter((q) => q.rest > 0);
}

export function berechneXp(w) {
  const roh = w.gesammelt * 2.6 + (w.level - 1) * 8 + (w.phase === 'gewonnen' ? 80 : 0) + (w.modus === 'endlos' ? w.bosse * 50 : 0) + Math.min(40, w.kettenMax * 0.5);
  return Math.round(roh * STUFEN[w.stufe].xp);
}

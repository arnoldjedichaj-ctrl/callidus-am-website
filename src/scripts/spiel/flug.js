// Regeln des Raumschiffs für die Blutbahn: fliegen, automatisch schießen, Sauerstoff sammeln.
// Feld: x von -50 bis 50, y = 0 ist unten, Erreger kommen mit dem Strom von oben (negatives y).
import { erstelleZufall, istRiskant } from './regeln.js';
import { laeuft, nutzeStille } from './rutsche.js';

export { laeuft, nutzeStille, holeEreignisse, artErkennbar, sichtFortschritt, naechsteGefahr, berechneSterne } from './rutsche.js';

export const STUFEN = {
  entspannt: { tempo: 0.85, menge: 0.8, schaden: 0.7, boss: 0.8, xp: 1 },
  normal: { tempo: 1, menge: 1, schaden: 1, boss: 1, xp: 1.25 },
  schwer: { tempo: 1.06, menge: 1.08, schaden: 1.2, boss: 1.15, xp: 1.75 },
};
export const RAND = 45; export const OBEN = -168; export const BOSS_R = 17; export const WAFFE_MAX = 6;
const TAKT = 5; const PULS = 0.55; const BOSS_LEBEN = 520; const ORT = -122;
const ART = {
  pneumo: { r: 5, leben: 3, tempo: 34 }, staph: { r: 5, leben: 3.5, tempo: 29 }, salmonella: { r: 5, leben: 2.5, tempo: 40 },
  hib: { r: 4.6, leben: 2.5, tempo: 38 }, mrsa: { r: 6, leben: 9, tempo: 24 },
};

export function erstelleWelt({ erreger, flugkarten, region, stufe = 'normal', weite = 1, impfung = null, heute = [], kraefte = {}, saat = Date.now(), modus = 'welt' }) {
  const k = (n) => kraefte[n] || 0; const maxHp = 100 + k('koerper') * 4 + (heute.includes('gegessen') ? 10 : 0);
  return {
    weite, // Breite des Gefäßes: 1 am Handy, am breiten Bildschirm mehr. Tempo und Trefferwerte bleiben gleich.
    erreger, region, modus, karten: flugkarten, stufe: STUFEN[stufe] ? stufe : 'normal', impfung, zufall: erstelleZufall(saat), zeit: 0, phase: 'wellen', naechsteId: 1,
    spieler: { x: 0, y: -24, neigung: 0, hp: maxHp, maxHp, unverwundbar: 0, schild: 0, erholung: heute.includes('geschlafen') ? 0.4 : 0 }, soll: { x: 0, y: -24 },
    // „level“ ist die Stufe der Waffe. Sauerstoff füllt die Leiste, ein Treffer kostet eine Stufe.
    xp: 0, xpZiel: 8, level: 1, hoechste: 1, schutz: 0, gesammelt: 0, feuer: 0, staerke: 1 + k('zukunft') * 0.03, takt: 1 + k('sport') * 0.02, kraft: 0, schnell: heute.includes('bewegt') ? 8 : 0, muede: 0, helfer: 0, jaeger: 0, jagdtakt: 0,
    sicht: 3, still: { rest: 0, pause: 0, dauer: 3 + k('geist') * 0.15, abklingzeit: heute.includes('ruhe') ? 16 : 20 },
    antibiotika: 1, boss: null, bosse: 0, naechsterBoss: region.bossZeit, puls: 0, pulsPause: TAKT, weg: 0,
    gegner: [], schuesse: [], gifte: [], zellen: [], symbole: [], symbolZeit: 8, zellZeit: 1, naechste: 1.6, schlange: [],
    genommen: {}, effekte: [], ereignisse: [], kette: 0, kettenMax: 0, verlauf: [],
    statistik: { besiegt: {}, geholfen: {}, erlitten: 0, zellenVerloren: 0, unnoetig: 0, resistentGeworden: 0, teilungen: 0, kraftpunkte: {} },
  };
}

const melde = (w, art, daten = {}) => w.ereignisse.push({ art, ...daten });
const waehle = (w, liste) => liste[Math.floor(w.zufall() * liste.length)];
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const grenze = (w, x) => x + 50 * (w.weite - 1); // hält den Abstand zur Wand bei jeder Breite gleich
// Im breiten Gefäß wandert der Strom langsam hin und her. So bleibt es dort genauso dicht und schwer wie am Handy.
const mitte = (w) => Math.sin(w.zeit * 0.22) * 50 * (w.weite - 1);
const fortschritt = (w) => Math.min(1, w.zeit / w.region.bossZeit);

// Der Finger schiebt das Schiff, ohne es zu verdecken: Es zählt nur die Bewegung, nicht der Ort.
export function schiebe(w, dx, dy) { if (laeuft(w)) { w.soll.x = klemme(w.soll.x + dx, -grenze(w, RAND), grenze(w, RAND)); w.soll.y = klemme(w.soll.y + dy, -118, -7); } }

export function setzeErreger(w, typ, x, y = OBEN, extra = {}) {
  const a = ART[typ]; const leben = a.leben * (1 + fortschritt(w) * 0.9 + w.bosse * 0.25);
  const g = { id: w.naechsteId++, typ, x, y, x0: x, r: a.r, leben, maxLeben: leben, tempo: a.tempo * (0.94 + w.zufall() * 0.12), alter: 0, treffer: 0, vx: 0, teilt: 3 + w.zufall() * 2.5, giftet: 1.6 + w.zufall() * 1.6, ...extra };
  w.gegner.push(g); melde(w, 'neu', { typ }); return g;
}
function legeGruppe(w) {
  const p = fortschritt(w); const st = STUFEN[w.stufe]; const { arten } = w.region.phasen.findLast((q) => w.zeit >= q.ab); const typ = waehle(w, arten);
  const n = Math.max(2, Math.round((3 + p * 3.6 + w.bosse * 0.7) * st.menge * (typ === 'mrsa' ? 0.5 : 1))); const x = mitte(w) + (w.zufall() * 2 - 1) * 28; const m = mitte(w); const muster = Math.floor(w.zufall() * 4); const rein = (dx, warte) => w.schlange.push({ typ, x: klemme(dx, m - 40, m + 40), warte });
  for (let i = 0; i < n; i += 1) {
    if (muster === 0) rein(x, i * 0.34); // Schlange
    else if (muster === 1) rein(x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 11, Math.ceil(i / 2) * 0.24); // Keil
    else if (muster === 2) rein(m - 40 + 80 * ((i + 0.5) / n), 0); // Reihe
    else rein(m + (i % 2 ? 34 : -34), Math.floor(i / 2) * 0.4); // zwei Ströme
  }
  w.naechste = (2.9 - p * 1.05) / st.tempo;
}

function besiege(w, g) {
  if (g.weg) return; g.weg = true; w.statistik.besiegt[g.typ] = (w.statistik.besiegt[g.typ] || 0) + 1; w.kette += 1; w.kettenMax = Math.max(w.kettenMax, w.kette);
  melde(w, 'besiegt', { typ: g.typ, x: g.x, y: g.y }); if (w.kette % 25 === 0) { atme(w, 3); melde(w, 'kette', { anzahl: w.kette }); }
}
function atme(w, menge) {
  w.gesammelt += menge; w.xp += menge; if (w.xp < w.xpZiel) return;
  w.xp -= w.xpZiel;
  if (w.level < WAFFE_MAX) { w.level += 1; w.hoechste = Math.max(w.hoechste, w.level); w.xpZiel = 7 + w.level * 2; melde(w, 'waffe', { stufe: w.level }); } else { w.spieler.hp = Math.min(w.spieler.maxHp, w.spieler.hp + 8); melde(w, 'schatzluft'); }
}
function verletze(w, menge) {
  const s = w.spieler; if (s.unverwundbar > 0) return;
  s.unverwundbar = 1.3; if (s.schild > 0) { s.schild = 0; melde(w, 'schildweg', { x: s.x, y: s.y }); return; }
  const verlust = menge * STUFEN[w.stufe].schaden; s.hp = Math.max(0, s.hp - verlust); w.statistik.erlitten += verlust; w.kette = 0; if (w.level > 1) { w.level -= 1; w.xpZiel = w.level === 1 ? 8 : 7 + w.level * 2; } w.xp = Math.min(w.xp, w.xpZiel - 1);
  melde(w, 'getroffen', { x: s.x, y: s.y }); if (s.hp <= 0) { w.phase = 'verloren'; melde(w, 'ende', { gewonnen: false }); }
}

function schiesse(w, dt) {
  const s = w.spieler; w.feuer -= dt; if (w.feuer > 0) return;
  w.feuer += 0.15 / (w.takt * (w.schnell > 0 ? 1.55 : 1) * (w.muede > 0 ? 0.6 : 1)); if (w.feuer < 0) w.feuer = 0;
  const wucht = w.staerke * (w.kraft > 0 ? 1.7 : 1) * (w.puls > 0 ? 2 : 1) * (w.level >= 6 ? 1.25 : 1); const los = (dx, vx = 0) => w.schuesse.push({ x: s.x + dx, y: s.y - 7, vx, vy: -150, wucht, stark: w.puls > 0 });
  const l = w.level; if (l === 1 || l === 3 || l >= 5) los(0); if (l === 2 || l >= 4) { los(-3); los(3); } if (l >= 3) { los(-4, -24); los(4, 24); } if (w.helfer > 0) { los(-13); los(13); }
  melde(w, 'schuss');
}

function bewegeGegner(w, dt, strom) {
  const s = w.spieler; const st = STUFEN[w.stufe];
  for (const g of w.gegner) {
    if (g.weg) continue; g.alter += dt; g.treffer = Math.max(0, g.treffer - dt); const v = g.tempo * st.tempo * strom; g.y += v * dt;
    if (g.typ === 'salmonella') g.x = klemme(g.x0 + Math.sin(g.alter * 3.1) * 15, -grenze(w, 42), grenze(w, 42));
    else if (g.typ === 'pneumo') g.x = klemme(g.x0 + Math.sin(g.alter * 1.5) * 9, -grenze(w, 42), grenze(w, 42));
    else if (g.typ === 'hib') { if (g.y > OBEN + 40 && g.y < s.y) g.vx += klemme(s.x - g.x, -1, 1) * 40 * dt; g.vx = klemme(g.vx, -22, 22); g.x = klemme(g.x + g.vx * dt, -grenze(w, 43), grenze(w, 43)); }
    if (g.typ === 'mrsa' && g.y > OBEN + 12 && g.y < s.y - 30) { g.giftet -= dt; if (g.giftet <= 0) { g.giftet = 2.6; const l = Math.hypot(s.x - g.x, s.y - g.y) || 1; w.gifte.push({ x: g.x, y: g.y, vx: (s.x - g.x) / l * 42 * st.tempo, vy: (s.y - g.y) / l * 42 * st.tempo }); melde(w, 'gift'); } }
    if (g.alter > g.teilt && !g.geteilt && g.y < -70 && w.gegner.length < 45) { g.geteilt = true; w.statistik.teilungen += 1; setzeErreger(w, g.typ, klemme(g.x + (g.x > 0 ? -11 : 11), -grenze(w, 42), grenze(w, 42)), g.y, { geteilt: true }); melde(w, 'teilung', { x: g.x, y: g.y }); }
    if (Math.hypot(g.x - s.x, g.y - s.y) < g.r + 3) { besiege(w, g); verletze(w, 15); if (!laeuft(w)) return; } else if (g.y > 8) { // Entkommt mit dem Strom: kostet etwas Ausdauer.
      g.weg = true; const verlust = 3.4 * Math.min(1, st.schaden); s.hp = Math.max(0, s.hp - verlust); w.statistik.erlitten += verlust; melde(w, 'entkommen', { x: g.x, y: 4 }); if (s.hp <= 0) { w.phase = 'verloren'; melde(w, 'ende', { gewonnen: false }); return; }
    }
  }
}
function bewegeSchuesse(w, dt) {
  const b = w.boss;
  for (const q of w.schuesse) {
    if (q.jagt) { const ziel = w.gegner.filter((g) => !g.weg && g.typ === 'mrsa').sort((x, y) => Math.hypot(x.x - q.x, x.y - q.y) - Math.hypot(y.x - q.x, y.y - q.y))[0] || (b && !b.tot && !b.schild ? b : null); if (ziel) { const l = Math.hypot(ziel.x - q.x, ziel.y - q.y) || 1; q.vx += ((ziel.x - q.x) / l * 120 - q.vx) * Math.min(1, dt * 7); q.vy += ((ziel.y - q.y) / l * 120 - q.vy) * Math.min(1, dt * 7); } }
    q.x += q.vx * dt; q.y += q.vy * dt; if (q.y < OBEN + 4 || Math.abs(q.x) > grenze(w, 50) || q.y > 10) { q.weg = true; continue; }
    for (const g of w.gegner) {
      if (g.weg || Math.abs(g.x - q.x) > g.r + 1.6 || Math.abs(g.y - q.y) > g.r + 2.5) continue;
      const geimpft = w.impfung === g.typ; g.leben -= q.wucht * (geimpft ? 2 : 1); g.treffer = 0.08; q.weg = true; if (geimpft) w.statistik.geholfen.impfung = (w.statistik.geholfen.impfung || 0) + 4;
      if (g.leben <= 0) besiege(w, g); break;
    }
    if (!q.weg && b && !b.tot && Math.hypot(b.x - q.x, b.y - q.y) < BOSS_R + 1) { q.weg = true; if (b.schild) melde(w, 'prallt', { x: q.x, y: q.y }); else triffBoss(w, q.wucht); if (!w.boss || !laeuft(w)) return; }
  }
  w.schuesse = w.schuesse.filter((q) => !q.weg);
}

// ---- Endgegner MRSA: Ringe, Vorstöße und ein Schild, der alles abprallen lässt ----
function starteBoss(w) {
  const hp = BOSS_LEBEN * STUFEN[w.stufe].boss * (1 + w.bosse * 0.4); w.phase = 'boss'; w.schlange = [];
  w.boss = { typ: w.region.boss, x: 0, y: OBEN - 25, hp, maxHp: hp, alter: 0, treffer: 0, schild: false, lage: 'schwebt', rest: 2.6, folge: 0, ziel: 0, gewandelt: false }; melde(w, 'boss');
}
function ring(w, n, tempo, luecke) { const b = w.boss; const v = w.zufall(); for (let i = 0; i < n; i += 1) { const a = (i + v) / n * Math.PI * 2; if (Math.sin(a) < -0.4 || Math.abs(a - luecke) < 0.3) continue; w.gifte.push({ x: b.x, y: b.y, vx: Math.cos(a) * tempo, vy: Math.sin(a) * tempo }); } melde(w, 'gift'); }
function bewegeBoss(w, dt) {
  const b = w.boss; const s = w.spieler; const st = STUFEN[w.stufe]; b.alter += dt; b.treffer = Math.max(0, b.treffer - dt); b.rest -= dt;
  if (b.lage === 'schwebt' || b.lage === 'schild') { const zx = Math.sin(b.alter * 0.8) * grenze(w, 27); b.x += (zx - b.x) * Math.min(1, dt * 2); b.y += (ORT - b.y) * Math.min(1, dt * 2); }
  if (b.lage === 'rammt') { b.y += 118 * st.tempo * dt; if (b.y > -20) { b.lage = 'schwebt'; b.rest = 1.6; } }
  if (Math.hypot(b.x - s.x, b.y - s.y) < BOSS_R + 1.5) { verletze(w, 20); if (!laeuft(w)) return; }
  if (b.lage === 'zielt') b.x += (b.ziel - b.x) * Math.min(1, dt * 4);
  if (b.rest > 0) return;
  if (b.lage === 'zielt') { b.lage = 'rammt'; b.rest = 9; return; }
  if (b.lage === 'schild') { b.schild = false; b.lage = 'schwebt'; b.rest = 1.2; melde(w, 'schildfaellt'); return; }
  const tat = b.folge % 5; b.folge += 1; const luecke = Math.atan2(s.y - b.y, s.x - b.x) + (w.zufall() < 0.5 ? -0.45 : 0.45);
  if (tat === 0 || tat === 2) { ring(w, b.gewandelt ? 22 : 16, (b.gewandelt ? 42 : 35) * st.tempo, luecke); b.rest = b.gewandelt ? 1.4 : 1.9; } else if (tat === 1) { for (const dx of b.gewandelt ? [-24, 0, 24] : [-18, 18]) setzeErreger(w, 'mrsa', klemme(b.x + dx, -grenze(w, 40), grenze(w, 40)), b.y + 8, { geteilt: true, leben: 6, maxLeben: 6 }); b.rest = 2; } else if (tat === 3) { b.lage = 'zielt'; b.ziel = s.x; b.rest = b.gewandelt ? 0.8 : 1.05; melde(w, 'warnung'); } else { b.lage = 'schild'; b.schild = true; b.rest = 2.6; melde(w, 'schild'); }
}
export function triffBoss(w, menge) {
  const b = w.boss; if (!b || b.tot) return; b.hp -= menge; b.treffer = 0.08; melde(w, 'bosstreffer');
  if (!b.gewandelt && b.hp < b.maxHp / 2) { b.gewandelt = true; melde(w, 'wandel'); }
  if (b.hp > 0) return;
  b.tot = true; w.bosse += 1; w.statistik.besiegt[b.typ] = (w.statistik.besiegt[b.typ] || 0) + 1; w.gifte = []; w.schlange = []; melde(w, 'besiegt', { typ: b.typ, boss: true, x: b.x, y: b.y });
  if (w.modus === 'endlos') { w.boss = null; w.phase = 'wellen'; w.naechsterBoss = w.zeit + 55; melde(w, 'bossweg'); } else { w.phase = 'gewonnen'; w.gegner = []; melde(w, 'ende', { gewonnen: true }); }
}

export function wirke(w, karte, ort = {}) {
  const v = karte.werte; const s = w.spieler;
  w.genommen[karte.id] = (w.genommen[karte.id] || 0) + 1; w.statistik.kraftpunkte[karte.kraft] = (w.statistik.kraftpunkte[karte.kraft] || 0) + 1;
  w.verlauf.push({ id: karte.id, note: istRiskant(karte) ? 'riskant' : 'gut', zeit: w.zeit });
  if (v.ausdauer) s.hp = Math.min(s.maxHp, s.hp + v.ausdauer);
  for (const n of ['kraft', 'schnell', 'helfer', 'jaeger']) if (v[n]) w[n] = v[n];
  if (v.schild) s.schild = 1;
  if (v.muede) w.muedeAb = w.zeit + v.schnell;
  if (v.antibiotika) w.antibiotika += v.antibiotika;
  if (v.still) { w.still.pause = 0; w.still.rest = 0; nutzeStille(w); }
  melde(w, 'karte', { id: karte.id, note: istRiskant(karte) ? 'riskant' : 'gut', x: ort.x ?? s.x, y: ort.y ?? s.y });
}
function legeSymbol(w) {
  const frei = w.karten.filter((k) => (w.genommen[k.id] || 0) < k.max && (!k.werte.jaeger || w.boss || w.gegner.some((g) => g.typ === 'mrsa')) && (!k.werte.schild || !w.spieler.schild)); const knapp = w.spieler.hp / w.spieler.maxHp < 0.6;
  const los = frei.flatMap((k) => Array(istRiskant(k) ? 2 : k.werte.ausdauer && knapp ? 7 : 3).fill(k)); w.symbole.push({ id: w.naechsteId++, karte: waehle(w, los), x: mitte(w) + (w.zufall() * 2 - 1) * 36, y: OBEN, r: 7, alter: 0 }); w.symbolZeit = w.zeit + 8;
}

// Wirkt auf empfindliche Bakterien. MRSA bleibt unbeeindruckt.
export function nutzeAntibiotikum(w) {
  if (!laeuft(w)) return null;
  if (w.antibiotika <= 0) { melde(w, 'leer'); return null; }
  w.antibiotika -= 1; const da = w.gegner.filter((g) => !g.weg); const treffer = da.filter((g) => !w.erreger[g.typ].immerResistent); const unnoetig = treffer.length < 3;
  if (unnoetig) w.statistik.unnoetig += 1; treffer.forEach((g) => besiege(w, g)); w.gegner = w.gegner.filter((g) => !g.weg);
  const ergebnis = { unnoetig, getroffen: treffer.length, ueberlebt: 0, viren: 0, resistente: da.length - treffer.length + (w.boss ? 1 : 0) }; melde(w, 'antibiotikum', ergebnis); return ergebnis;
}

export function schritt(w, dt, eingabe = { x: 0, y: 0 }) {
  if (!laeuft(w)) return;
  const s = w.spieler; const st = STUFEN[w.stufe]; const ruhe = w.still.rest > 0 ? 0.42 : 1; const zeit = dt * ruhe; w.zeit += dt;
  if (w.still.rest > 0) w.still.rest = Math.max(0, w.still.rest - dt); else w.still.pause = Math.max(0, w.still.pause - dt);
  for (const n of ['kraft', 'schnell', 'helfer', 'jaeger', 'muede']) w[n] = Math.max(0, w[n] - dt);
  if (w.muedeAb && w.zeit >= w.muedeAb) { w.muedeAb = 0; w.muede = 6; melde(w, 'preis', { effekt: 'muede' }); }
  s.unverwundbar = Math.max(0, s.unverwundbar - dt); s.hp = Math.min(s.maxHp, s.hp + s.erholung * dt);
  // Puls: Jeder Herzschlag schiebt den Strom an und verdoppelt kurz die Schüsse.
  if (w.puls > 0) w.puls = Math.max(0, w.puls - zeit); else { w.pulsPause -= zeit; if (w.pulsPause <= 0) { w.pulsPause = TAKT - PULS; w.puls = PULS; melde(w, 'stroemung', { winkel: 1.57 }); } }
  const strom = w.puls > 0 ? 1.9 : 1; w.weg += (30 + 14 * fortschritt(w)) * st.tempo * strom * zeit;
  if (eingabe.x || eingabe.y) { const l = Math.max(1, Math.hypot(eingabe.x, eingabe.y)); schiebe(w, eingabe.x / l * 78 * dt, eingabe.y / l * 78 * dt); }
  const dx = w.soll.x - s.x; const dy = w.soll.y - s.y; const d = Math.hypot(dx, dy); const v = Math.min(1, 125 * dt / (d || 1)); s.x += dx * v; s.y += dy * v; s.neigung += (klemme(dx * 0.12, -1, 1) - s.neigung) * Math.min(1, dt * 12);
  schiesse(w, dt); if (w.jaeger > 0) { w.jagdtakt -= dt; if (w.jagdtakt <= 0) { w.jagdtakt = 0.45; w.schuesse.push({ x: s.x, y: s.y - 6, vx: (w.zufall() - 0.5) * 80, vy: -70, wucht: 3, jagt: true }); } }
  if (w.phase === 'wellen') { if (w.zeit >= w.naechsterBoss) starteBoss(w); else { w.naechste -= zeit; if (w.naechste <= 0) legeGruppe(w); } }
  for (const q of w.schlange) { q.warte -= zeit; if (q.warte <= 0) setzeErreger(w, q.typ, q.x); } w.schlange = w.schlange.filter((q) => q.warte > 0);
  if (w.zeit >= w.symbolZeit) legeSymbol(w);
  if (w.zeit >= w.zellZeit) { w.zellZeit = w.zeit + 1.05 + w.zufall() * 0.9; const n = w.zufall() < 0.3 ? 3 : 1; const x = mitte(w) + (w.zufall() * 2 - 1) * 36; for (let i = 0; i < n; i += 1) w.zellen.push({ id: w.naechsteId++, x: klemme(x + Math.sin(i * 1.4) * 9, -grenze(w, 40), grenze(w, 40)), y: OBEN - i * 13, dreh: w.zufall() * 6 }); }
  for (const q of w.symbole) { q.alter += dt; q.y += 25 * strom * zeit; if (Math.hypot(q.x - s.x, q.y - s.y) < q.r + 5.5) { q.weg = true; wirke(w, q.karte, q); } } w.symbole = w.symbole.filter((q) => !q.weg && q.y < 14);
  for (const q of w.zellen) { q.y += 33 * strom * zeit; if (Math.hypot(q.x - s.x, q.y - s.y) < 11) { q.weg = true; atme(w, 1); melde(w, 'energie', { x: q.x, y: q.y }); } } w.zellen = w.zellen.filter((q) => !q.weg && q.y < 14);
  bewegeGegner(w, zeit, strom); if (!laeuft(w)) return;
  if (w.phase === 'boss') { bewegeBoss(w, zeit); if (!laeuft(w)) return; }
  bewegeSchuesse(w, zeit); if (!laeuft(w)) return;
  for (const q of w.gifte) { q.x += q.vx * zeit; q.y += q.vy * zeit; if (Math.hypot(q.x - s.x, q.y - s.y) < 4.4) { q.weg = true; verletze(w, 11); if (!laeuft(w)) return; } }
  w.gifte = w.gifte.filter((q) => !q.weg && Math.abs(q.x) < grenze(w, 52) && q.y < 12 && q.y > OBEN - 5); w.gegner = w.gegner.filter((g) => !g.weg);
}

export function berechneXp(w) {
  const besiegt = Object.values(w.statistik.besiegt).reduce((a, b) => a + b, 0);
  const roh = besiegt * 1.7 + w.gesammelt * 0.9 + (w.hoechste - 1) * 10 + (w.phase === 'gewonnen' ? 80 : 0) + (w.modus === 'endlos' ? w.bosse * 50 : 0) + Math.min(40, w.kettenMax * 0.4);
  return Math.round(roh * STUFEN[w.stufe].xp);
}

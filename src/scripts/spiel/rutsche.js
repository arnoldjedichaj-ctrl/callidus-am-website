// Regeln der Rutschpartie durch den Darm: drei Bahnen, ausweichen, springen,
// gute Bakterien sammeln. Kennt wie regeln.js weder Bildschirm noch DOM.
import { erstelleZufall, istRiskant } from './regeln.js';

// luft: Abstand der Reihen, eng: wie oft zwei Bahnen zugleich zu sind, ladung: gute Bakterien bis zum Schutz, pause: Sekunden unverwundbar nach einem Treffer.
export const STUFEN = {
  entspannt: { tempo: 0.82, luft: 1.4, schaden: 0.5, boss: 0.55, eng: 0.3, ladung: 18, pause: 1.8, xp: 1 },
  normal: { tempo: 1, luft: 1.18, schaden: 0.8, boss: 0.7, eng: 0.55, ladung: 20, pause: 1.6, xp: 1.25 },
  schwer: { tempo: 1.16, luft: 0.9, schaden: 1.5, boss: 1.25, eng: 1, ladung: 26, pause: 1.2, xp: 1.75 },
};
export const SICHTWEITE = 92;
export const BOSS_VORAUS = 30;
const SCHUTZ = 4.5; const SPRUNG = 0.66; const BOSS_LEBEN = 80;
const BAHNEN = [-1, 0, 1];

export function erstelleWelt({ erreger, rutschkarten, region, stufe = 'normal', heute = [], kraefte = {}, saat = Date.now(), modus = 'welt' }) {
  const k = (n) => kraefte[n] || 0; const maxHp = 100 + k('koerper') * 4 + (heute.includes('gegessen') ? 10 : 0);
  return {
    erreger, region, modus, karten: rutschkarten, stufe: STUFEN[stufe] ? stufe : 'normal', impfung: null, zufall: erstelleZufall(saat),
    zeit: 0, phase: 'wellen', weg: 0, tempo: 0, bis: 34, dinge: [], warnungen: [], wuerfe: [], naechsteId: 1,
    spieler: { spur: 0, x: 0, y: 0, sprung: 0, hp: maxHp, maxHp, unverwundbar: 0, erholung: heute.includes('geschlafen') ? 0.4 : 0 },
    // „xp“ ist hier die Ladung aus guten Bakterien: Ist sie voll, schützt sie dich.
    xp: 0, xpZiel: (STUFEN[stufe] || STUFEN.normal).ladung, level: 1, schutz: 0, magnet: heute.includes('bewegt') ? 8 : 0, gesammelt: 0,
    sicht: 3, still: { rest: 0, pause: 0, dauer: 3 + k('geist') * 0.15, abklingzeit: heute.includes('ruhe') ? 16 : 20 },
    antibiotika: 1, boss: null, bosse: 0, naechsterBoss: region.bossZeit, treffer: 1 + k('zukunft') * 0.04,
    symbolZeit: 7, welleZeit: 20, welleBis: 0, genommen: {}, effekte: [], ereignisse: [],
    kette: 0, kettenMax: 0, verlauf: [],
    statistik: { besiegt: {}, geholfen: {}, erlitten: 0, zellenVerloren: 0, unnoetig: 0, resistentGeworden: 0, teilungen: 0, kraftpunkte: {} },
  };
}

const melde = (w, art, daten = {}) => w.ereignisse.push({ art, ...daten });
export const holeEreignisse = (w) => w.ereignisse.splice(0);
export const laeuft = (w) => w.phase === 'wellen' || w.phase === 'boss';
export const artErkennbar = () => true;
export const sichtFortschritt = () => 1;
export const naechsteGefahr = () => null;
const waehle = (w, liste) => liste[Math.floor(w.zufall() * liste.length)];
const fortschritt = (w) => Math.min(1, w.zeit / w.region.bossZeit);
const leg = (w, art, spur, z, extra = {}) => { const d = { id: w.naechsteId++, art, spur, x: spur, z, y: 0, ...extra }; w.dinge.push(d); return d; };

export function lenke(w, richtung) {
  if (!laeuft(w)) return false;
  const neu = Math.max(-1, Math.min(1, w.spieler.spur + richtung)); if (neu === w.spieler.spur) return false;
  w.spieler.spur = neu; melde(w, 'lenken', { richtung }); return true;
}
export function springe(w) {
  if (!laeuft(w) || w.spieler.sprung > 0) return false;
  w.spieler.sprung = SPRUNG; melde(w, 'sprung'); return true;
}

function legeErreger(w, spur, z, extra) {
  const phase = w.region.phasen.findLast((p) => w.zeit >= p.ab);
  const typ = extra?.typ || waehle(w, phase.arten); melde(w, 'neu', { typ });
  return leg(w, 'erreger', spur, z, { ...extra, typ });
}
const spurGut = (w, spur, z, anzahl, bogen = false) => { for (let i = 0; i < anzahl; i += 1) leg(w, 'gut', spur, z + i * 2.6, { y: bogen ? 1.5 * Math.sin(((i + 0.5) / anzahl) * Math.PI) : 0 }); };

// Jede Reihe lässt immer mindestens einen Weg frei: eine Bahn oder den Sprung.
function legeReihe(w, z) {
  const p = fortschritt(w); const wurf = w.zufall(); const mischung = [...BAHNEN].sort(() => w.zufall() - 0.5); const [a, b, c] = mischung;
  if (w.zeit >= w.symbolZeit) {
    w.symbolZeit = w.zeit + 8.5; const frei = w.karten.filter((k) => (w.genommen[k.id] || 0) < k.max);
    const voll = w.spieler.hp / w.spieler.maxHp; const los = frei.flatMap((k) => Array(istRiskant(k) ? 2 : k.werte.ausdauer && voll < 0.6 ? 6 : 3).fill(k));
    leg(w, 'symbol', a, z, { karte: waehle(w, los) }); legeErreger(w, b, z); return;
  }
  if (wurf < 0.2 + p * 0.06) { leg(w, 'falte', 0, z); spurGut(w, a, z - 5.2, 5, true); return; }
  if (wurf < 0.42 && p > 0.2) { // Schwimmt einmal in die Nachbarbahn. Die dritte Bahn bleibt frei.
    const [von, nach, frei] = w.zufall() < 0.5 ? [0, a || b, -(a || b)] : [a || b, 0, -(a || b)];
    legeErreger(w, von, z, { nach, typ: w.zeit > (w.region.phasen[2]?.ab ?? 0) && w.zufall() < 0.6 ? 'campylo' : undefined }); spurGut(w, frei, z - 2.6, 3); return;
  }
  if (wurf < 0.42 + (0.08 + p * 0.3) * STUFEN[w.stufe].eng) { legeErreger(w, a, z); legeErreger(w, b, z); spurGut(w, c, z - 3, 4); return; }
  legeErreger(w, a, z); spurGut(w, w.zufall() < 0.7 ? b : c, z - 5, 5);
}

function baueStrecke(w) {
  if (w.phase !== 'wellen') return;
  while (w.bis < w.weg + SICHTWEITE) {
    if (w.zeit >= w.welleZeit) { // Darmwelle: kurzer Schub ohne Erreger, dafür mit vielen guten Bakterien.
      w.welleZeit = w.zeit + 26; const von = w.bis; w.bis += 72; let spur = waehle(w, BAHNEN);
      for (let z = von + 4; z < w.bis - 8; z += 13) { spurGut(w, spur, z, 5); spur = spur === 0 ? waehle(w, [-1, 1]) : 0; }
      leg(w, 'welle', 0, von, { ende: w.bis - 6 }); continue;
    }
    legeReihe(w, w.bis);
    w.bis += (15 + 11 * fortschritt(w)) * (1.12 - 0.3 * fortschritt(w)) * STUFEN[w.stufe].luft * STUFEN[w.stufe].tempo;
  }
}

function starteBoss(w) {
  const hp = BOSS_LEBEN * STUFEN[w.stufe].boss * (1 + w.bosse * 0.35);
  w.phase = 'boss'; w.dinge = w.dinge.filter((d) => d.z < w.weg + 24); w.welleBis = 0;
  w.boss = { typ: w.region.boss, x: 0, ziel: 0, hp, maxHp: hp, pause: 2.2, gewandelt: false, treffer: 0, alter: 0, wuerfe: 0 };
  melde(w, 'boss');
}

function bewegeBoss(w, zeit) {
  const b = w.boss; b.alter += zeit; b.treffer = Math.max(0, b.treffer - zeit);
  b.x += (b.ziel - b.x) * Math.min(1, zeit * 5); b.pause -= zeit;
  if (b.pause <= 0) {
    b.pause = (b.gewandelt ? 1.12 : 1.4) * STUFEN[w.stufe].luft; b.wuerfe += 1; const [a, c, frei] = [...BAHNEN].sort(() => w.zufall() - 0.5); b.ziel = a;
    if (b.wuerfe % 5 === 0) w.warnungen.push({ rest: 0.7, dauer: 0.7, falte: true, spuren: [-1, 0, 1], gut: a });
    else w.warnungen.push({ rest: 0.7, dauer: 0.7, spuren: w.zufall() < (b.gewandelt ? 1 : 0.45) * STUFEN[w.stufe].eng ? [a, c] : [a], gut: frei, symbol: b.wuerfe % 7 === 3 });
  }
  for (const x of w.warnungen) {
    x.rest -= zeit; if (x.rest > 0) continue;
    const z = w.weg + BOSS_VORAUS;
    if (x.falte) { leg(w, 'falte', 0, z); spurGut(w, x.gut, z - 5.2, 5, true); continue; }
    for (const s of x.spuren) legeErreger(w, s, z, { typ: 'noro' });
    if (x.symbol) leg(w, 'symbol', x.gut, z + 3, { karte: w.karten.find((k) => k.id === (w.spieler.hp < w.spieler.maxHp * 0.6 ? 'trinken' : 'haende')) }); else spurGut(w, x.gut, z - 3, 4);
  }
  w.warnungen = w.warnungen.filter((x) => x.rest > 0);
  for (const t of w.wuerfe) { t.rest -= zeit; if (t.rest <= 0) triffBoss(w, t.menge); if (!w.boss) break; }
  w.wuerfe = w.wuerfe.filter((t) => t.rest > 0);
}

export function triffBoss(w, menge) {
  const b = w.boss; if (!b || b.tot) return;
  b.hp -= menge * w.treffer; b.treffer = 0.15; melde(w, 'bosstreffer');
  if (!b.gewandelt && b.hp < b.maxHp / 2) { b.gewandelt = true; melde(w, 'wandel'); }
  if (b.hp > 0) return;
  b.tot = true; w.bosse += 1; w.statistik.besiegt[b.typ] = (w.statistik.besiegt[b.typ] || 0) + 1; w.warnungen = []; w.wuerfe = [];
  melde(w, 'besiegt', { typ: b.typ, boss: true });
  if (w.modus === 'endlos') { w.boss = null; w.phase = 'wellen'; w.naechsterBoss = w.zeit + 65; w.bis = Math.max(w.weg + 40, w.bis); melde(w, 'bossweg'); } else { w.phase = 'gewonnen'; melde(w, 'ende', { gewonnen: true }); }
}

function besiege(w, d) {
  d.weg = true; w.statistik.besiegt[d.typ] = (w.statistik.besiegt[d.typ] || 0) + 1;
  melde(w, 'besiegt', { typ: d.typ, x: d.x, z: d.z - w.weg, y: 0.7 });
}

function lade(w, menge) {
  if (w.schutz > 0) return;
  w.xp += menge;
  if (w.xp >= w.xpZiel) { w.xp = 0; w.level += 1; w.schutz = SCHUTZ; melde(w, 'schutz'); }
}

function verletze(w, d) {
  const verlust = 17 * STUFEN[w.stufe].schaden; const s = w.spieler;
  s.hp = Math.max(0, s.hp - verlust); s.unverwundbar = STUFEN[w.stufe].pause; w.kette = 0; w.statistik.erlitten += verlust; d.beruehrt = true;
  melde(w, 'getroffen');
  if (s.hp <= 0) { w.phase = 'verloren'; melde(w, 'ende', { gewonnen: false }); }
}

export function wirke(w, karte) {
  const v = karte.werte; const s = w.spieler;
  w.genommen[karte.id] = (w.genommen[karte.id] || 0) + 1; w.statistik.kraftpunkte[karte.kraft] = (w.statistik.kraftpunkte[karte.kraft] || 0) + 1;
  w.verlauf.push({ id: karte.id, note: istRiskant(karte) ? 'riskant' : 'gut', zeit: w.zeit });
  if (v.ausdauer) s.hp = Math.min(s.maxHp, s.hp + v.ausdauer);
  if (v.ladung) lade(w, v.ladung);
  if (v.magnet) w.magnet = v.magnet;
  if (v.antibiotika) w.antibiotika += v.antibiotika;
  if (v.still) { w.still.pause = 0; nutzeStille(w); }
  if (v.leert) { w.xp = 0; w.schutz = 0; }
  if (v.waescht) { for (const d of w.dinge) if (d.art === 'erreger' && !d.weg && d.z < w.weg + 60) besiege(w, d); if (w.boss) triffBoss(w, 6); }
  melde(w, 'karte', { id: karte.id, note: istRiskant(karte) ? 'riskant' : 'gut' });
}

// Entfernt sichtbare Bakterien. Viren bleiben, und auch die guten Bakterien leiden.
export function nutzeAntibiotikum(w) {
  if (!laeuft(w)) return null;
  if (w.antibiotika <= 0) { melde(w, 'leer'); return null; }
  w.antibiotika -= 1;
  const nah = w.dinge.filter((d) => d.art === 'erreger' && !d.weg && d.z > w.weg && d.z < w.weg + 70); const bakterien = nah.filter((d) => w.erreger[d.typ].art === 'bakterium');
  const unnoetig = bakterien.length < 2; if (unnoetig) w.statistik.unnoetig += 1;
  bakterien.forEach((d) => besiege(w, d)); w.xp = 0; w.schutz = 0;
  for (const d of w.dinge) if (d.art === 'gut' && d.z < w.weg + 40) d.weg = true;
  const ergebnis = { unnoetig, getroffen: bakterien.length, ueberlebt: 0, viren: nah.length - bakterien.length, resistente: 0 };
  melde(w, 'antibiotikum', ergebnis); return ergebnis;
}

export function nutzeStille(w) {
  if (!laeuft(w) || w.still.pause > 0 || w.still.rest > 0) return false;
  w.still.rest = w.still.dauer; w.still.pause = w.still.abklingzeit; melde(w, 'stille'); return true;
}

export function schritt(w, dt) {
  if (!laeuft(w)) return;
  const s = w.spieler; const st = STUFEN[w.stufe]; const zeit = dt * (w.still.rest > 0 ? 0.45 : 1);
  w.zeit += dt;
  if (w.still.rest > 0) w.still.rest = Math.max(0, w.still.rest - dt); else w.still.pause = Math.max(0, w.still.pause - dt);
  w.schutz = Math.max(0, w.schutz - dt); w.magnet = Math.max(0, w.magnet - dt);
  s.unverwundbar = Math.max(0, s.unverwundbar - dt); s.hp = Math.min(s.maxHp, s.hp + s.erholung * dt);
  if (w.phase === 'wellen' && w.zeit >= w.naechsterBoss) starteBoss(w);
  const soll = (w.phase === 'boss' ? 21 : 15 + 11 * fortschritt(w) + (w.modus === 'endlos' ? Math.min(8, w.bosse * 2) : 0)) * st.tempo * (w.weg < w.welleBis ? 1.65 : 1);
  w.tempo += (soll - w.tempo) * Math.min(1, dt * 3); w.weg += w.tempo * zeit;
  s.x += Math.max(-dt * 7.5, Math.min(dt * 7.5, s.spur - s.x));
  if (s.sprung > 0) { s.sprung = Math.max(0, s.sprung - zeit); const t = 1 - s.sprung / SPRUNG; s.y = 1.75 * 4 * t * (1 - t); } else s.y = 0;
  baueStrecke(w);
  if (w.phase === 'boss') bewegeBoss(w, zeit);
  if (!laeuft(w)) return;

  for (const d of w.dinge) {
    const vor = d.z - w.weg;
    if (d.weg || d.beruehrt) continue;
    if (d.nach !== undefined && vor < 40) d.x += Math.max(-zeit * 1.5, Math.min(zeit * 1.5, d.nach - d.x));
    if (d.art === 'welle') { if (vor <= 0) { d.weg = true; w.welleBis = d.ende; melde(w, 'stroemung', { winkel: 0 }); } continue; }
    if (d.art === 'gut') {
      if (w.magnet > 0 && vor < 16) { d.x += (s.x - d.x) * Math.min(1, zeit * 9); d.y += (s.y - d.y) * Math.min(1, zeit * 9); }
      if (Math.abs(vor) < 1 && Math.abs(d.x - s.x) < 0.55 && Math.abs(d.y - s.y) < 1.15) {
        d.weg = true; w.gesammelt += 1; w.kette += 1; w.kettenMax = Math.max(w.kettenMax, w.kette); lade(w, 1); melde(w, 'energie');
        if (w.kette % 25 === 0) { lade(w, 4); melde(w, 'kette', { anzahl: w.kette }); }
        if (w.boss) w.wuerfe.push({ rest: 0.45, dauer: 0.45, menge: 1, x: s.x });
      }
      continue;
    }
    if (Math.abs(vor) > 0.9) continue;
    if (d.art === 'symbol') { if (Math.abs(d.x - s.x) < 0.6 && s.y < 1.5) { d.weg = true; wirke(w, d.karte); } continue; }
    const trifft = d.art === 'falte' ? s.y < 0.5 && Math.abs(vor) < 0.5 : Math.abs(d.x - s.x) < 0.58 && s.y < 0.95;
    if (!trifft) continue;
    if (w.schutz > 0) { if (d.art === 'erreger') besiege(w, d); continue; }
    if (s.unverwundbar <= 0) { verletze(w, d); if (!laeuft(w)) return; }
  }
  w.dinge = w.dinge.filter((d) => !d.weg && d.z > w.weg - 6);
}

export function berechneXp(w) {
  const besiegt = Object.values(w.statistik.besiegt).reduce((a, b) => a + b, 0);
  const roh = w.gesammelt * 0.8 + besiegt * 2 + (w.level - 1) * 8 + (w.phase === 'gewonnen' ? 80 : 0) + (w.modus === 'endlos' ? w.bosse * 50 : 0) + Math.min(40, w.kettenMax * 0.4);
  return Math.round(roh * STUFEN[w.stufe].xp);
}
export const berechneSterne = (w) => (w.phase === 'gewonnen'
  ? [true, w.spieler.hp >= w.spieler.maxHp / 2, w.statistik.unnoetig === 0] : [false, false, false]);

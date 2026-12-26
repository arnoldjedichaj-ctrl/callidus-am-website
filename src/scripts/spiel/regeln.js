// Spielregeln von LUCIDUS. Kennt weder Bildschirm noch DOM und lässt sich darum
// in Node testen (tests/spiel.test.mjs). Die Ansichten lesen die Welt nur.

export const WELT_RADIUS = 900;
export const BOSS_ZEIT = 165;
export const MAX_GEGNER = 150;
export const SICHT = { REFLEX: 1, ACHTSAMKEIT: 2, KLARHEIT: 3 };
const SICHT_AB = { 2: 40, 3: 118 };

export const STUFEN = {
  entspannt: { name: 'Entspannt', leben: 0.9, menge: 0.95, schaden: 0.75, xp: 1 },
  normal: { name: 'Normal', leben: 1.25, menge: 1.3, schaden: 1.2, xp: 1.25 },
  schwer: { name: 'Schwer', leben: 1.5, menge: 1.6, schaden: 1.5, xp: 1.75 },
};

// Gilt, wenn keine Welt aus spiel-welten.json übergeben wird (Tests).
const STANDARD = { id: 'atemwege', boss: 'influenza', bossZeit: BOSS_ZEIT, elite: [], startSicht: 1, phagenZiel: 'pneumo', phasen: [{ ab: 0, takt: 0.95, arten: ['rhino'] }] };
// Symbole liegen auf dem Feld und wirken beim Einsammeln.
const SYMBOL = { takt: 8, dauer: 15, hoechstens: 4, r: 27 };

const abstand2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

export function erstelleZufall(saat) {
  let s = saat >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function erstelleWelt({ erreger, karten, stufe = 'normal', impfung = null, heute = [], kraefte = {}, saat = Date.now(), region = STANDARD, modus = 'welt' }) {
  const zufall = erstelleZufall(saat);
  const k = (name) => kraefte[name] || 0;
  const maxHp = 100 + k('koerper') * 4 + (heute.includes('gegessen') ? 10 : 0);
  const w = {
    erreger, region, modus, karten: karten.filter((c) => !c.welten || c.welten.includes(region.id)), stufe: STUFEN[stufe] ? stufe : 'normal', impfung, zufall,
    zeit: 0, phase: 'wellen', naechsteId: 1, spawnRest: 0.5,
    spieler: {
      x: 0, y: 0, r: 17, blick: 0, bewegt: false,
      hp: maxHp, maxHp, unverwundbar: 0,
      tempo: 178 * (1 + k('sport') * 0.02) * (heute.includes('bewegt') ? 1.05 : 1),
      schaden: 17 * (1 + k('zukunft') * 0.03), rate: 2.4, reichweite: 310, strahlen: 1,
      erholung: heute.includes('geschlafen') ? 0.6 : 0.35, schutz: 1, magnet: 95,
      angriffRest: 0,
    },
    gegner: [], geschosse: [], energie: [], zellen: [], helfer: 0, helferWinkel: 0,
    level: 1, xp: 0, xpZiel: 5,
    bewusstsein: k('geist') * 3 + (heute.includes('ruhe') ? 12 : 0), sicht: SICHT.REFLEX,
    getestet: false, symbole: [], symbolRest: 1.5, genommen: {}, effekte: [],
    antibiotika: 1, resistenz: 0.08, phagen: 0, phagenRest: 1, virenhemmer: false,
    still: { rest: 0, pause: 0, dauer: 3.2, abklingzeit: 24 },
    boss: null, bosse: 0, naechsterBoss: region.bossZeit, eliten: 0, ereignisse: [],
    kugeln: [], flecken: [], menge: 1, pilzfaktor: 1, strom: { rest: 0, pause: region.stroemung?.takt || 0, winkel: 0 },
    kette: 0, kettenRest: 0, kettenMax: 0, verlauf: [],
    statistik: { besiegt: {}, geholfen: {}, erlitten: 0, zellenVerloren: 0, unnoetig: 0, resistentGeworden: 0, teilungen: 0, kraftpunkte: {} },
  };
  for (let i = 0; i < 16; i += 1) {
    const winkel = (i / 16) * Math.PI * 2 + zufall() * 0.3;
    const weite = i % 2 ? 330 + zufall() * 120 : 590 + zufall() * 170;
    w.zellen.push({ id: i, x: Math.cos(winkel) * weite, y: Math.sin(winkel) * weite, r: 30, zustand: 'gesund', rest: 0, hp: 30, von: null });
  }
  if (region.startSicht > 1) { w.sicht = region.startSicht; w.bewusstsein += SICHT_AB[region.startSicht]; }
  // Ein paar Erreger sind schon nah, damit es sofort losgeht.
  for (let i = 0; i < 5; i += 1) {
    const a = zufall() * 6.283;
    erzeugeGegner(w, region.phasen[0].arten[0], Math.cos(a) * (300 + i * 25), Math.sin(a) * (300 + i * 25));
  }
  return w;
}

const melde = (w, art, daten = {}) => w.ereignisse.push({ art, ...daten });
export const holeEreignisse = (w) => w.ereignisse.splice(0);

function faktor(w, feld) {
  return w.effekte.reduce((wert, e) => wert * (e[feld] ?? 1), 1);
}

export function erzeugeGegner(w, typ, x, y, extra = {}) {
  if (w.gegner.length >= MAX_GEGNER) return null;
  const d = w.erreger[typ];
  const wachstum = 1 + w.zeit / 300;
  const hp = d.leben * STUFEN[w.stufe].leben * wachstum * (w.region.schwere || 1);
  const g = {
    id: w.naechsteId++, typ, x, y, r: d.radius, hp, maxHp: hp, dreh: w.zufall() * 6.28,
    treffer: 0, teilung: d.teilung ? d.teilung * (0.75 + w.zufall() * 0.5) : 0,
    resistent: false, stossX: 0, stossY: 0, helferRest: 0, generation: 0, ...extra,
  };
  if (d.immerResistent) g.resistent = true;
  else if (d.art === 'bakterium' && extra.resistent === undefined) g.resistent = w.zufall() < w.resistenz - 0.08;
  w.gegner.push(g);
  melde(w, 'neu', { typ });
  return g;
}

function spawn(w, dt) {
  if (w.phase !== 'wellen') return;
  const phase = w.region.phasen.findLast((p) => w.zeit >= p.ab);
  w.spawnRest -= dt * STUFEN[w.stufe].menge * w.menge * (w.modus === 'endlos' ? 1 + w.zeit / 260 : 1);
  // Anführer: groß, zäh und mit Belohnung.
  const { elite } = w.region;
  const dran = w.eliten < elite.length ? elite[w.eliten] : w.modus === 'endlos' && elite.length ? elite.at(-1) + (w.eliten - elite.length + 1) * 38 : Infinity;
  if (w.zeit >= dran) {
    w.eliten += 1; const typ = phase.arten[Math.floor(w.zufall() * phase.arten.length)]; const p = randpunkt(w);
    const g = erzeugeGegner(w, typ, p.x, p.y);
    if (g) { g.elite = true; g.r *= 1.9; g.hp *= 11; g.maxHp = g.hp; g.teilung = 0; melde(w, 'elite', { typ }); }
  }
  while (w.spawnRest <= 0) {
    w.spawnRest += phase.takt;
    const typ = phase.arten[Math.floor(w.zufall() * phase.arten.length)];
    const p = randpunkt(w);
    erzeugeGegner(w, typ, p.x, p.y);
  }
}

// Knapp außerhalb des Bildes, aber immer innerhalb der Region.
function randpunkt(w) {
  for (let i = 0; i < 12; i += 1) {
    const winkel = w.zufall() * Math.PI * 2;
    const x = w.spieler.x + Math.cos(winkel) * 500;
    const y = w.spieler.y + Math.sin(winkel) * 500;
    if (x * x + y * y < (WELT_RADIUS - 20) ** 2) return { x, y };
  }
  const winkel = Math.atan2(-w.spieler.y, -w.spieler.x);
  return { x: w.spieler.x + Math.cos(winkel) * 560, y: w.spieler.y + Math.sin(winkel) * 560 };
}

function starteBoss(w) {
  w.phase = 'boss';
  const typ = w.region.boss; const d = w.erreger[typ];
  const p = randpunkt(w);
  const hp = d.boss.leben * STUFEN[w.stufe].leben * (1 + w.bosse * 0.45);
  w.boss = {
    id: w.naechsteId++, typ, boss: true, x: p.x, y: p.y, r: d.boss.radius, hp, maxHp: hp,
    dreh: 0, treffer: 0, teilung: 0, resistent: Boolean(d.immerResistent), stossX: 0, stossY: 0, helferRest: 0, schild: 0, schildPause: 8, ring: 3, fleck: 2,
    brut: 4, ansturm: 7, sturmRest: 0, gewandelt: false,
  };
  w.gegner.push(w.boss);
  w.bewusstsein = Math.max(w.bewusstsein, SICHT_AB[3]);
  melde(w, 'boss');
}

function begrenze(o, rand = 0) {
  const weite = Math.hypot(o.x, o.y);
  const max = WELT_RADIUS - rand;
  if (weite > max) { o.x *= max / weite; o.y *= max / weite; }
}

export function treffeGegner(w, g, menge, quelle) {
  let schaden = menge;
  if (w.impfung === g.typ && quelle !== 'antibiotikum') {
    // Gedächtniszellen erkennen den Erreger früher. Nach dem Wandel passt die Impfung schlechter.
    const bonus = g.boss ? (g.gewandelt ? 1.12 : 1.35) : 1.6;
    w.statistik.geholfen.impfung = (w.statistik.geholfen.impfung || 0) + schaden * (bonus - 1);
    schaden *= bonus;
  }
  if (w.erreger[g.typ].art === 'pilz') schaden *= w.pilzfaktor;
  if (g.schild > 0) schaden *= 0.08;
  g.hp -= schaden;
  g.treffer = 0.12;
  w.statistik.geholfen[quelle] = (w.statistik.geholfen[quelle] || 0) + schaden;
  if (g.boss && !g.gewandelt && g.hp < g.maxHp / 2) {
    g.gewandelt = true;
    melde(w, 'wandel');
  }
  if (g.hp <= 0 && !g.tot) {
    g.tot = true;
    w.statistik.besiegt[g.typ] = (w.statistik.besiegt[g.typ] || 0) + 1;
    melde(w, 'besiegt', { typ: g.typ, x: g.x, y: g.y, boss: Boolean(g.boss) });
    w.kette += 1; w.kettenRest = 2.4; w.kettenMax = Math.max(w.kettenMax, w.kette);
    if (w.kette % 20 === 0) { w.xp += 4; melde(w, 'kette', { anzahl: w.kette }); }
    if (g.elite || g.boss) w.energie.push({ x: g.x, y: g.y, wert: g.boss ? 14 : 8, sog: false, herz: true });
    if (g.boss) {
      w.bosse += 1; w.kugeln = [];
      if (w.modus === 'endlos') { w.phase = 'wellen'; w.boss = null; w.naechsterBoss = w.zeit + 75; melde(w, 'bossweg'); } else { w.phase = 'gewonnen'; melde(w, 'ende', { gewonnen: true }); }
    } else if (!g.elite) w.energie.push({ x: g.x, y: g.y, wert: w.erreger[g.typ].energie, sog: false });
  }
}

const imGeflecht = (w) => w.flecken.some((f) => f.warnung <= 0 && abstand2(f, w.spieler) < f.r ** 2);

function bewegeSpieler(w, dt, eingabe) {
  const s = w.spieler;
  const laenge = Math.hypot(eingabe.x, eingabe.y);
  s.bewegt = laenge > 0.08;
  if (s.bewegt) {
    const kraft = Math.min(1, laenge);
    const v = s.tempo * faktor(w, 'tempo') * kraft * (imGeflecht(w) ? 0.5 : 1);
    s.x += (eingabe.x / laenge) * v * dt;
    s.y += (eingabe.y / laenge) * v * dt;
    s.blick = Math.atan2(eingabe.y, eingabe.x);
    begrenze(s, s.r);
  }
  s.unverwundbar = Math.max(0, s.unverwundbar - dt);
  s.hp = Math.min(s.maxHp, s.hp + s.erholung * faktor(w, 'erholung') * dt);
}

function verletze(w, grund) {
  const s = w.spieler; const verlust = grund * STUFEN[w.stufe].schaden * s.schutz * (w.region.schwere || 1);
  s.hp -= verlust; s.unverwundbar = 0.55;
  w.statistik.erlitten += verlust;
  melde(w, 'getroffen');
  if (s.hp > 0) return false;
  s.hp = 0; w.phase = 'verloren'; melde(w, 'ende', { gewonnen: false });
  return true;
}

function legeFleck(w, x, y, r, warnung, rest) {
  if (w.flecken.length >= 40) w.flecken.shift();
  w.flecken.push({ x, y, r, warnung, rest });
}

function bossmuster(w, g, b, zeit) {
  const s = w.spieler;
  if (b.muster.includes('ring')) {
    g.ring -= zeit;
    if (g.ring <= 0) {
      g.ring = g.gewandelt ? 3.6 : 5; const n = g.gewandelt ? 14 : 10; const start = w.zufall() * 6.28;
      for (let i = 0; i < n; i += 1) { const a = start + (i / n) * 6.283; w.kugeln.push({ x: g.x + Math.cos(a) * g.r, y: g.y + Math.sin(a) * g.r, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, r: 10, rest: 4 }); }
      melde(w, 'ring', { x: g.x, y: g.y });
    }
  }
  if (b.muster.includes('flecken')) {
    g.fleck -= zeit;
    if (g.fleck <= 0) { g.fleck = g.gewandelt ? 1.5 : 2.4; legeFleck(w, s.x, s.y, g.gewandelt ? 95 : 80, 1.1, 8); }
  }
  if (b.muster.includes('schild')) {
    g.schild = Math.max(0, g.schild - zeit);
    if (g.schild <= 0) { g.schildPause -= zeit; if (g.schildPause <= 0) { g.schildPause = 9; g.schild = 3.2; melde(w, 'schild'); } }
  }
}

function bewegeGefahren(w, dt) {
  const s = w.spieler; const zeit = dt * (w.still.rest > 0 ? 0.28 : 1);
  for (const k of w.kugeln) {
    k.x += k.vx * zeit; k.y += k.vy * zeit; k.rest -= zeit;
    if (s.unverwundbar <= 0 && abstand2(k, s) < (k.r + s.r * 0.8) ** 2) { k.rest = 0; if (verletze(w, 10)) return; }
  }
  for (const f of w.flecken) { if (f.warnung > 0) f.warnung -= zeit; else f.rest -= zeit; }
  if (w.phase === 'boss' && s.unverwundbar <= 0 && w.flecken.some((f) => f.warnung <= 0 && f.r > 70 && abstand2(f, s) < f.r ** 2) && verletze(w, 6)) return;
  w.kugeln = w.kugeln.filter((k) => k.rest > 0); w.flecken = w.flecken.filter((f) => f.rest > 0);
  const st = w.region.stroemung;
  if (!st) return;
  const q = w.strom;
  if (q.rest > 0) {
    q.rest -= zeit; const x = Math.cos(q.winkel) * st.kraft * zeit; const y = Math.sin(q.winkel) * st.kraft * zeit;
    for (const o of [s, ...w.gegner, ...w.energie]) if (!o.boss) { o.x += x; o.y += y; begrenze(o, o.r || 6); }
  } else { q.pause -= zeit; if (q.pause <= 0) { q.pause = st.takt; q.rest = st.dauer; q.winkel += 1.2 + w.zufall() * 1.6; melde(w, 'stroemung', { winkel: q.winkel }); } }
}

function bewegeGegner(w, dt) {
  const s = w.spieler;
  const langsam = w.still.rest > 0 ? 0.28 : 1;
  const zeit = dt * langsam;
  const gesund = w.zellen.filter((z) => z.zustand === 'gesund');
  for (const g of w.gegner) {
    const d = w.erreger[g.typ];
    let ziel = s;
    if (!g.boss && !g.elite && d.art === 'virus') {
      // Viren suchen eine gesunde Zelle in ihrer Nähe, sonst treffen sie auf die Abwehr.
      let best = Math.min(abstand2(g, s) * 0.8, 170 ** 2);
      for (const z of gesund) {
        const a = abstand2(g, z);
        if (a < best) { best = a; ziel = z; }
      }
    }
    const dx = ziel.x - g.x;
    const dy = ziel.y - g.y;
    const weite = Math.hypot(dx, dy) || 1;
    let v = g.boss ? d.boss.tempo : d.tempo * (1 + w.zeit / 900);
    if (g.typ === 'influenza' && w.virenhemmer) v *= g.boss ? 0.85 : 0.72;
    if (d.art === 'pilz' && !g.boss) {
      // Pilze wachsen als Geflecht und lassen Stücke davon zurück.
      g.spur = (g.spur ?? 1.5 + w.zufall() * 2) - zeit;
      if (g.spur <= 0) { g.spur = 4.5; legeFleck(w, g.x, g.y, g.elite ? 62 : 36, 0, 6); }
    }
    if (g.boss) bossmuster(w, g, d.boss, zeit);
    if (g.boss && d.boss.muster.includes('ansturm')) {
      g.ansturm -= zeit;
      if (g.ansturm <= 0) { g.ansturm = g.gewandelt ? 5.5 : 7.5; g.sturmRest = 0.9; melde(w, 'ansturm'); }
      if (g.sturmRest > 0) { g.sturmRest -= zeit; v *= 3.6; }
    }
    if (g.boss) {
      g.brut -= zeit;
      if (g.brut <= 0) {
        g.brut = (g.gewandelt ? 3.6 : 4.6) / STUFEN[w.stufe].menge * (w.virenhemmer ? 1.35 : 1);
        const anzahl = d.boss.brut === 'pilz' ? 2 : d.boss.brut === 'mrsa' ? 3 : 4;
        for (let i = 0; i < anzahl; i += 1) {
          const a = (i / anzahl) * 6.28 + g.dreh;
          erzeugeGegner(w, d.boss.brut, g.x + Math.cos(a) * 70, g.y + Math.sin(a) * 70);
        }
      }
    }
    g.x += (dx / weite) * v * zeit + g.stossX * dt;
    g.y += (dy / weite) * v * zeit + g.stossY * dt;
    g.stossX *= 0.86; g.stossY *= 0.86;
    g.dreh += zeit * (d.art === 'virus' ? 1.1 : 0.35);
    g.treffer = Math.max(0, g.treffer - dt);
    g.helferRest = Math.max(0, g.helferRest - dt);
    begrenze(g, g.r);

    if (ziel !== s && ziel.zustand === 'gesund' && weite < ziel.r + g.r * 0.4) {
      ziel.zustand = 'befallen'; ziel.rest = 6; ziel.hp = 30 * (1 + w.zeit / 240); ziel.von = g.typ;
      g.tot = true; g.eingedrungen = true;
      melde(w, 'befallen', { x: ziel.x, y: ziel.y });
    }
    if (g.teilung > 0) {
      g.teilung -= zeit;
      if (g.teilung <= 0) {
        g.generation += 1;
        // Nach zwei Teilungen ist Schluss, sonst wächst die Menge unspielbar.
        g.teilung = g.generation < 2 ? d.teilung * (1 + w.zufall() * 0.4) : 0;
        const kind = erzeugeGegner(w, g.typ, g.x + 14, g.y + 8, { resistent: g.resistent, generation: g.generation });
        if (kind && g.generation >= 2) kind.teilung = 0;
        if (kind) { kind.hp = kind.maxHp * 0.7; w.statistik.teilungen += 1; melde(w, 'teilung', { x: g.x, y: g.y }); }
      }
    }
    if (!g.tot && s.unverwundbar <= 0 && abstand2(g, s) < (g.r * 0.85 + s.r) ** 2) {
      const grund = g.boss ? d.boss.schaden : d.schaden;
      if (verletze(w, grund)) return;
    }
  }
  // Sanftes Auseinanderschieben, damit keine Klumpen entstehen.
  const alle = w.gegner;
  for (let i = 0; i < alle.length; i += 1) {
    for (let j = i + 1; j < alle.length; j += 1) {
      const a = alle[i]; const b = alle[j];
      const dx = b.x - a.x; const dy = b.y - a.y;
      const min = (a.r + b.r) * 0.85;
      const q = dx * dx + dy * dy;
      if (q > 0.01 && q < min * min) {
        const l = Math.sqrt(q); const schub = (min - l) / l * 0.18;
        if (!a.boss) { a.x -= dx * schub; a.y -= dy * schub; }
        if (!b.boss) { b.x += dx * schub; b.y += dy * schub; }
      }
    }
  }
}

function bewegeZellen(w, dt) {
  const zeit = dt * (w.still.rest > 0 ? 0.28 : 1);
  for (const z of w.zellen) {
    if (z.zustand === 'befallen') {
      z.rest -= zeit;
      if (z.rest <= 0) {
        // Die Zelle platzt und setzt neue Viren frei.
        z.zustand = 'zerstoert'; z.rest = 16;
        w.statistik.zellenVerloren += 1;
        const anzahl = z.von === 'influenza' && w.virenhemmer ? 2 : 3;
        for (let i = 0; i < anzahl; i += 1) {
          const a = (i / anzahl) * 6.28;
          erzeugeGegner(w, z.von, z.x + Math.cos(a) * 26, z.y + Math.sin(a) * 26);
        }
        melde(w, 'geplatzt', { x: z.x, y: z.y });
      }
    } else if (z.zustand === 'zerstoert') {
      z.rest -= zeit;
      if (z.rest <= 0) { z.zustand = 'gesund'; melde(w, 'nachgewachsen', { x: z.x, y: z.y }); }
    }
  }
}

function greifeAn(w, dt) {
  const s = w.spieler;
  s.angriffRest -= dt * faktor(w, 'rate');
  const reichweite = s.reichweite;
  if (s.angriffRest <= 0) {
    const ziele = [];
    for (const g of w.gegner) {
      const a = Math.max(0, Math.sqrt(abstand2(g, s)) - g.r);
      if (a < reichweite) ziele.push({ o: g, a });
    }
    for (const z of w.zellen) {
      const a = Math.sqrt(abstand2(z, s));
      if (z.zustand === 'befallen' && a < reichweite) ziele.push({ o: z, a: a * 1.15 });
    }
    if (ziele.length) {
      ziele.sort((p, q) => p.a - q.a);
      s.angriffRest = 1 / s.rate;
      for (let i = 0; i < s.strahlen; i += 1) {
        const ziel = ziele[i % ziele.length].o;
        const versatz = i >= ziele.length ? (i % 2 ? 0.16 : -0.16) : 0;
        const winkel = Math.atan2(ziel.y - s.y, ziel.x - s.x) + versatz;
        if (!i && !s.bewegt) s.blick = winkel;
        w.geschosse.push({ x: s.x, y: s.y, vx: Math.cos(winkel) * 520, vy: Math.sin(winkel) * 520, rest: 0.75, schaden: s.schaden, quelle: 'abwehr' });
      }
      melde(w, 'schuss');
    } else s.angriffRest = 0;
  }
  if (w.phagen > 0) {
    w.phagenRest -= dt * w.phagen;
    if (w.phagenRest <= 0) {
      const ziel = w.gegner.filter((g) => g.typ === w.region.phagenZiel).sort((a, b) => abstand2(a, s) - abstand2(b, s))[0];
      if (ziel && abstand2(ziel, s) < 480 ** 2) {
        w.phagenRest = 2.4;
        w.geschosse.push({ x: s.x, y: s.y, vx: 0, vy: 0, rest: 2.5, schaden: s.schaden * 3.2, quelle: 'phagen', sucht: ziel });
      } else w.phagenRest = 0.3;
    }
  }
  for (const p of w.geschosse) {
    if (p.sucht) {
      if (p.sucht.tot) { p.rest = 0; continue; }
      const a = Math.atan2(p.sucht.y - p.y, p.sucht.x - p.x);
      p.vx = Math.cos(a) * 380; p.vy = Math.sin(a) * 380;
    }
    p.x += p.vx * dt; p.y += p.vy * dt; p.rest -= dt;
    if (p.rest <= 0) continue;
    let getroffen = false;
    for (const g of w.gegner) {
      if (g.tot || (p.sucht && g !== p.sucht)) continue;
      if (abstand2(p, g) < (g.r + 7) ** 2) {
        if (!g.boss) { g.stossX += p.vx * 0.12; g.stossY += p.vy * 0.12; }
        treffeGegner(w, g, p.schaden, p.quelle);
        getroffen = true;
        break;
      }
    }
    if (!getroffen && !p.sucht) {
      for (const z of w.zellen) {
        if (z.zustand === 'befallen' && abstand2(p, z) < z.r ** 2) {
          z.hp -= p.schaden; getroffen = true;
          if (z.hp <= 0) {
            // Befallene Zelle ausgeschaltet, bevor sie neue Viren freisetzt.
            z.zustand = 'zerstoert'; z.rest = 9;
            w.energie.push({ x: z.x, y: z.y, wert: 2, sog: false });
            melde(w, 'gestoppt', { x: z.x, y: z.y });
          }
          break;
        }
      }
    }
    if (getroffen) { p.rest = 0; melde(w, 'treffer', { x: p.x, y: p.y }); }
  }
  w.helferWinkel += dt * 2.3;
  for (const h of helferPositionen(w)) {
    for (const g of w.gegner) {
      if (!g.tot && g.helferRest <= 0 && abstand2(h, g) < (g.r + 13) ** 2) {
        g.helferRest = 0.5;
        treffeGegner(w, g, s.schaden * 0.9, 'freunde');
      }
    }
  }
}

export function helferPositionen(w) {
  return Array.from({ length: w.helfer }, (_, i) => {
    const a = w.helferWinkel + (i / w.helfer) * Math.PI * 2;
    return { x: w.spieler.x + Math.cos(a) * 78, y: w.spieler.y + Math.sin(a) * 78 };
  });
}

function sammleEnergie(w, dt) {
  const s = w.spieler;
  for (const e of w.energie) {
    const a = Math.sqrt(abstand2(e, s));
    if (a < s.magnet || w.phase !== 'wellen' && a < 260) e.sog = true;
    if (e.sog) {
      const v = 430 * dt;
      e.x += ((s.x - e.x) / (a || 1)) * v; e.y += ((s.y - e.y) / (a || 1)) * v;
      if (a < s.r + 10) { e.weg = true; w.xp += e.wert; melde(w, 'energie'); if (e.herz) { s.hp = Math.min(s.maxHp, s.hp + 30); melde(w, 'schatz'); } }
    }
  }
  if (w.xp >= w.xpZiel) {
    w.xp -= w.xpZiel;
    w.level += 1;
    w.xpZiel = Math.round(4 + w.level * 3.2);
    w.bewusstsein += 6;
    // Die Abwehr lernt mit: Mit der Erfahrung trifft sie mehrere Ziele zugleich.
    if (w.level === 4 || w.level === 8 || w.level === 13) w.spieler.strahlen += 1;
    legeSymbol(w);
    melde(w, 'aufstieg');
  }
}

// Riskant ist, was sofort hilft und später etwas kostet.
export const istRiskant = (k) => Boolean(k.kurzpreis);

// Was gerade hilft, taucht häufiger auf.
function gewicht(w, k) {
  const s = w.spieler; const voll = s.hp / s.maxHp;
  if (istRiskant(k)) return 0.8;
  switch (k.id) {
    case 'teller': return voll < 0.6 ? 5 : 1.5;
    case 'trinken': case 'eiweiss': return voll < 0.7 ? 2.5 : 1.2;
    case 'krafttraining': case 'ausdauer': case 'freunde': return 2;
    case 'antibiotikum': return w.gegner.filter((g) => w.erreger[g.typ].art === 'bakterium' && !g.resistent).length >= 5 ? 2.5 : 0.8;
    case 'virenhemmer': case 'pilzmittel': return 2.5;
    default: return 1;
  }
}

export function legeSymbol(w, karte = null) {
  if (w.symbole.length >= SYMBOL.hoechstens) return null;
  let k = karte;
  if (!k) {
    const frei = w.karten.filter((x) => (w.genommen[x.id] || 0) < x.max && !w.symbole.some((q) => q.karte === x));
    if (!frei.length) return null;
    let los = w.zufall() * frei.reduce((n, x) => n + gewicht(w, x), 0);
    k = frei.find((x) => (los -= gewicht(w, x)) <= 0) || frei.at(-1);
  }
  // Nah genug, um auch auf dem Handy im Bild zu liegen, aber nie direkt unter der Figur.
  for (let i = 0; i < 14; i += 1) {
    const a = w.zufall() * 6.283; const d = 145 + w.zufall() * 100;
    const x = w.spieler.x + Math.cos(a) * d; const y = w.spieler.y + Math.sin(a) * d;
    if (Math.hypot(x, y) > WELT_RADIUS - 45 || w.symbole.some((q) => Math.hypot(q.x - x, q.y - y) < 95)) continue;
    const q = { karte: k, x, y, r: SYMBOL.r, rest: SYMBOL.dauer, alter: 0 };
    w.symbole.push(q); return q;
  }
  return null;
}

function bewegeSymbole(w, dt) {
  w.symbolRest -= dt;
  if (w.symbolRest <= 0) { w.symbolRest = SYMBOL.takt; legeSymbol(w); }
  for (const q of w.symbole) {
    q.alter += dt; q.rest -= dt;
    if (q.rest > 0 && abstand2(q, w.spieler) < (q.r + w.spieler.r) ** 2) { q.rest = 0; wirke(w, q.karte); }
  }
  w.symbole = w.symbole.filter((q) => q.rest > 0);
}

export function wirke(w, karte) {
  const { id } = karte; const note = istRiskant(karte) ? 'riskant' : 'gut';
  w.verlauf.push({ id, note, zeit: w.zeit });
  const s = w.spieler;
  const v = karte.werte;
  w.genommen[id] = (w.genommen[id] || 0) + 1;
  w.statistik.kraftpunkte[karte.kraft] = (w.statistik.kraftpunkte[karte.kraft] || 0) + 1;
  switch (id) {
    case 'teller': s.maxHp += v.ausdauer; s.hp += v.ausdauer; break;
    case 'trinken': s.erholung += v.erholung; break;
    case 'eiweiss': s.schutz *= v.schutz; break;
    case 'fastfood': s.hp = Math.min(s.maxHp, s.hp + v.ausdauer); w.effekte.push({ art: 'fastfood', rest: v.dauer, tempo: v.tempo }); break;
    case 'spaziergang': s.tempo *= v.tempo; break;
    case 'krafttraining': case 'schnelltest': s.schaden *= v.schaden; if (id === 'schnelltest') w.getestet = true; break;
    case 'ausdauer': s.rate *= v.rate; s.reichweite += 18; break;
    case 'uebertraining': w.effekte.push({ art: 'uebertraining', rest: v.dauer, rate: v.rate, danach: { art: 'erschoepft', rest: v.dauer, rate: v.danach, erholung: 0.2 } }); break;
    case 'schlaf': s.erholung += v.erholung; w.bewusstsein += v.bewusstsein; break;
    case 'atempause': w.still.dauer += v.dauer; w.still.abklingzeit *= v.pause; w.bewusstsein += v.bewusstsein; break;
    case 'freunde': w.helfer += 1; w.bewusstsein += v.bewusstsein; break;
    case 'nacht': w.effekte.push({ art: 'wach', rest: v.dauer, tempo: v.tempo, danach: { art: 'muede', rest: v.dauer, tempo: v.danach, erholung: 0 } }); break;
    case 'antibiotikum': w.antibiotika += v.ladungen; break;
    case 'phagen': w.phagen += 1; break;
    case 'haende': w.menge *= v.menge; break;
    case 'pilzmittel': w.pilzfaktor *= v.faktor; break;
    case 'virenhemmer': w.virenhemmer = true; break;
    default: break;
  }
  melde(w, 'karte', { id, note });
}

// Wirkt auf alle Bakterien in Sichtweite. Viren bleiben unberührt. Ohne
// nennenswerte Bakterien steigt nur der Anteil widerstandsfähiger Keime.
export function nutzeAntibiotikum(w) {
  if (!laeuft(w)) return null;
  if (w.antibiotika <= 0) { melde(w, 'leer'); return null; }
  w.antibiotika -= 1;
  const nah = w.gegner.filter((g) => abstand2(g, w.spieler) < 560 ** 2);
  const bakterien = nah.filter((g) => w.erreger[g.typ].art === 'bakterium');
  const empfindlich = bakterien.filter((g) => !g.resistent);
  const unnoetig = bakterien.length < 3;
  w.resistenz = Math.min(0.75, w.resistenz + (unnoetig ? 0.25 : 0.07));
  if (unnoetig) w.statistik.unnoetig += 1;
  let ueberlebt = 0;
  for (const g of empfindlich) {
    if (w.zufall() < w.resistenz * 0.5) {
      g.resistent = true; ueberlebt += 1; w.statistik.resistentGeworden += 1;
    } else treffeGegner(w, g, g.maxHp * 2, 'antibiotikum');
  }
  const ergebnis = { unnoetig, getroffen: empfindlich.length - ueberlebt, ueberlebt, viren: nah.length - bakterien.length, resistente: bakterien.length - empfindlich.length };
  melde(w, 'antibiotikum', ergebnis);
  return ergebnis;
}

export function nutzeStille(w) {
  if (w.sicht < SICHT.KLARHEIT || w.still.pause > 0 || w.still.rest > 0 || !laeuft(w)) return false;
  w.still.rest = w.still.dauer;
  w.still.pause = w.still.abklingzeit;
  melde(w, 'stille');
  return true;
}

export const laeuft = (w) => w.phase === 'wellen' || w.phase === 'boss';

export function schritt(w, dt, eingabe) {
  if (!laeuft(w)) return;
  w.zeit += dt;
  w.kettenRest -= dt; if (w.kettenRest <= 0) w.kette = 0;
  if (w.still.rest > 0) w.still.rest = Math.max(0, w.still.rest - dt);
  else w.still.pause = Math.max(0, w.still.pause - dt);
  // Der erste Wechsel kommt früh, damit niemand nur die Pixelstufe sieht.
  w.bewusstsein += dt * (w.sicht === SICHT.REFLEX ? 0.7 : 0.32);

  for (const e of [...w.effekte]) {
    e.rest -= dt;
    if (e.rest <= 0) {
      w.effekte.splice(w.effekte.indexOf(e), 1);
      if (e.danach) { w.effekte.push({ ...e.danach }); melde(w, 'preis', { effekt: e.danach.art }); }
    }
  }
  if (w.phase === 'wellen' && w.zeit >= w.naechsterBoss) starteBoss(w);
  spawn(w, dt);
  bewegeSpieler(w, dt, eingabe);
  bewegeGegner(w, dt);
  if (!laeuft(w)) return;
  bewegeGefahren(w, dt);
  if (!laeuft(w)) return;
  bewegeZellen(w, dt);
  greifeAn(w, dt);
  sammleEnergie(w, dt);
  bewegeSymbole(w, dt);

  w.gegner = w.gegner.filter((g) => !g.tot);
  w.geschosse = w.geschosse.filter((p) => p.rest > 0);
  w.energie = w.energie.filter((e) => !e.weg);

  while (w.sicht < SICHT.KLARHEIT && w.bewusstsein >= SICHT_AB[w.sicht + 1]) {
    w.sicht += 1;
    melde(w, 'sicht', { stufe: w.sicht });
  }
}

export const sichtFortschritt = (w) => (w.sicht >= 3 ? 1
  : (w.bewusstsein - (SICHT_AB[w.sicht] || 0)) / (SICHT_AB[w.sicht + 1] - (SICHT_AB[w.sicht] || 0)));

// Arten erkennt man ab Achtsamkeit oder mit einem Schnelltest.
export const artErkennbar = (w) => w.sicht >= SICHT.ACHTSAMKEIT || w.getestet;

// Wohin Callis Nadel zeigt: Boss, dann befallene Zellen, dann der nächste Erreger.
export function naechsteGefahr(w) {
  if (w.boss && !w.boss.tot) return w.boss;
  const s = w.spieler;
  const nah = (liste) => liste.reduce((best, o) => (!best || abstand2(o, s) < abstand2(best, s) ? o : best), null);
  return nah(w.zellen.filter((z) => z.zustand === 'befallen')) || nah(w.gegner);
}

export function berechneXp(w) {
  const besiegt = Object.values(w.statistik.besiegt).reduce((a, b) => a + b, 0);
  const gesund = w.zellen.filter((z) => z.zustand === 'gesund').length;
  const dauer = Math.min(1, w.zeit / w.region.bossZeit); // Sofort zu verlieren soll sich nicht lohnen.
  const roh = besiegt * 0.5 + (w.level - 1) * 5 + gesund * 2 * dauer + (w.phase === 'gewonnen' ? 80 : 0) + (w.modus === 'endlos' ? w.bosse * 50 : 0) + Math.min(40, w.kettenMax * 0.4);
  return Math.round(roh * STUFEN[w.stufe].xp);
}

// Drei Sterne je Welt: Sieg, gut erhalten, Antibiotikum nur wenn nötig.
export const berechneSterne = (w) => (w.phase === 'gewonnen'
  ? [true, w.spieler.hp >= w.spieler.maxHp / 2, w.statistik.unnoetig === 0] : [false, false, false]);

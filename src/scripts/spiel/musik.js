// Vier komponierte Stücke, live im Browser gespielt. Keine Dateien, keine Lizenzen.
// Noten als MIDI-Zahlen. Melodie: [Sechzehntel im Takt, Ton, Länge], acht Takte.
const STUECKE = {
  // Ruhig und verträumt, d-Moll.
  atemwege: { tempo: 84, swing: 0.12, bass: [38, 34, 41, 36], akkorde: [[53, 57, 60, 64], [53, 57, 58, 62], [52, 57, 60, 65], [52, 55, 60, 62]], schlag: 'ruhig', melodie: [
    [[0, 69, 6], [6, 72, 2], [8, 74, 8]], [[0, 74, 4], [4, 72, 4], [8, 69, 8]], [[0, 69, 6], [6, 67, 2], [8, 65, 8]], [[0, 64, 4], [4, 67, 10]],
    [[0, 77, 6], [6, 76, 2], [8, 74, 8]], [[0, 74, 4], [4, 72, 4], [8, 70, 8]], [[0, 72, 6], [6, 74, 2], [8, 69, 8]], [[0, 67, 4], [4, 64, 12]]] },
  // Verspielt und groovig, F-Dur.
  darm: { tempo: 100, swing: 0.2, bass: [41, 38, 43, 36], akkorde: [[57, 60, 64, 67], [57, 60, 62, 65], [58, 62, 65, 69], [58, 62, 64, 67]], schlag: 'groove', melodie: [
    [[0, 72, 3], [3, 74, 1], [4, 72, 2], [6, 69, 4], [12, 67, 2], [14, 69, 2]], [[0, 65, 4], [6, 69, 2], [8, 72, 6]], [[0, 74, 3], [3, 72, 1], [4, 70, 2], [6, 69, 4], [12, 67, 2], [14, 65, 2]], [[0, 67, 6], [8, 64, 2], [10, 67, 2], [12, 70, 4]],
    [[0, 77, 4], [4, 76, 2], [6, 72, 6], [14, 72, 2]], [[0, 74, 4], [4, 72, 2], [6, 69, 8]], [[0, 70, 2], [2, 72, 2], [4, 74, 6], [12, 77, 4]], [[0, 76, 6], [6, 74, 2], [8, 72, 8]]] },
  // Kühl und weit, e-Moll.
  haut: { tempo: 92, swing: 0.06, bass: [40, 36, 43, 38], akkorde: [[55, 59, 62, 66], [55, 59, 62, 64], [54, 59, 62, 67], [54, 57, 62, 64]], schlag: 'ruhig', melodie: [
    [[0, 71, 4], [4, 74, 4], [8, 78, 8]], [[0, 76, 6], [6, 74, 2], [8, 71, 8]], [[0, 74, 4], [4, 71, 4], [8, 69, 4], [12, 67, 4]], [[0, 69, 14]],
    [[0, 79, 6], [6, 78, 2], [8, 76, 8]], [[0, 74, 4], [4, 76, 4], [8, 79, 8]], [[0, 78, 6], [6, 74, 2], [8, 71, 8]], [[0, 69, 4], [4, 66, 4], [8, 69, 8]]] },
  // Treibend, c-Moll.
  blut: { tempo: 108, swing: 0, bass: [36, 44, 41, 46], akkorde: [[55, 58, 60, 63], [56, 60, 63, 67], [56, 60, 63, 65], [53, 58, 62, 65]], schlag: 'treibend', melodie: [
    [[0, 75, 3], [3, 74, 3], [6, 72, 2], [8, 67, 8]], [[0, 72, 3], [3, 70, 3], [6, 68, 2], [8, 67, 8]], [[0, 68, 3], [3, 72, 3], [6, 75, 4], [12, 77, 4]], [[0, 74, 6], [8, 70, 4], [12, 74, 4]],
    [[0, 79, 6], [6, 77, 2], [8, 75, 8]], [[0, 75, 3], [3, 77, 3], [6, 75, 2], [8, 72, 8]], [[0, 72, 3], [3, 75, 3], [6, 77, 2], [8, 80, 6]], [[0, 77, 4], [4, 74, 4], [8, 70, 8]]] },
};
const SCHLAG = { // Bassdrum, Snare, Hi-Hat, Bass: Sechzehntel im Takt
  ruhig: { k: [0, 10], s: [4, 12], h: [2, 6, 10, 14], b: [[0, 7], [10, 4]] },
  groove: { k: [0, 6, 10], s: [4, 12], h: [0, 2, 4, 6, 8, 10, 12, 14], b: [[0, 3], [6, 2], [10, 2], [14, 2]] },
  treibend: { k: [0, 4, 8, 12], s: [4, 12], h: [2, 6, 10, 14], b: [[0, 2], [2, 2], [6, 2], [8, 2], [10, 2], [14, 2]] },
};
const BOSS = { k: [0, 4, 8, 12], s: [4, 12], h: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14], b: [[0, 2], [2, 2], [4, 2], [6, 2], [8, 2], [10, 2], [12, 2], [14, 2]] };
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
export const STUECKNAMEN = Object.keys(STUECKE);

// Ein Spielwerk hängt an einem AudioContext (oder zum Prüfen an einem OfflineAudioContext).
export function erstelleSpielwerk(ac, ausgang) {
  const mische = ac.createDynamicsCompressor(); mische.threshold.value = -20; mische.ratio.value = 3; mische.connect(ausgang);
  const dach = ac.createBiquadFilter(); dach.type = 'lowpass'; dach.frequency.value = 6500; dach.connect(mische);
  const regler = (wert, ziel) => { const g = ac.createGain(); g.gain.value = wert; g.connect(ziel); return g; };
  // Raumklang aus abklingendem Rauschen, dazu ein leises Echo.
  const n = Math.floor(ac.sampleRate * 1.1); const raum = ac.createBuffer(2, n, ac.sampleRate);
  for (let k = 0; k < 2; k += 1) { const d = raum.getChannelData(k); let tief = 0; for (let i = 0; i < n; i += 1) { tief += ((Math.random() * 2 - 1) - tief) * 0.35; d[i] = tief * (1 - i / n) ** 3; } }
  const hall = ac.createConvolver(); hall.buffer = raum; hall.connect(regler(0.55, dach));
  const echo = ac.createDelay(1); const zurueck = regler(0.32, echo); echo.connect(zurueck); echo.connect(regler(0.5, dach)); echo.connect(regler(0.4, hall));
  const trocken = regler(1, dach); const flaeche = regler(1, dach); flaeche.connect(regler(0.5, hall));
  const solo = regler(1, dach); solo.connect(regler(0.35, hall)); solo.connect(regler(0.3, echo));

  const huelle = (ziel, t, an, laut, dauer, aus) => { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + an); g.gain.setTargetAtTime(laut * 0.6, t + an, dauer * 0.5 + 0.02); g.gain.setTargetAtTime(0, t + dauer, aus); g.connect(ziel); return g; };
  const quelle = (art, f, ziel, t, ende, schief = 0) => { const o = ac.createOscillator(); o.type = art; o.frequency.value = f; o.detune.value = schief; o.connect(ziel); o.start(t); o.stop(ende); return o; };
  // Warmer Klangteppich: je Ton zwei leicht verstimmte Stimmen hinter einem Filter.
  const teppich = (toene, t, dauer, hell) => {
    const fi = ac.createBiquadFilter(); fi.type = 'lowpass'; fi.Q.value = 0.4; fi.frequency.setValueAtTime(500, t); fi.frequency.linearRampToValueAtTime(hell, t + dauer * 0.5); fi.frequency.linearRampToValueAtTime(550, t + dauer);
    fi.connect(huelle(flaeche, t, dauer * 0.18, 0.05, dauer * 0.9, 0.25));
    for (const x of toene) for (const schief of [-7, 7]) quelle('sawtooth', hz(x), fi, t, t + dauer + 0.8, schief);
  };
  // Jeder Klang wird einmal berechnet und danach nur noch abgespielt. Das schont das Handy.
  const lager = new Map(); const rate = 22050; const kreis = 2 * Math.PI;
  const klang = (name, sek, welle, takt = rate) => {
    if (!lager.has(name)) { const b = ac.createBuffer(1, Math.ceil(sek * takt), takt); const d = b.getChannelData(0); const f = welle(); for (let i = 0; i < d.length; i += 1) d[i] = f(i / takt); lager.set(name, b); }
    return lager.get(name);
  };
  const spiele = (puffer, ziel, t, laut, dauer = 0, aus = 0.1) => {
    const q = ac.createBufferSource(); q.buffer = puffer; const g = ac.createGain(); g.gain.setValueAtTime(laut, t); q.connect(g).connect(ziel); q.start(t);
    if (dauer) { g.gain.setTargetAtTime(0, t + dauer, aus); q.stop(t + dauer + aus * 5); }
  };
  const dreieck = (x) => { const y = x % 1; return y < 0.5 ? 4 * y - 1 : 3 - 4 * y; };
  // E-Piano: ein Sinus, dessen Klangfarbe beim Anschlag kurz aufblitzt.
  const pianoklang = (x) => klang(`p${x}`, 2.1, () => { const f = hz(x); return (z) => Math.min(1, z / 0.006) * (0.45 + 0.55 * Math.exp(-z * 1.6)) * (Math.sin(kreis * f * z + (0.18 + 1.1 * Math.exp(-z * 6)) * Math.sin(kreis * f * z)) + 0.12 * Math.sin(kreis * f * 2.004 * z)); });
  const piano = (x, t, dauer, laut) => spiele(pianoklang(x), solo, t, laut, dauer, 0.16);
  const zupfe = (x, t, laut) => spiele(klang(`z${x}`, 0.6, () => { const f = hz(x); let y = 0; return (z) => { y += (dreieck(f * z) - y) * (1 - Math.exp(-kreis * (500 + 2100 * Math.exp(-z * 14)) / rate)); return y * Math.min(1, z / 0.004) * Math.exp(-z * 9) * (1 - z / 0.6); }; }), solo, t, laut);
  const bass = (x, t, dauer, laut) => spiele(klang(`b${x}`, 1.6, () => { const f = hz(x); return (z) => Math.min(1, z / 0.012) * (0.6 + 0.4 * Math.exp(-z * 3)) * (Math.sin(kreis * f * z) + 0.35 * dreieck(f * z + 0.25)); }), trocken, t, laut, dauer, 0.05);
  const trommel = (t, laut) => spiele(klang('k', 0.26, () => { let w = 0; return (z) => { w += kreis * (44 + 81 * Math.exp(-z * 28)) / rate; return Math.sin(w) * Math.exp(-z * 17) * Math.min(1, (0.26 - z) * 50); }; }), trocken, t, laut);
  const rauschklang = (name, sek, ab, bis) => klang(name, sek, () => { let a = 0; let b = 0; const ka = 1 - Math.exp(-kreis * bis / 44100); const kb = 1 - Math.exp(-kreis * ab / 44100); return (z) => { a += ((Math.random() * 2 - 1) - a) * ka; b += (a - b) * kb; return (a - b) * Math.exp(-z / sek * 6) * (1 - z / sek); }; }, 44100);
  const snare = (t, laut) => { const k = rauschklang('s', 0.16, 900, 3800); spiele(k, trocken, t, laut); spiele(k, hall, t, laut * 0.35); };
  const becken = (t, laut, lang) => spiele(rauschklang(lang ? 'hl' : 'h', lang ? 0.12 : 0.05, 7000, 14000), trocken, t, laut);

  return {
    dauer: (name, boss) => 15 / (STUECKE[name].tempo * (boss ? 1.06 : 1)),
    // Bereitet die Klavierklänge nacheinander vor, damit das Spiel dabei flüssig bleibt.
    stelleEin(name) {
      echo.delayTime.value = 45 / STUECKE[name].tempo;
      const toene = [...new Set(STUECKE[name].melodie.flat().map((n) => n[1]))];
      const naechster = () => { const x = toene.shift(); if (x === undefined || ac.state === 'closed') return; pianoklang(x); setTimeout(naechster, 60); };
      naechster();
    },
    // Spielt ein Sechzehntel. 32 Takte: Aufbau, Thema, Zwischenteil, volles Thema.
    schritt(name, nummer, zeit, boss) {
      const st = STUECKE[name]; const s16 = this.dauer(name, boss); const im = nummer % 16; const takt = Math.floor(nummer / 16); const teil = Math.floor(takt / 8) % 4; const ak = takt % 4;
      const muster = boss ? BOSS : SCHLAG[st.schlag]; const t = zeit + (im % 2 ? s16 * st.swing : 0); const toene = st.akkorde[ak];
      if (im === 0) teppich(toene, t, s16 * 16, boss ? 2100 : teil === 2 ? 1500 : 1150);
      const rhythmus = boss || takt >= 2 && !(teil === 2 && takt % 8 < 4);
      if (rhythmus) {
        if (muster.k.includes(im)) trommel(t, boss ? 0.36 : 0.26);
        if (muster.s.includes(im) && (boss || takt >= 4)) snare(t, boss ? 0.16 : 0.095)
        if (muster.h.includes(im)) becken(t, im % 4 === 2 ? 0.05 : 0.028, im === 14);
      }
      for (const [wo, lang] of muster.b) if (wo === im) bass(st.bass[ak] + (wo === 14 && st.schlag !== 'ruhig' ? 12 : 0), t, s16 * lang * 0.9, 0.17);
      // Gezupfte Akkordtöne laufen unter dem Thema, beim Endgegner schneller.
      if (boss || (teil !== 0 || takt % 8 >= 4) && im % 2 === 0) { const lauf = [0, 2, 1, 3, 2, 1, 3, 2]; zupfe(toene[lauf[(boss ? im : im / 2) % 8]] + 12, t, boss ? 0.045 : im % 8 ? 0.04 : 0.055); }
      const thema = boss || teil === 1 || teil === 3 || teil === 0 && takt >= 4 && takt < 8 || teil === 2 && takt % 8 >= 4;
      if (thema) for (const [wo, ton, lang] of st.melodie[takt % 8]) if (wo === im) piano(ton, t, s16 * lang * 0.92, 0.13);
      if (teil === 3 && !boss) for (const [wo, ton, lang] of st.melodie[takt % 8]) if (wo === im && lang >= 6) piano(ton - 12, t, s16 * lang * 0.9, 0.05);
    },
    dach: (f, t) => dach.frequency.setTargetAtTime(f, t, 0.35),
  };
}

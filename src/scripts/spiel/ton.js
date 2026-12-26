import { erstelleSpielwerk } from './musik.js';

// Alle Töne entstehen im Browser, keine Dateien, keine Lizenzen.
export function erstelleTon() {
  let ac; let laut; let an = true; const zuletzt = {};
  const ton = (f, dauer, { art = 'sine', ziel = f, l = 0.12, warte = 0 } = {}) => {
    const t = ac.currentTime + warte; const o = ac.createOscillator(); const g = ac.createGain();
    o.type = art; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(ziel, t + dauer);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(l, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g).connect(laut); o.start(t); o.stop(t + dauer + 0.02);
  };
  const folge = (noten, abstand, opt) => noten.forEach((f, i) => ton(f, 0.28, { ...opt, warte: i * abstand }));
  // Pixelstufe klingt nach alter Konsole, danach werden die Töne weich.
  const klaenge = {
    schuss: (w) => ton(520, 0.06, { art: w, ziel: 330, l: 0.025 }), besiegt: (w) => ton(210, 0.1, { art: w, ziel: 90, l: 0.05 }),
    energie: (w) => ton(880, 0.07, { art: w, ziel: 1180, l: 0.03 }), getroffen: () => ton(150, 0.22, { art: 'sawtooth', ziel: 60, l: 0.11 }),
    geplatzt: () => ton(300, 0.4, { art: 'sawtooth', ziel: 50, l: 0.09 }), gestoppt: (w) => folge([440, 660], 0.07, { art: w, l: 0.06 }),
    aufstieg: (w) => folge([523, 659, 784], 0.08, { art: w, l: 0.08 }), sicht: () => folge([392, 523, 659, 784, 1046], 0.12, { l: 0.12 }),
    antibiotikum: () => ton(240, 0.7, { ziel: 960, l: 0.1 }), stille: () => ton(660, 1.6, { ziel: 220, l: 0.12 }),
    boss: () => folge([110, 104, 98], 0.3, { art: 'sawtooth', l: 0.1 }), wandel: () => ton(90, 1, { art: 'sawtooth', ziel: 260, l: 0.08 }),
    sieg: () => folge([523, 659, 784, 1046, 1318], 0.14, { l: 0.13 }), aus: () => folge([392, 330, 262], 0.22, { l: 0.1 }),
  };
  Object.assign(klaenge, {
    karte: () => folge([659, 880], 0.07, { l: 0.09 }), riskant: () => folge([440, 392], 0.1, { l: 0.08 }), leer: () => ton(150, 0.14, { art: 'square', ziel: 120, l: 0.06 }),
    schatz: () => folge([784, 988, 1175, 1568], 0.06, { l: 0.09 }), elite: () => folge([147, 139], 0.2, { art: 'sawtooth', l: 0.07 }), kette: () => folge([880, 1109, 1319], 0.05, { l: 0.07 }),
    waffe: () => folge([392, 523, 659, 880], 0.055, { l: 0.09 }), entkommen: () => ton(180, 0.18, { ziel: 90, l: 0.06 }), prallt: () => ton(1200, 0.04, { ziel: 900, l: 0.02 }), schildweg: () => folge([880, 440], 0.07, { l: 0.08 }), gift: () => ton(420, 0.12, { ziel: 210, l: 0.03 }),
    gefangen: () => ton(260, 0.07, { art: 'triangle', ziel: 180, l: 0.03 }), volltreffer: () => folge([659, 880, 1175], 0.06, { l: 0.09 }), abgefangen: () => folge([196, 392, 587], 0.07, { l: 0.12 }), wallleer: () => ton(150, 0.16, { ziel: 95, l: 0.05 }), warnung: () => folge([233, 233], 0.14, { l: 0.08 }),
    schutz: () => folge([523, 784, 1046, 1568], 0.06, { l: 0.1 }), sprung: () => ton(330, 0.2, { ziel: 720, l: 0.05 }), lenken: () => ton(300, 0.06, { ziel: 380, l: 0.025 }), bosstreffer: () => ton(200, 0.1, { art: 'triangle', ziel: 120, l: 0.06 }),
    schild: () => ton(520, 0.5, { ziel: 780, l: 0.07 }), ring: () => ton(260, 0.25, { ziel: 140, l: 0.06 }), stroemung: () => ton(120, 1.2, { ziel: 210, l: 0.05 }), bossweg: () => folge([523, 659, 784, 1046], 0.1, { l: 0.12 }),
  });

  // Musik: wird im Takt ein Stück vorausgeplant (Noten in musik.js).
  let bus = null; let werk = null; let stueck = null; let uhrwerk = 0; let naechster = 0; let schritt = 0; let wild = false; let musikAn = true; let gedaempft = false;
  const pegel = () => { if (bus) { bus.gain.setTargetAtTime(musikAn && stueck ? (gedaempft ? 0.14 : 0.3) : 0, ac.currentTime, 0.3); werk.dach(gedaempft ? 700 : 6500, ac.currentTime); } };
  const plane = () => {
    if (!ac || !stueck || !musikAn || ac.state !== 'running') return;
    if (naechster < ac.currentTime) naechster = ac.currentTime + 0.06;
    while (naechster < ac.currentTime + 0.35) { werk.schritt(stueck, schritt, naechster, wild); naechster += werk.dauer(stueck, wild); schritt += 1; }
  };

  // Atem-Ballon: Ein Klangteppich schwillt mit jedem Atemzug an und ab, die Lichter klingen als Glocken.
  const AKKORDE = [[50, 57, 62, 66, 69], [47, 54, 62, 66, 69], [43, 50, 59, 66, 69], [45, 52, 59, 64, 69]]; const LEITER = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86]; const hz = (n) => 440 * 2 ** ((n - 69) / 12); let luft = null;
  const atem = {
    start() {
      if (!ac || luft) return; const aus = ac.createGain(); aus.gain.value = 0; aus.connect(ac.destination); const klangraum = ac.createDelay(1); klangraum.delayTime.value = 0.42; const nach = ac.createGain(); nach.gain.value = 0.38; klangraum.connect(nach).connect(klangraum); klangraum.connect(aus);
      const n = ac.sampleRate * 2; const p = ac.createBuffer(1, n, ac.sampleRate); const d = p.getChannelData(0); for (let i = 0; i < n; i += 1) d[i] = Math.random() * 2 - 1; const q = ac.createBufferSource(); q.buffer = p; q.loop = true; const fi = ac.createBiquadFilter(); fi.type = 'bandpass'; fi.Q.value = 0.7; fi.frequency.value = 400; const g = ac.createGain(); g.gain.value = 0; q.connect(fi).connect(g).connect(aus); q.start(); luft = { aus, klangraum, q, fi, g }; this.leise(false);
    },
    stopp() { if (!luft) return; const l = luft; luft = null; l.aus.gain.setTargetAtTime(0, ac.currentTime, 0.25); setTimeout(() => { try { l.q.stop(); l.aus.disconnect(); } catch (_) { /* schon zu */ } }, 1500); },
    leise(ja) { if (luft) luft.aus.gain.setTargetAtTime(ja ? 0 : 0.8, ac.currentTime, 0.25); },
    wind(staerke, hoehe) { if (!luft) return; luft.g.gain.setTargetAtTime(an ? Math.min(1, staerke) * 0.035 : 0, ac.currentTime, 0.12); luft.fi.frequency.setTargetAtTime(320 + hoehe * 620, ac.currentTime, 0.12); },
    zug(nr, ein, aus) {
      if (!luft || !musikAn) return; const t = ac.currentTime; const fi = ac.createBiquadFilter(); fi.type = 'lowpass'; fi.frequency.setValueAtTime(260, t); fi.frequency.linearRampToValueAtTime(1500, t + ein); fi.frequency.linearRampToValueAtTime(260, t + ein + aus); const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + ein); g.gain.linearRampToValueAtTime(0.012, t + ein + aus); g.gain.linearRampToValueAtTime(0, t + ein + aus + 1.4); fi.connect(g).connect(luft.aus);
      for (const x of AKKORDE[nr % 4]) for (const v of [-5, 5]) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(x); o.detune.value = v; o.connect(fi); o.start(t); o.stop(t + ein + aus + 1.5); }
    },
    glocke(hoehe, gross) { if (!luft || !an) return; const t = ac.currentTime; const x = LEITER[Math.round(hoehe * (LEITER.length - 1))]; for (const [m, l, lang] of gross ? [[1, 0.07, 2.6], [1.5, 0.04, 2.2], [2, 0.035, 1.8]] : [[1, 0.038, 1.3], [2, 0.01, 0.7]]) { const o = ac.createOscillator(); const g = ac.createGain(); o.frequency.value = hz(x) * m; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(l, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + lang); o.connect(g); g.connect(luft.aus); g.connect(luft.klangraum); o.start(t); o.stop(t + lang + 0.05); } },
  };

  const mindest = { prallt: 0.12, bosstreffer: 0.14, schuss: 0.09, besiegt: 0.06, energie: 0.05, stroemung: 1 };
  return {
    // Browser erlauben Ton erst nach einer Berührung.
    wecke() {
      try { if (!ac) { ac = new AudioContext(); laut = ac.createGain(); laut.gain.value = 0.8; laut.connect(ac.destination); bus = ac.createGain(); bus.gain.value = 0; bus.connect(ac.destination); werk = erstelleSpielwerk(ac, bus); } ac.resume(); } catch (_) { ac = null; }
    },
    setze(wert) { an = wert; },
    setzeMusik(wert) { musikAn = wert; if (ac) pegel(); },
    musik(neu) { stueck = neu; schritt = 0; wild = false; gedaempft = false; clearInterval(uhrwerk); if (!ac) return; naechster = 0; if (neu) { werk.stelleEin(neu); uhrwerk = setInterval(plane, 90); } pegel(); },
    stimmung({ boss = wild, leise = gedaempft }) {
      if (boss === wild && leise === gedaempft) return;
      // Der Wechsel zum Endgegner beginnt sauber auf einem Taktanfang.
      if (boss !== wild) schritt = Math.ceil(schritt / 16) * 16;
      wild = boss; gedaempft = leise; if (ac) pegel();
    },
    spiele(name, pixel = false) {
      if (!an || !ac || !klaenge[name]) return;
      if (ac.currentTime - (zuletzt[name] ?? -1) < (mindest[name] || 0)) return;
      zuletzt[name] = ac.currentTime;
      klaenge[name](pixel ? 'square' : 'triangle');
    },
    atem,
    // Herzschlag-Lauf: Das Spiel gibt den Takt vor, die Musik folgt ihm Achtel für Achtel. Herztöne statt Schlagzeug.
    takt(nr, warte, abschnitt) {
      if (!ac || !musikAn) return; const a = nr % 8; const takt = Math.floor(nr / 8); const akk = [[50, 62, 66, 69], [47, 62, 66, 71], [43, 59, 62, 67], [45, 61, 64, 69]][takt % 4]; const schnell = abschnitt === 1 || abschnitt === 2;
      if (a % 4 === 0) { ton(92, 0.17, { ziel: 44, l: 0.17, warte }); ton(74, 0.15, { ziel: 38, l: 0.1, warte: warte + 0.13 }); } else if (a % 2 === 0) ton(88, 0.12, { ziel: 46, l: 0.09, warte });
      if (schnell && a % 2) ton(5200, 0.03, { art: 'triangle', ziel: 3800, l: 0.006, warte }); if (abschnitt === 2 && a % 4 === 2) ton(1500, 0.06, { art: 'triangle', ziel: 420, l: 0.018, warte });
      if (a === 0 || a === 3 || (schnell && a === 6)) ton(hz(akk[0]), 0.26, { art: 'triangle', l: 0.075, warte }); const m = [1, 2, 3, 2, 1, 3, 2, 3][(a + takt) % 8]; if (a % 2 === 0 || schnell) ton(hz(akk[m] + 12), 0.24, { l: a % 2 ? 0.018 : 0.034, warte }); if (a === 0) for (const x of akk.slice(1)) ton(hz(x), 0.9, { art: 'triangle', l: 0.014, warte });
    },
    // Teller-Turm: Jeder genaue Treffer in Folge klingt einen Ton höher.
    stapel(kette) { if (!an || !ac) return; if (!kette) { ton(196, 0.16, { art: 'triangle', ziel: 130, l: 0.08 }); return; } const f = hz(LEITER[Math.min(LEITER.length - 1, kette - 1)]); ton(150, 0.1, { art: 'triangle', ziel: 95, l: 0.07 }); ton(f, 0.42, { l: 0.09 }); ton(f * 2, 0.3, { l: 0.03, warte: 0.05 }); },
    ende() { clearInterval(uhrwerk); luft = null; stueck = null; ac?.close().catch(() => {}); ac = null; },
  };
}

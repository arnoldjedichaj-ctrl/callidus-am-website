// Gruppen im Internet über die vorhandene Firebase Realtime Database der Spiele (Projekt wattrennen-online, Bereich g/).
// Passt in die Datenbankregeln der LUCIDUS-Spielwelt, deshalb das knappe Format. Wird erst geladen, wenn jemand eine Gruppe öffnet oder beitritt.
// g/CODE/p Teilnehmer, s letzte Lage und eigene Sterne, e letzter Zuruf. Endet eine Verbindung, löscht der Server alles davon.
import { deleteApp, initializeApp } from 'firebase/app';
import { forceWebSockets, get, getDatabase, onChildAdded, onChildChanged, onDisconnect, onValue, ref, remove, serverTimestamp, set } from 'firebase/database';
import { ADRESSE, codeOk, neueKennung, neuerCode, saeubereCode } from '../../src/scripts/spiel/gruppe.js';
import { EMOJIS, PLAETZE, SAETZE, STERNE, lesFigur, lesLage, nameRein, packeFigur, packeLage } from './gruppen-daten.js';

forceWebSockets();
const TAKT = 200, PULS = 4000, STUMM = 14000, WEG = 90000, jetzt = () => Date.now(), still = (p) => p.catch(() => {});
const mitFrist = (p, ms) => Promise.race([p, new Promise((_, nein) => { setTimeout(() => nein(new Error('Zeit')), ms); })]);
const KAPUTT = 'Das hat nicht geklappt. Prüfe bitte die Internetverbindung.';

export async function verbinde({ code = '', name, figur, lage, beiLeute, beiOrt, beiRuf, beiSchatz, beiEnde, adresse = ADRESSE }) {
  const neu = !code; name = nameRein(name) || 'Gast'; code = saeubereCode(code); if (!neu && !codeOk(code)) throw new Error('Diesen Code gibt es nicht. Bitte prüfe die Schreibweise.');
  const app = initializeApp({ databaseURL: adresse }, `welt-${neueKennung()}`), db = getDatabase(app, adresse), me = neueKennung(), leute = new Map(), hoerer = [], R = (p) => ref(db, `g/${code}/${p}`);
  let da = 0, ende = false, versatz = 0, letzte = lage, gesendet = '', zuletzt = 0, rufZeit = 0, wartet = 0, uhr = 0, suche = { t: 0, da: {} }, meine = 0;
  const schliesse = () => { ende = true; for (const f of hoerer) f(); clearInterval(uhr); clearTimeout(wartet); setTimeout(() => still(deleteApp(app)), 500); };
  const abbruch = (text) => { schliesse(); return Object.assign(new Error(text), { klar: true }); };
  try {
    for (let i = 0; i < 4; i++) {
      if (neu) code = neuerCode(); const l = Object.values((await mitFrist(get(R('p')), 10000)).val() || {});
      if (neu) { if (!l.length) break; if (i === 3) throw abbruch('Bitte versuch es noch einmal.'); continue; }
      if (!l.length || !l.some((p) => lesFigur(p.a))) throw abbruch('Zu diesem Code gibt es hier gerade keine Gruppe. Bitte prüfe die Schreibweise.'); // auch Codes der Spielwelt landen hier
      if (l.length >= PLAETZE) throw abbruch(`Die Gruppe ist voll (${PLAETZE} Personen).`); break;
    }
  } catch (f) { throw f.klar ? f : abbruch(KAPUTT); }

  const sende = () => { gesendet = packeLage(letzte, suche.t, meine); zuletzt = jetzt(); still(set(R(`s/${me}`), gesendet)); };
  const eintragen = async () => { for (const p of ['p', 's', 'e']) still(onDisconnect(R(`${p}/${me}`)).remove()); await set(R(`p/${me}`), { n: name, a: packeFigur(figur), da: da || serverTimestamp() }); if (!ende) sende(); };
  const raeume = (id) => ['s', 'e', 'p'].map((p) => still(remove(R(`${p}/${id}`))));
  const melde = () => { if (!ende) beiLeute([...leute].filter(([id, p]) => id !== me && !p.fort).map(([id, p]) => ({ id, name: p.name, figur: p.figur }))); };
  const meldeSchatz = () => { if (!ende && suche.t) beiSchatz({ wurf: suche.t % 1000, da: { ...suche.da } }); };
  // Sterne: t = Runde * 1000 + Versteck, die höchste Zahl gilt für alle. Jeder schickt nur die eigenen Funde.
  const nimmSchatz = (p, t, maske) => { if (!t || t < suche.t) return; let anders = false; if (t > suche.t) { suche = { t, da: {} }; meine = 0; anders = true; } p.maske = maske; for (let i = 0; i < STERNE; i++) if (maske >> i & 1 && !suche.da[i]) { suche.da[i] = p.name; anders = true; } if (anders) meldeSchatz(); };
  try { await mitFrist(eintragen(), 10000); } catch { throw abbruch(KAPUTT); }

  const w = {
    code, id: me,
    lage(l) { if (ende) return; letzte = l; if (packeLage(l, suche.t, meine) === gesendet) return; const rest = TAKT - (jetzt() - zuletzt); if (rest <= 0) sende(); else if (!wartet) wartet = setTimeout(() => { wartet = 0; if (!ende) sende(); }, rest); },
    ruf(art, nr) { if (ende || jetzt() - rufZeit < 600) return; rufZeit = jetzt(); still(set(R(`e/${me}`), { i: art === 'e' ? nr : nr + .5, t: serverTimestamp() })); }, // ganze Zahl = Emoji, halbe = fertiger Satz
    ich(n, f) { name = nameRein(n) || name; figur = f; if (!ende) still(set(R(`p/${me}`), { n: name, a: packeFigur(figur), da: da || serverTimestamp() })); },
    schatz(tu, nr) { if (ende) return false; if (tu === 'start') { suche = { t: (Math.floor(suche.t / 1000) % 998 + 1) * 1000 + Math.floor(Math.random() * 999), da: {} }; meine = 0; } else { if (!suche.t) return false; meine |= 1 << nr; suche.da[nr] ??= name; } sende(); meldeSchatz(); return true; },
    async weg() { if (ende) return; ende = true; await Promise.race([Promise.all(raeume(me)), new Promise((r) => { setTimeout(r, 1500); })]); schliesse(); },
  };
  hoerer.push(onValue(ref(db, '.info/serverTimeOffset'), (s) => { versatz = s.val() || 0; }));
  hoerer.push(onValue(R('p'), (s) => {
    if (ende) return; const v = s.val() || {};
    for (const [id, p] of Object.entries(v)) { const alt = leute.get(id), f = lesFigur(p.a); if (f) leute.set(id, { maske: 0, z: jetzt(), fort: false, ...alt, name: nameRein(p.n) || 'Gast', figur: f }); }
    for (const [id, p] of leute) if (!v[id]) { leute.delete(id); if (p.maske && [me, ...leute.keys()].sort()[0] === me) { meine |= p.maske; sende(); } } // Funde von Gegangenen bleiben der Gruppe erhalten
    if (!v[me]) { still(eintragen()); return; } da = Number(v[me].da) || da; // nach einem Abriss wieder eintragen
    const platz = Object.entries(v).sort((a, b) => a[1].da - b[1].da || (a[0] < b[0] ? -1 : 1)).findIndex(([id]) => id === me); if (platz >= PLAETZE) { w.weg(); beiEnde(`Die Gruppe ist voll (${PLAETZE} Personen).`); return; } melde();
  }, () => { if (!ende) { w.weg(); beiEnde('Die Verbindung zur Gruppe ist weg.'); } }));
  const neueLage = (s) => { const q = lesLage(s.val()), p = leute.get(s.key); if (ende || s.key === me || !q || !p) return; const war = p.fort; p.fort = false; p.z = jetzt(); if (war) melde(); beiOrt(s.key, q.o); nimmSchatz(p, q.t, q.maske); };
  hoerer.push(onChildAdded(R('s'), neueLage), onChildChanged(R('s'), neueLage));
  const neuerRuf = (s) => { const v = s.val(); if (ende || s.key === me || !leute.has(s.key) || !v || jetzt() + versatz - v.t > 6000) return; const satz = v.i % 1 !== 0, nr = Math.floor(v.i); if ((satz ? SAETZE : EMOJIS)[nr]) beiRuf(s.key, satz ? 's' : 'e', nr); };
  hoerer.push(onChildAdded(R('e'), neuerRuf), onChildChanged(R('e'), neuerRuf));
  let verb = true; hoerer.push(onValue(ref(db, '.info/connected'), (s) => { const v = !!s.val(); if (v && !verb && !ende) still(eintragen()); verb = v; }));
  // Lag das Gerät still (anderer Tab, gesperrtes Handy), meldet es sich beim Aufwachen sofort und wartet neu auf die anderen.
  let takt = jetzt(); const wach = () => { if (ende || globalThis.document?.hidden) return; takt = jetzt(); for (const p of leute.values()) p.z = jetzt(); sende(); }; globalThis.document?.addEventListener('visibilitychange', wach); hoerer.push(() => globalThis.document?.removeEventListener('visibilitychange', wach));
  uhr = setInterval(() => {
    if (jetzt() - takt > 6000) wach(); takt = jetzt(); if (jetzt() - zuletzt > PULS) sende(); let anders = false;
    for (const [id, p] of leute) if (id !== me) { const t = jetzt() - p.z; if (t > STUMM && !p.fort) { p.fort = true; anders = true; } if (t > WEG) { p.z = jetzt(); raeume(id); } } if (anders) melde();
  }, 1000);
  return w;
}

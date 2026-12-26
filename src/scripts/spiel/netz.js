// Die Verbindung einer Gruppe über die Firebase Realtime Database. Wird erst geladen, wenn jemand eine Gruppe öffnet oder beitritt.
// g/CODE/p Teilnehmer, s letzte Lage, e letztes Emoji. Endet eine Verbindung, löscht der Server alles davon.
import { deleteApp, initializeApp } from 'firebase/app';
import { forceWebSockets, get, getDatabase, onChildAdded, onChildChanged, onDisconnect, onValue, ref, remove, serverTimestamp, set } from 'firebase/database';
import { ADRESSE, EMOJIS, PLAETZE, lesFigur, lesLage, neueKennung, neuerCode, saeubereName } from './gruppe.js';

forceWebSockets();
const TAKT = 200; const PULS = 4000; export const STUMM = 14000; const WEG = 90000;
const mitFrist = (p, ms) => Promise.race([p, new Promise((_, nein) => { setTimeout(() => nein(new Error('Zeit')), ms); })]);
const still = (p) => p.catch(() => {});

// code leer: neue Gruppe. auchLeer: nach der Rückkehr aus einem Rennen darf die Gruppe inzwischen leer sein.
export async function verbinde({ code = '', auchLeer = false, name, figur, lage, beiStand = () => {}, beiLage = () => {}, beiEmoji = () => {}, beiEnde = () => {}, adresse = ADRESSE }) {
  const app = initializeApp({ databaseURL: adresse }, `spielwelt-${neueKennung()}`); const db = getDatabase(app, adresse); const me = neueKennung(); const neu = !code; const leute = new Map(); const hoerer = [];
  let da = 0; let ende = false; let drin = false; let versatz = 0; let letzte = lage; let gesendet = ''; let zuletzt = 0; let emojiZeit = 0; let wartet = 0; const R = (p) => ref(db, `g/${code}/${p}`); const jetzt = () => Date.now();
  const schliesse = () => { for (const f of hoerer) f(); clearInterval(uhr); clearTimeout(wartet); setTimeout(() => still(deleteApp(app)), 500); };
  let uhr = 0; const abbruch = (text) => { ende = true; schliesse(); return Object.assign(new Error(text), { fuerSpieler: true }); };
  try {
    for (let i = 0; i < 4; i += 1) {
      if (neu) code = neuerCode(); const n = Object.keys((await mitFrist(get(R('p')), 10000)).val() || {}).length;
      if (neu) { if (!n) break; if (i === 3) throw abbruch('Bitte noch einmal versuchen.'); continue; }
      if (!n && !auchLeer) throw abbruch('Zu diesem Code gibt es gerade keine Gruppe.'); if (n >= PLAETZE) throw abbruch('Diese Gruppe ist schon voll.'); break;
    }
  } catch (f) { if (f.fuerSpieler) throw f; throw abbruch('Das hat nicht geklappt. Prüfe die Internetverbindung.'); }

  const sende = () => { gesendet = letzte; zuletzt = jetzt(); still(set(R(`s/${me}`), letzte)); };
  async function eintragen() { for (const p of ['p', 's', 'e']) still(onDisconnect(R(`${p}/${me}`)).remove()); await set(R(`p/${me}`), { n: name, a: figur, da: da || serverTimestamp() }); if (!ende) sende(); }
  const melde = () => { if (!ende && drin) beiStand([...leute].map(([id, p]) => ({ id, ...p, ich: id === me })).sort((a, b) => a.da - b.da || (a.id < b.id ? -1 : 1))); };
  const raeume = (id) => ['s', 'e', 'p'].map((p) => still(remove(R(`${p}/${id}`))));
  try { await mitFrist(eintragen(), 10000); } catch (_) { throw abbruch('Das hat nicht geklappt. Prüfe die Internetverbindung.'); }
  drin = true;
  const w = {
    code, me, leute, verbunden: true,
    lage(t) { if (ende) return; letzte = t; if (t === gesendet) return; const rest = TAKT - (jetzt() - zuletzt); if (rest <= 0) sende(); else if (!wartet) wartet = setTimeout(() => { wartet = 0; if (!ende && letzte !== gesendet) sende(); }, rest); },
    emoji(i) { if (ende || !EMOJIS[i] || jetzt() - emojiZeit < 600) return false; emojiZeit = jetzt(); still(set(R(`e/${me}`), { i, t: serverTimestamp() })); return true; },
    figur(t) { figur = t; if (!ende) still(set(R(`p/${me}/a`), t)); },
    async verlasse() { if (ende) return; ende = true; await Promise.race([Promise.all(raeume(me)), new Promise((r) => { setTimeout(r, 1500); })]); schliesse(); },
  };
  hoerer.push(onValue(ref(db, '.info/serverTimeOffset'), (s) => { versatz = s.val() || 0; }));
  hoerer.push(onValue(R('p'), (s) => {
    if (ende) return; const v = s.val() || {};
    for (const id of Object.keys(v)) { const p = v[id]; const alt = leute.get(id); leute.set(id, { name: saeubereName(p.n), figur: lesFigur(p.a), da: Number(p.da) || 0, z: alt?.z || jetzt(), lage: alt?.lage || null, fort: alt?.fort || false }); }
    for (const id of leute.keys()) if (!v[id]) leute.delete(id);
    // Hat der Server den eigenen Eintrag nach einem Abriss gelöscht, trägt man sich wieder ein.
    if (!v[me]) { still(eintragen()); return; } da = Number(v[me].da) || da;
    const platz = Object.entries(v).sort((a, b) => a[1].da - b[1].da || (a[0] < b[0] ? -1 : 1)).findIndex(([id]) => id === me); if (platz >= PLAETZE) { w.verlasse(); beiEnde('Diese Gruppe ist schon voll.'); return; } melde();
  }, () => { if (!ende) { w.verlasse(); beiEnde('Die Verbindung wurde beendet.'); } }));
  const neueLage = (s) => { if (s.key === me) return; const q = lesLage(s.val()); const p = leute.get(s.key); if (!q || !p) return; const war = p.fort; p.fort = false; p.z = jetzt(); p.lage = q; beiLage(s.key, q); if (war) melde(); };
  hoerer.push(onChildAdded(R('s'), neueLage), onChildChanged(R('s'), neueLage));
  const neuesEmoji = (s) => { const v = s.val(); if (s.key === me || !leute.has(s.key) || !EMOJIS[v?.i] || jetzt() + versatz - v.t > 6000) return; beiEmoji(s.key, v.i); };
  hoerer.push(onChildAdded(R('e'), neuesEmoji), onChildChanged(R('e'), neuesEmoji));
  let verb = true; hoerer.push(onValue(ref(db, '.info/connected'), (s) => { const v = Boolean(s.val()); if (v && !verb && !ende) still(eintragen()); verb = v; w.verbunden = v; melde(); }));
  // Lag das Gerät still (anderer Tab, gesperrtes Handy), meldet es sich beim Aufwachen sofort und wartet neu auf die anderen.
  let takt = jetzt(); const wach = () => { if (ende || globalThis.document?.hidden) return; takt = jetzt(); for (const p of leute.values()) p.z = jetzt(); sende(); }; globalThis.document?.addEventListener('visibilitychange', wach); hoerer.push(() => globalThis.document?.removeEventListener('visibilitychange', wach));
  uhr = setInterval(() => {
    if (jetzt() - takt > 6000) wach(); takt = jetzt();
    if (jetzt() - zuletzt > PULS) sende(); let neuer = false;
    for (const [id, p] of leute) if (id !== me) { const still14 = jetzt() - p.z; if (still14 > STUMM && !p.fort) { p.fort = true; neuer = true; } if (still14 > WEG) { p.z = jetzt(); raeume(id); } } if (neuer) melde();
  }, 1000);
  melde(); return w;
}

// Helix-Sturz: Die Kugel hüpft, du drehst den Turm. Durch Lücken fällt sie, rote Felder kosten ein Herz. Nur Regeln.
export const ABSTAND = 3; export const RADIUS = 2.35; export const KUGEL = 0.36; const FALL = 30; const HUPF = 9.6; const SCHNELL = -17; const KREIS = Math.PI * 2;
export const STUFEN = { entspannt: { ebenen: 30, rot: 0.7, luecke: 1.2, dreh: 0.6, herzen: 6 }, normal: { ebenen: 40, rot: 1, luecke: 1, dreh: 1, herzen: 5 }, schwer: { ebenen: 50, rot: 1.35, luecke: 0.86, dreh: 1.4, herzen: 4 } };
const rund = (a) => ((a % KREIS) + KREIS) % KREIS; export const drin = (b, a, rand = 0) => { const q = rund(a - b.a); return q > rand && q < b.w - rand; };

export function erstelle({ stufe = 'normal', zufall = Math.random } = {}) {
  const s = STUFEN[stufe] || STUFEN.normal; const ebenen = []; let vor = 2.4;
  for (let i = 0; i < s.ebenen; i += 1) {
    const q = i / s.ebenen; const e = { nr: i, y: -i * ABSTAND, luecken: [], rot: [], tempo: 0, dreh: 0, weg: false, art: 'ebene' };
    if (i === s.ebenen - 1) { e.art = 'ziel'; ebenen.push(e); break; }
    // Die nächste Lücke liegt versetzt, manchmal direkt darunter: Dann fällt man mehrere Ebenen.
    const kette = i > 2 && zufall() < 0.3; vor = i ? vor + (kette ? (zufall() - 0.5) * 0.3 : (zufall() < 0.5 ? -1 : 1) * (0.9 + zufall() * 1.7)) : 2.4; const breite = (1.25 - q * 0.35) * s.luecke; e.luecken.push({ a: rund(vor - breite / 2), w: breite }); if (zufall() < 0.3) e.luecken.push({ a: rund(vor + Math.PI - 0.4), w: 0.8 * s.luecke });
    const oben = ebenen[i - 1]?.luecken; /* Unter einer Lücke liegt nie Rot, man fällt also nie blind hinein. */ const n = i < 2 ? 0 : Math.min(4, Math.round((0.7 + q * 2.6) * s.rot * (0.6 + zufall() * 0.7))); for (let k = 0; k < n * 4 && e.rot.length < n; k += 1) { const b = { a: rund(zufall() * KREIS), w: 0.42 + zufall() * 0.4 }; const frei = [...e.luecken, ...e.rot, ...(oben || [])].every((x) => { const l = rund(b.a - x.a); const r = rund(x.a - b.a); return l > x.w + 0.12 && r > b.w + 0.12; }); if (frei) e.rot.push(b); }
    // Unter dem Start der Kugel liegt anfangs nie Rot. Später drehen sich einzelne Ebenen von selbst.
    if (i > s.ebenen * 0.4 && zufall() < 0.3) e.tempo = (zufall() < 0.5 ? -1 : 1) * (0.35 + zufall() * 0.4) * s.dreh; ebenen.push(e);
  }
  return { zeit: 0, phase: 'laeuft', s, ebenen, dreh: 0, tempo: 0, zug: { x: 0, y: 0 }, y: 2.2, vy: 0, ebene: 0, kette: 0, ketteMax: 0, feuer: false, schutz: 0, herzen: s.herzen, herzenMax: s.herzen, verloren: 0, zerbrochen: 0, punkte: 0, stauch: 0, ereignisse: [] };
}
export const holeEreignisse = (w) => w.ereignisse.splice(0);
export const fortschritt = (w) => Math.min(1, w.ebene / (w.ebenen.length - 1));
export const lenke = (w, zug) => { w.zug = zug; };
export const drehe = (w, winkel) => { if (w.phase === 'laeuft') w.dreh += winkel; };
export const tippe = () => false;
// Winkel, an dem die Kugel auf dieser Ebene steht. Die Kugel selbst bleibt immer vorn.
export const stelle = (w, e) => rund(-w.dreh - e.dreh);
export function schritt(w, dt) {
  w.zeit += dt; w.schutz = Math.max(0, w.schutz - dt); w.stauch = Math.max(0, w.stauch - dt * 5); if (w.phase === 'verloren') return; for (const e of w.ebenen) if (e.tempo) e.dreh += e.tempo * dt;
  w.tempo += (w.zug.x * 3.6 - w.tempo) * (1 - Math.exp(-dt * 14)); if (w.phase === 'laeuft') w.dreh += w.tempo * dt;
  w.vy = Math.max(SCHNELL, w.vy - FALL * dt); const alt = w.y; w.y += w.vy * dt; const e = w.ebenen[w.ebene]; const oben = e.y + KUGEL; if (w.vy > 0 || w.y > oben || alt < oben - 0.6) return;
  if (e.art === 'ziel') { w.y = oben; w.vy = HUPF; w.stauch = 1; if (w.phase === 'laeuft') { w.phase = 'gewonnen'; w.punkte += 100; w.ereignisse.push({ art: 'ende', gewonnen: true }); } return; }
  const a = stelle(w, e); const loch = e.luecken.some((b) => drin(b, a, 0.05));
  const durch = () => { w.ebene += 1; w.kette += 1; w.ketteMax = Math.max(w.ketteMax, w.kette); w.punkte += 5 * w.kette; e.weg = true; e.wegZeit = w.zeit; w.ereignisse.push({ art: 'durch', nr: e.nr, kette: w.kette, stapel: w.kette }); if (w.kette === 3) { w.feuer = true; w.ereignisse.push({ art: 'feuer', klang: 'schutz' }); } };
  if (loch) { durch(); return; }
  // Nach drei Ebenen am Stück glüht die Kugel und zerschlägt die nächste, auch eine rote.
  if (w.feuer) { w.feuer = false; w.zerbrochen += 1; durch(); w.kette = 0; w.y = oben; w.vy = HUPF * 0.75; w.ereignisse.push({ art: 'bruch', nr: e.nr, klang: 'geplatzt' }); return; }
  w.y = oben; w.vy = HUPF; w.stauch = 1; w.kette = 0;
  if (e.rot.some((b) => drin(b, a, 0.06)) && !w.schutz) { w.schutz = 1.2; w.herzen -= 1; w.verloren += 1; w.ereignisse.push({ art: 'getroffen', herz: true, klang: 'getroffen' }); if (w.herzen <= 0) { w.phase = 'verloren'; w.ereignisse.push({ art: 'ende', gewonnen: false }); } } else w.ereignisse.push({ art: 'hupf', klang: 'gefangen' });
}
export const berechneSterne = (w) => { const g = w.phase === 'gewonnen'; return [g, g && w.verloren <= 1, g && w.zerbrochen >= 3]; };
export const berechneXp = (w) => Math.round((w.phase === 'gewonnen' ? 60 : 10) + w.ebene * 0.6);
export const werte = (w) => [['Punkte', w.punkte], ['Ebenen', `${w.ebene} von ${w.ebenen.length - 1}`], ['Beste Folge', w.ketteMax]];

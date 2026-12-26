// Spielstand: liegt ausschließlich im Browser. Ist der Speicher gesperrt, gilt
// der Stand nur für die laufende Sitzung.
const SCHLUESSEL = 'callidus.spiel.v1';
const AUFGABEN_SCHLUESSEL = 'callidus.tagesaufgabe.v1';
const TAG = /^\d{4}-\d{2}-\d{2}$/;

export const tagSchluessel = (datum = new Date()) => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(datum);

export function verschiebe(schluessel, tage) {
  const d = new Date(`${schluessel}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + tage);
  return d.toISOString().slice(0, 10);
}

const leer = () => ({
  xp: 0, runden: 0, siege: 0, tage: [], buch: {}, kraefte: {}, gesehen: [], sichtMax: 1,
  ansicht: 'auto', hinweise: 'viel', ton: true, stufe: 'normal', impfung: '', heute: { tag: '', wahl: [] }, kein3d: false,
  welten: {}, musik: true, hub: { tag: '', funken: [], krone: false }, avatar: {}, name: '',
});

export function lade(speicher) {
  const basis = leer();
  try {
    const roh = JSON.parse(speicher?.getItem(SCHLUESSEL) || '{}');
    if (!roh || typeof roh !== 'object') return basis;
    for (const feld of Object.keys(basis)) {
      const passt = Array.isArray(basis[feld]) ? Array.isArray(roh[feld]) : typeof roh[feld] === typeof basis[feld] && roh[feld] !== null;
      if (passt) basis[feld] = roh[feld];
    }
    basis.tage = basis.tage.filter((t) => TAG.test(t));
    if (!Array.isArray(basis.hub.funken)) basis.hub = leer().hub;
    if (!Array.isArray(basis.heute.wahl)) basis.heute = { tag: '', wahl: [] };
    return basis;
  } catch (_) { return basis; }
}

export function sichere(speicher, stand) {
  try { speicher?.setItem(SCHLUESSEL, JSON.stringify(stand)); return Boolean(speicher); } catch (_) { return false; }
}

export function ladeAufgabenTage(speicher) {
  try {
    const roh = JSON.parse(speicher?.getItem(AUFGABEN_SCHLUESSEL) || '{}');
    return Array.isArray(roh.done) ? roh.done.filter((t) => TAG.test(t)) : [];
  } catch (_) { return []; }
}

// Ein Tag zählt mit einer Runde oder der Tagesaufgabe. Je sieben Tage darf ein
// Tag fehlen (Schontag), ohne dass die Serie reißt. Schontage zählen nicht mit.
export function berechneStreak(tage, heute) {
  const menge = new Set(tage);
  let tag = menge.has(heute) ? heute : verschiebe(heute, -1);
  let anzahl = 0;
  let seitSchontag = 7;
  for (let i = 0; i < 1000; i += 1) {
    if (menge.has(tag)) { anzahl += 1; seitSchontag += 1; } else {
      if (seitSchontag < 7 || !menge.has(verschiebe(tag, -1))) break;
      seitSchontag = 1;
    }
    tag = verschiebe(tag, -1);
  }
  return anzahl;
}

export const heuteWahl = (stand, heute) => (stand.heute.tag === heute ? stand.heute.wahl : []);

// Jede Kraft wächst über alle Runden. Fünf Stufen, danach ist Schluss.
export const kraftStufe = (punkte = 0) => Math.min(5, Math.floor(Math.sqrt(punkte / 4)));

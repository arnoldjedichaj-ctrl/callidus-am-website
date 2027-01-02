// Abzüge für die 3D-Welt, läuft am Ende von "npm run build" (die Webseite wird alle vier Stunden neu gebaut).
// So braucht die Welt keinen eigenen Server und Besucher rufen NASA, USGS und NOAA nicht selbst auf.
// Fällt eine Quelle aus, bleibt der letzte veröffentlichte Stand. Der Bau bricht deshalb nie ab.
import { mkdir, writeFile } from 'node:fs/promises';
import { wetterdienst } from './welt-quellen/wetter.mjs';
import { naturdienst } from './welt-quellen/natur.mjs';

const ZIEL = new URL('../dist/welt/daten/', import.meta.url), LIVE = 'https://www.callidus-am.de/welt/daten/', STUNDE = 36e5;
const hole = async (u, art = 'json', ms = 25000) => { const a = await fetch(u, { headers: { 'user-agent': 'website-build/1.0' }, signal: AbortSignal.timeout(ms) }); if (!a.ok) throw new Error(`${new URL(u).host} antwortet mit ${a.status}`); return a[art](); };
const gleich = async (name, dauer, laden) => ({ daten: await laden() }), natur = naturdienst(gleich), messnetz = (async () => (await wetterdienst(gleich)()).daten)(); messnetz.catch(() => {});

const QUELLEN = {
  // Bahndaten der NASA, ein Punkt alle vier Minuten, zwei Tage im Voraus
  async iss() {
    const z = (await hole('https://nasa-public-data.s3.amazonaws.com/iss-coords/current/ISS_OEM/ISS.OEM_J2K_EPH.txt', 'text', 60000)).split('\n').filter((l) => /^\d{4}-\d\d-\d\dT/.test(l)).map((l) => { const [t, ...w] = l.trim().split(/\s+/); return [Date.parse(`${t}Z`), ...w.map(Number)]; });
    const d = z.filter(([t]) => t > Date.now() - STUNDE && t < Date.now() + 48 * STUNDE); if (d.length < 100) throw new Error('keine Bahndaten'); return d;
  },
  beben: async () => (await hole('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson')).features.filter((f) => f.properties.type === 'earthquake' && f.properties.mag != null).map((f) => ({ id: f.id, tsunami: !!f.properties.tsunami, tiefe: f.geometry.coordinates[2], mag: f.properties.mag, ort: f.properties.place || 'Ort unbekannt', zeit: f.properties.time, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] })),
  // Temperatur an den vier Flughäfen der Wandtafel (METAR, NOAA)
  wetter: async () => (await messnetz).filter((s) => ['EDDB', 'KJFK', 'RJTT', 'YSSY'].includes(s.id)).map(({ id, temp, zeit }) => ({ id, temp, zeit })),
  // Für die große Weltkugel (welt-3d/globus)
  'wetter-welt': async () => messnetz,
  polarlicht: async () => (await natur.polarlicht()).daten,
  stuerme: async () => (await natur.stuerme()).daten,
  vulkane: async () => (await natur.vulkane()).daten,
};

const schreibe = (n, d) => writeFile(new URL(n, ZIEL), typeof d === 'string' || Buffer.isBuffer(d) ? d : JSON.stringify(d));
async function abzug(name, laden) {
  try { const daten = await laden(); await schreibe(`${name}.json`, { zeit: Date.now(), daten }); console.log(`Welt: ${name} frisch`); } catch (f) {
    console.warn(`Welt: ${name} nicht frisch (${f.message})`); try { await schreibe(`${name}.json`, await hole(`${LIVE}${name}.json`)); console.warn(`Welt: ${name} vom letzten Stand`); } catch { console.warn(`Welt: ${name} fehlt`); }
  }
}
async function rezepte() {
  const { default: sharp } = await import('sharp');
  let inhalt; try { inhalt = await hole('https://us-central1-nexus-app-61494.cloudfunctions.net/getPublicFoodContent'); } catch (f) { console.warn(`Welt: Rezepte nicht frisch (${f.message})`); try { inhalt = (await hole(`${LIVE}rezepte.json`)).inhalt; } catch { return; } }
  const adressen = [...new Set([inhalt.daily, ...(inhalt.dailyHistory || []), inhalt.weekly, ...(inhalt.weeklyHistory || [])].map((r) => r?.imageUrl).filter((u) => typeof u === 'string' && u.startsWith('https://storage.googleapis.com/nexus-app-61494.firebasestorage.app/')))], bilder = [];
  await Promise.all(adressen.map(async (u) => { const n = `${u.split('?')[0].split('/').pop().replace(/\.[a-z]+$/i, '')}.webp`; if (!/^[a-z0-9_-]+\.webp$/i.test(n)) return; try { await schreibe(`rezepte/${n}`, await sharp(Buffer.from(await hole(u, 'arrayBuffer'))).resize({ width: 900, withoutEnlargement: true }).webp({ quality: 76 }).toBuffer()); bilder.push(n); } catch (f) { console.warn(`Welt: Bild ${n} fehlt (${f.message})`); } }));
  await schreibe('rezepte.json', { zeit: Date.now(), bilder, inhalt }); console.log(`Welt: Rezepte mit ${bilder.length} Bildern`);
}
try { await mkdir(new URL('rezepte/', ZIEL), { recursive: true }); await Promise.all([...Object.entries(QUELLEN).map(([n, f]) => abzug(n, f)), rezepte()]); } catch (f) { console.warn(`Welt: Abzüge unvollständig (${f.message})`); }

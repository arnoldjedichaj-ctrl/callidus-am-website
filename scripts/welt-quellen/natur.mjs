// Polarlicht, Wirbelstürme und aktive Vulkane. Alles von US-Behörden (NOAA, USGS), gemeinfrei.
const hole = async (url, art = 'json') => { const r = await fetch(url, { headers: { 'user-agent': 'website-build/1.0' }, signal: AbortSignal.timeout(25_000) }); if (!r.ok) throw new Error(`Quelle antwortet mit ${r.status}`); return r.status === 204 ? [] : r[art](); };
const KNOTEN = 1.852, MIN = 60_000;

// IBTrACS: Bahnpunkte aller gemeldeten Wirbelstürme weltweit
export function bahnen(text, jetzt = Date.now()) {
  const z = text.split('\n'), k = z[0].split(',').map(s => s.trim()), i = Object.fromEntries(k.map((n, j) => [n, j])), m = new Map();
  for (const l of z.slice(1)) {
    const f = l.split(',').map(s => s.trim()), zeit = Date.parse((f[i.ISO_TIME] || '').replace(' ', 'T') + 'Z'), lat = parseFloat(f[i.LAT]), lon = parseFloat(f[i.LON]);
    if (!Number.isFinite(zeit) || !Number.isFinite(lat) || !Number.isFinite(lon) || /spur/.test(f[i.TRACK_TYPE])) continue;
    const id = f[i.SID]; if (!m.has(id)) m.set(id, { id, name: f[i.NAME], punkte: [] });
    m.get(id).punkte.push([zeit, lat, (lon + 540) % 360 - 180, Math.round((parseFloat(f[i.USA_WIND]) || parseFloat(f[i.WMO_WIND]) || 0) * KNOTEN) || null]);
  }
  return [...m.values()].filter(s => { s.punkte.sort((a, b) => a[0] - b[0]); return jetzt - s.punkte.at(-1)[0] < 72 * 36e5; });
}
// Vorhersage aus dem amtlichen Text des NHC: „FORECAST VALID 28/0000Z 17.5N 78.3W … MAX WIND 140 KT“
export function vorhersage(text, jetzt = Date.now()) {
  const t = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), l = [], d = new Date(jetzt);
  for (const m of t.matchAll(/(?:FORECAST|OUTLOOK) VALID (\d\d)\/(\d\d)(\d\d)Z\s+([\d.]+)([NS])\s+([\d.]+)([EW])(.*?)(?=(?:FORECAST|OUTLOOK) VALID|$)/g)) {
    let zeit = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), +m[1], +m[2], +m[3]); if (zeit < jetzt - 15 * 864e5) zeit = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, +m[1], +m[2], +m[3]);
    l.push([zeit, m[5] === 'S' ? -m[4] : +m[4], m[7] === 'W' ? -m[6] : +m[6], Math.round((/MAX WIND\s+(\d+)/.exec(m[8])?.[1] || 0) * KNOTEN) || null]);
  }
  return l.sort((a, b) => a[0] - b[0]);
}
// NHC: Atlantik und östlicher Pazifik, sehr aktuell
export const nhc = j => (j.activeStorms || []).filter(s => Number.isFinite(+s.latitudeNumeric) && Number.isFinite(+s.longitudeNumeric)).map(s => ({ id: s.id, name: s.name, richtung: Number.isFinite(+s.movementDir) ? +s.movementDir : null, zug: Number.isFinite(+s.movementSpeed) ? Math.round(s.movementSpeed * 1.609) : null, punkte: [[Date.parse(s.lastUpdate) || Date.now(), +s.latitudeNumeric, +s.longitudeNumeric, Math.round(s.intensity * KNOTEN) || null]] }));
export function vereine(a, b) { // derselbe Sturm aus beiden Quellen: Bahn behalten, neuesten Punkt anhängen
  const gut = n => n && !/^(UNNAMED|NOT_NAMED|NOT NAMED)$/i.test(n), l = a.map(s => ({ ...s, punkte: [...s.punkte] }));
  for (const n of b) { const s = l.find(x => gut(n.name) && x.name.toLowerCase() === n.name.toLowerCase()); if (!s) l.push(n); else { if (n.punkte[0][0] > s.punkte.at(-1)[0]) s.punkte.push(n.punkte[0]); s.richtung = n.richtung; s.zug = n.zug; s.plan = n.plan; } }
  return l.map(s => { const [zeit, lat, lon, wind] = s.punkte.at(-1); return { ...s, name: gut(s.name) ? s.name[0].toUpperCase() + s.name.slice(1).toLowerCase() : null, zeit, lat, lon, wind }; });
}
export function naturdienst(gemerkt) {
  return {
    polarlicht: () => gemerkt('polarlicht', 10 * MIN, async () => {
      const j = await hole('https://services.swpc.noaa.gov/json/ovation_aurora_latest.json'), w = new Array(360 * 181).fill(0); if (!(j.coordinates?.length > 60_000)) throw new Error('keine Polarlichtdaten');
      for (const [lon, lat, p] of j.coordinates) w[(lat + 90) * 360 + (lon + 180) % 360] = p;
      return { fuer: Date.parse(j['Forecast Time']), nord: Math.max(...w.slice(130 * 360)), sued: Math.max(...w.slice(0, 50 * 360)), werte: w };
    }),
    stuerme: () => gemerkt('stuerme', 30 * MIN, async () => {
      const [a, b] = await Promise.allSettled([hole('https://www.ncei.noaa.gov/data/international-best-track-archive-for-climate-stewardship-ibtracs/v04r01/access/csv/ibtracs.ACTIVE.list.v04r01.csv', 'text').then(t => bahnen(t)), hole('https://www.nhc.noaa.gov/CurrentStorms.json').then(async j => { const l = nhc(j);
        await Promise.all(l.map(async s => { const u = j.activeStorms.find(a => a.id === s.id)?.forecastAdvisory?.url; if (u && new URL(u).hostname === 'www.nhc.noaa.gov') s.plan = vorhersage(await hole(u, 'text').catch(() => '')); })); return l; })]);
      if (!a.value && !b.value) throw a.reason; return vereine(a.value || [], b.value || []);
    }),
    vulkane: () => gemerkt('vulkane', 15 * MIN, async () => {
      const [a, b] = await Promise.allSettled([hole('https://aviationweather.gov/api/data/isigmet?format=json&hazard=va'), hole('https://volcanoes.usgs.gov/hans-public/api/volcano/getElevatedVolcanoes')]);
      if (!a.value && !b.value) throw a.reason; const l = new Map();
      for (const s of a.value || []) { const n = /ERUPTION\s+(?:MT\s+)?([A-Z' -]+?)(?:\s+PSN|$)/.exec(s.rawSigmet?.replace(/\s+/g, ' ') || '') || /ERUPTION\s+(?:MT\s+)?(.+)/.exec(s.qualifier || ''); const c = s.coords?.[0]; if (!n || !c || s.validTimeTo * 1000 < Date.now()) continue;
        const q = /PSN ([NS])(\d\d)(\d\d) ([EW])(\d{3})(\d\d)/.exec(s.rawSigmet?.replace(/\s+/g, ' ') || ''), lat = q ? (q[1] === 'S' ? -1 : 1) * (+q[2] + q[3] / 60) : +c.lat, lon = q ? (q[4] === 'W' ? -1 : 1) * (+q[5] + q[6] / 60) : +c.lon, alt = l.get(n[1]);
        if (!alt || alt.oben < s.top) l.set(n[1], { name: n[1].trim().toLowerCase().replace(/(^|[ -])(\p{L})/gu, (_, x, y) => x + y.toUpperCase()), lat, lon, art: 'asche', oben: s.top, bis: s.validTimeTo * 1000 }); }
      for (const v of b.value || []) l.set('usgs' + v.vnum, { name: v.volcano_name, nr: +v.vnum, art: 'usgs', stufe: v.color_code, zeit: v.sent_unixtime * 1000 });
      return [...l.values()];
    }),
  };
}

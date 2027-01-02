// Gemessenes Wetter an Flughäfen weltweit (METAR), gesammelt vom U.S. National Weather Service / NOAA, gemeinfrei.
import { gunzipSync } from 'node:zlib';
const Q = 'https://aviationweather.gov/data/cache/';
const roh = async (n) => { const r = await fetch(Q + n, { headers: { 'user-agent': 'website-build/1.0' }, signal: AbortSignal.timeout(30_000) }); if (!r.ok) throw new Error(`Quelle antwortet mit ${r.status}`); return gunzipSync(Buffer.from(await r.arrayBuffer())).toString('utf8'); };
const teile = z => [...z.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map(m => m[1].replace(/^"|"$/g, ''));
const num = s => s === '' || s == null || !Number.isFinite(+s) ? null : +s;

function lage(wx, wolken) { // Kürzel der Flugwettermeldung in Worte
  const w = wx.replace(/VC\w+/g, ''), stark = /\+/.test(w) ? 'starker ' : /-/.test(w) ? 'leichter ' : '';
  if (/TS/.test(w)) return 'Gewitter';
  if (/FZRA|FZDZ/.test(w)) return 'gefrierender Regen';
  if (/SN|SG|PL/.test(w)) return /RA|DZ/.test(w) ? 'Schneeregen' : /^(DR|BL)SN$/.test(w.trim()) ? 'Schneetreiben' : stark + 'Schneefall';
  if (/GR|GS/.test(w)) return 'Hagel';
  if (/RA/.test(w)) return stark + (/SH/.test(w) ? 'Regenschauer' : 'Regen');
  if (/DZ/.test(w)) return 'Nieselregen';
  if (/\bFG|FZFG/.test(w)) return 'Nebel';
  if (/DS|SS|DU|SA/.test(w)) return 'Staub in der Luft';
  if (/HZ|FU|BR/.test(w)) return 'dunstig';
  return wolken.includes('OVX') || wolken.includes('OVC') ? 'bedeckt' : wolken.includes('BKN') ? 'stark bewölkt' : wolken.includes('SCT') ? 'wolkig' : wolken.includes('FEW') ? 'leicht bewölkt' : wolken.some(x => /CLR|SKC|CAVOK|NSC/.test(x)) ? 'klar' : null;
}
export function wetterdienst(gemerkt) {
  const orte = () => gemerkt('wetter-orte', 1440 * 60_000, async () => Object.fromEntries(JSON.parse(await roh('stations.cache.json.gz')).filter(s => s.icaoId).map(s => [s.icaoId, [s.site, s.priority ?? 9, s.country]])));
  return () => gemerkt('wetter', 10 * 60_000, async () => {
    const [text, o] = await Promise.all([roh('metars.cache.csv.gz'), orte().then(x => x.daten, () => ({}))]), z = text.split('\n'), i0 = z.findIndex(l => l.startsWith('raw_text,')), kopf = teile(z[i0]), ix = Object.fromEntries(kopf.map((k, i) => [k, i]).reverse());
    if (i0 < 0) throw new Error('keine Wetterdaten');
    const wolkenIx = kopf.flatMap((k, i) => k === 'sky_cover' ? [i] : []), da = [];
    for (const l of z.slice(i0 + 1)) {
      const f = teile(l), w = n => f[ix[n]], t = num(w('temp_c')), lat = num(w('latitude')), lon = num(w('longitude')), zeit = Date.parse(w('observation_time'));
      if (t === null || t < -90 || t > 60 || lat === null || lon === null || !(Date.now() - zeit < 3 * 36e5)) continue;
      const [name, rang, staat] = o[w('station_id')] || [w('station_id'), 9], wind = num(w('wind_speed_kt')), taupunkt = num(w('dewpoint_c'));
      let wolken = wolkenIx.map(i => f[i]).filter(Boolean); if (!wolken.length) wolken = /\b(CLR|SKC|NSC|CAVOK|NCD)\b/.exec(w('raw_text'))?.slice(1) || [];
      da.push({ id: w('station_id'), name: name.replace(/\s+(Intl|Arpt|Airport|AP|Rgnl|Muni)\b.*$/i, '').replace(/\/$/, ''), rang, staat: /^[A-Z]{2}$/.test(staat || '') ? staat : null, lat, lon, temp: t, feuchte: taupunkt === null ? null : Math.min(100, Math.round(100 * Math.exp(17.625 * taupunkt / (243.04 + taupunkt) - 17.625 * t / (243.04 + t)))),
        wind: wind === null ? null : Math.round(wind * 1.852), boeen: num(w('wind_gust_kt')) && Math.round(w('wind_gust_kt') * 1.852), richtung: num(w('wind_dir_degrees')), druck: num(w('altim_in_hg')) && Math.round(w('altim_in_hg') * 33.8639), lage: lage(w('wx_string') || '', wolken), zeit });
    }
    if (da.length < 500) throw new Error('zu wenige Wetterdaten'); return da.sort((a, b) => a.rang - b.rang);
  });
}

// Murmel-Balance: Die Abwehrzelle rollt in einer Glaskugel über schwebende Bahnen.
import { BoxGeometry, CylinderGeometry, Group, MeshStandardMaterial, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { KONFETTI, bewegeZelle, bunt, form, matt, teil } from './buehne.js'; import { baueReise, fahne, spitze, zielbogen } from './reise.js'; import { KUGEL, boden } from '../murmel.js';
const FARBEN = [['#ff8a3d', '#ffa15e'], ['#22b8c8', '#46cddb'], ['#ffc72e', '#ffd75f'], ['#5cc04a', '#7cd268'], ['#4c7ff0', '#6f9bf8']];

export async function erstelleBild(leinwand, w, ruhig) {
  const b = baueReise(leinwand, { himmel: [[0, '#2a7fe0'], [0.45, '#7cc8f5'], [1, '#e9f8ff']], nebel: '#bfe4fa' }); const { netz, gruppe, viele, stelle, fertig } = b; const st = bunt(); let beweglich = []; let hindernisse = [];
  const kugel = gruppe(); const glas = netz(new SphereGeometry(KUGEL, 32, 24), new MeshStandardMaterial({ color: '#dff6ff', transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, depthWrite: false }), 0, 0, 0, kugel); glas.renderOrder = 3; const streifen = netz(form([teil(new TorusGeometry(KUGEL, 0.035, 8, 40), '#ff5a2e'), teil(new TorusGeometry(KUGEL, 0.035, 8, 40).rotateY(Math.PI / 2), '#ffffff'), ...[-1, 1].map((v) => teil(new SphereGeometry(0.09, 12, 9), '#ffc53a', 0, v * KUGEL))]), st, 0, 0, 0, kugel); const zelle = b.zelle(0.36); const schatten = b.schatten(0, 0, 0, KUGEL); const bogen = zielbogen(b, 1.15); const fahnen = viele(fahne('#ff5a2e'), st, 30); const fahnen2 = viele(fahne('#35c04e'), st, 30); let fall = 0; let jubel = 0; let blick = Math.PI;
  const achse = new Vector3(); const dreh = new Quaternion();
  function gelaende(neu) {
    const welt = b.neueWelt(); const teile = []; beweglich = []; hindernisse = [];
    const belag = (p, x, z, y, liste) => { const [f, g] = FARBEN[p.nr % 5]; const rast = p.art === 'rast' || p.art === 'ziel'; const nx = Math.max(1, Math.round(p.b * 2)); const nl = Math.max(1, Math.round(p.l * 2)); const a = Math.atan2(p.dy, p.l * 2); const lang = p.l * 2 / Math.cos(a); const setz = (geo, farbe) => liste.push(teil(geo.rotateX(a).translate(x, y, z), farbe));
      for (let i = 0; i < nx; i += 1) for (let k = 0; k < nl; k += 1) setz(new BoxGeometry(p.b * 2 / nx, 0.14, lang / nl).translate(-p.b + (i + 0.5) * p.b * 2 / nx, -0.07, lang / 2 - (k + 0.5) * lang / nl), rast ? ((i + k) % 2 ? '#f0f5fb' : '#bcd3ea') : (i + k) % 2 ? f : g); setz(new BoxGeometry(p.b * 2 + 0.24, 0.36, lang + 0.24).translate(0, -0.3, 0), rast ? '#ffc53a' : '#ffffff'); };
    for (const p of neu.bahnen) { if (p.art === 'faehre') { const l = []; belag(p, 0, 0, 0, l); l.push(teil(new SphereGeometry(0.5, 16, 10).scale(1, 0.6, 1), '#ffc53a', 0, -0.6)); beweglich.push([netz(form(l), st, 0, 0, 0, welt), p]); continue; } belag(p, p.x, -p.v, p.y, teile); if (p.art === 'rast') teile.push(spitze(p.x, p.y - 0.45, -p.v, 1.3, 2.4, '#b98a55')); if (p.art === 'ziel') teile.push(spitze(p.x, p.y - 0.45, -p.v, 2.3, 4, '#b98a55')); }
    for (const h of neu.hindernisse) {
      if (h.art === 'block') { const l = []; for (let i = 0; i < 5; i += 1) l.push(teil(new BoxGeometry(h.b * 0.4, 0.95, h.l * 2), i % 2 ? '#ffffff' : '#e8321f', -h.b + (i + 0.5) * h.b * 0.4, 0.5)); hindernisse.push([netz(form(l), st, 0, 0, 0, welt), h]); } else {
        for (const v of [-1, 1]) teile.push(teil(new CylinderGeometry(0.13, 0.16, 6.6, 12), '#ffffff', h.x0 + v * 4.6, h.y + 2, -h.v)); teile.push(teil(new CylinderGeometry(0.13, 0.13, 9.3, 12).rotateZ(Math.PI / 2), '#ffffff', h.x0, h.y + 5.3, -h.v));
        const g = new Group(); welt.add(g); netz(form([teil(new SphereGeometry(h.b, 24, 18), '#e8321f'), teil(new TorusGeometry(h.b, 0.09, 8, 32).rotateX(Math.PI / 2), '#ffffff')]), st, 0, 0, 0, g); const seil = netz(new CylinderGeometry(0.05, 0.05, 1, 8).translate(0, 0.5, 0), matt('#12304f'), 0, 0, 0, g); hindernisse.push([g, h, seil]);
      }
    }
    netz(form(teile), st, 0, 0, 0, welt).matrixAutoUpdate = false; bogen.position.set(neu.ziel.x, neu.ziel.y, -neu.ziel.v - 1.2); kugel.quaternion.identity(); fall = 0; jubel = 0;
  }
  gelaende(w); await b.r.compileAsync(b.szene, b.kamera);
  return {
    groesse(x, y, d) { b.format(x, y, d); }, vereinfache: () => b.vereinfache(), zerstoere: () => b.zerstoere(), treffe: () => null, neustart(neu) { if (neu !== w) { w = neu; gelaende(w); } },
    ereignis(e) { if (e.art === 'kristall') b.wirf(e.x, e.y + 0.7, 12, 4, ['#ffe94d', '#ffffff'], -e.v); if (e.art === 'stoss') b.wirf(w.x, w.y, 8, 4, '#ffffff', -w.v); if (e.art === 'rast') { jubel = 0.9; b.wirf(w.x, w.y, 18, 5, ['#35c04e', '#ffe94d'], -w.v); } if (e.gewonnen) { jubel = 9; b.wirf(w.x, w.y + 1, 70, 8, KONFETTI, -w.v - 1); } },
    zeichne(zeit) {
      const dt = b.beginn(zeit, ruhig); const t = b.t; jubel = Math.max(0, jubel - dt); for (const [m, p] of beweglich) m.position.set(p.x, p.y, -p.v);
      for (const [m, h, seil] of hindernisse) { if (!seil) { m.position.set(h.x, h.y, -h.v); continue; } const dx = h.x - h.x0; const y = h.y + 0.85 + dx * dx * 0.05; m.position.set(h.x, y, -h.v); const hoch = h.y + 5.3 - y; seil.rotation.z = Math.atan2(dx, hoch); seil.scale.y = Math.hypot(dx, hoch); }
      const tempo = Math.hypot(w.vx, w.vv); if (tempo > 0.05) { achse.set(-w.vv / tempo, 0, -w.vx / tempo); dreh.setFromAxisAngle(achse, tempo / KUGEL * dt); kugel.quaternion.premultiply(dreh); } if (tempo > 0.5) { const s = Math.atan2(w.vx, -w.vv); blick += Math.atan2(Math.sin(s - blick), Math.cos(s - blick)) * (1 - Math.exp(-dt * 8)); }
      const da = w.warte <= 0; kugel.visible = da; zelle.g.visible = da; kugel.position.set(w.x, w.y, -w.v); zelle.g.position.set(w.x, w.y - KUGEL + 0.1, -w.v); zelle.g.rotation.y = jubel > 0.2 ? 0 : blick; bewegeZelle(zelle, { lauf: w.zeit * (3 + tempo * 2.2), gang: w.steht ? Math.min(1, tempo / 3) : 0, luft: !w.steht || jubel > 0.2, t });
      const g = boden(w, w.x, w.v, w.y); schatten.visible = Boolean(g) && da; if (g) { schatten.position.set(w.x, g.h + 0.02, -w.v); schatten.rotation.x = Math.atan2(g.p.dy, g.p.l * 2); schatten.scale.setScalar(KUGEL * Math.max(0.4, 1 - (w.y - g.h) * 0.12)); }
      let n = 0; let m = 0; w.rasten.forEach((r, i) => { if (!i) return; for (const v of [-1, 1]) { if (i <= w.rueck) { stelle(fahnen2, m, r.x + v * 1.55, r.y, -r.v - 1.2, 0.9, { ry: v < 0 ? Math.PI + 0.2 : 0.2 }); m += 1; } else { stelle(fahnen, n, r.x + v * 1.55, r.y, -r.v - 1.2, 0.9, { ry: v < 0 ? Math.PI + 0.2 : 0.2 }); n += 1; } } }); fertig(fahnen, n); fertig(fahnen2, m);
      const tief = w.rasten[w.rueck].y; const y = Math.max(w.y, tief - 2); b.kristalle(w.kristalle, t, w.v); b.wolkenmeer(w.v, tief); b.calli(w.ziel.x + 1.7, w.ziel.y, -w.ziel.v - 0.4, { pose: jubel > 0.4 ? 'jubelt' : 'winkt', dreh: 0, blick: [0, 0], nadel: 0 }); b.folge(w.x, y, w.v, dt, 5.6, 7.2, 2.6); b.ende();
    },
  };
}

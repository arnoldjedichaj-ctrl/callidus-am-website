// Die anderen aus der Gruppe: Figur, Namensschild, Emoji darüber. Dazu das eigene Emoji.
import { CanvasTexture, CircleGeometry, Mesh, MeshBasicMaterial, SRGBColorSpace, Sprite, SpriteMaterial } from 'three';
import { baueZelle, raeumeFigur } from './figur.js';
import { boden, FIGUR } from '../koerperwelt.js';
import { EMOJIS, packeFigur } from '../gruppe.js';

const SCHRITT = 0.24; const DAUER = 3.4;
const SCHRIFT = 'system-ui,"Segoe UI","Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
function schild(b, h, male) {
  const l = document.createElement('canvas'); l.width = b; l.height = h; const c = l.getContext('2d'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; male(c, l);
  const map = new CanvasTexture(l); map.colorSpace = SRGBColorSpace; const s = new Sprite(new SpriteMaterial({ map, depthWrite: false, fog: false })); s.renderOrder = 4; return s;
}
const namensschild = (name) => { const s = schild(512, 96, (c) => { c.font = `900 60px ${SCHRIFT}`; const w = Math.min(500, c.measureText(name).width + 52); c.fillStyle = '#12304f'; c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.roundRect(256 - w / 2, 6, w, 84, 42); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillText(name, 256, 51, 450); }); s.scale.set(3.6, 0.675, 1); return s; };
const blase = (i) => { const s = schild(256, 256, (c) => { c.fillStyle = '#fff'; c.strokeStyle = '#12304f'; c.lineWidth = 9; c.beginPath(); c.arc(128, 112, 98, 0.62 * Math.PI, 0.38 * Math.PI); c.lineTo(128, 248); c.closePath(); c.fill(); c.stroke(); c.font = `120px ${SCHRIFT}`; c.fillStyle = '#12304f'; c.fillText(EMOJIS[i].zeichen, 128, 120); }); s.center.set(0.5, 0); s.renderOrder = 5; return s; };
const wegDamit = (s) => { if (!s) return; s.removeFromParent(); s.material.map?.dispose(); s.material.dispose(); };

export function erstelleMitspieler(szene) {
  const leute = new Map(); let eigenes = null; const form = new CircleGeometry(1, 24).rotateX(-Math.PI / 2); const dunkel = new MeshBasicMaterial({ color: '#20304a', transparent: true, opacity: 0.34, depthWrite: false });
  const entferne = (id) => { const p = leute.get(id); leute.delete(id); raeumeFigur(p.z); wegDamit(p.name); wegDamit(p.emoji?.s); p.schatten.removeFromParent(); };
  const zeigeEmoji = (e, x, y, z, dt) => { e.rest -= dt; const an = Math.min(1, (DAUER - e.rest) / 0.18); const g = 1.9 * (e.rest < 0.25 ? Math.max(0.01, e.rest / 0.25) : an < 1 ? an * 1.15 : 1); e.s.scale.set(g, g, 1); e.s.position.set(x, y, z); if (e.rest > 0) return e; wegDamit(e.s); return null; };
  const neuesEmoji = (alt, i) => { wegDamit(alt?.s); const s = blase(i); s.scale.setScalar(0.01); szene.add(s); return { s, rest: DAUER }; };
  return {
    // liste: alle anderen, die gerade in der Spielwelt sind.
    setze(liste) {
      const da = new Set(liste.map((p) => p.id)); for (const id of [...leute.keys()]) if (!da.has(id)) entferne(id);
      for (const q of liste) {
        const aussehen = packeFigur(q.figur); let p = leute.get(q.id);
        if (!p) { const l = q.lage; p = { x: l.x, y: l.y, zz: l.z, dreh: l.dreh, von: l, nach: l, q: 1, lauf: 0, tempo: 0, emoji: null }; p.schatten = new Mesh(form, dunkel); szene.add(p.schatten); leute.set(q.id, p); }
        if (p.aussehen !== aussehen) { if (p.z) raeumeFigur(p.z); p.z = baueZelle(q.figur); p.aussehen = aussehen; szene.add(p.z.g); }
        if (p.heisst !== q.name) { wegDamit(p.name); p.name = namensschild(q.name); p.heisst = q.name; szene.add(p.name); }
      }
    },
    lage(id, l) { const p = leute.get(id); if (!p) return; const weit = Math.hypot(l.x - p.x, l.z - p.zz) > 14; p.von = weit ? l : { x: p.x, y: p.y, z: p.zz }; p.nach = l; p.q = weit ? 1 : 0; },
    emoji(id, i) { if (!id) eigenes = neuesEmoji(eigenes, i); else { const p = leute.get(id); if (p) p.emoji = neuesEmoji(p.emoji, i); } },
    zeichne(dt, t, s, kamera) {
      if (eigenes) eigenes = zeigeEmoji(eigenes, s.x, s.y + 2.5, s.z, dt);
      for (const p of leute.values()) {
        const ax = p.x; const az = p.zz; p.q = Math.min(1, p.q + dt / SCHRITT); const m = (a, b) => a + (b - a) * p.q; p.x = m(p.von.x, p.nach.x); p.y = m(p.von.y, p.nach.y); p.zz = m(p.von.z, p.nach.z);
        const d = p.nach.dreh - p.dreh; p.dreh += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 11));
        const v = Math.min(12, Math.hypot(p.x - ax, p.zz - az) / dt); p.tempo += (v - p.tempo) * (1 - Math.exp(-dt * 12)); p.lauf += dt * p.tempo * 1.25; const grund = boden(p.x, p.zz, p.y + 0.1); const steht = p.y - grund < 0.3; const gang = Math.min(1, p.tempo / 7) * (steht ? 1 : 0); const w = Math.sin(p.lauf); const z = p.z;
        z.g.position.set(p.x, p.y, p.zz); z.g.rotation.y = p.dreh; z.g.scale.setScalar(FIGUR); z.rumpf.position.y = 1.02 + Math.abs(Math.cos(p.lauf)) * 0.1 * gang + Math.sin(t * 3) * 0.015; z.rumpf.rotation.set(gang * 0.13, 0, w * 0.07 * gang);
        z.fuesse.forEach((f, i) => { const u = i ? 1 : -1; f.position.set(u * 0.34, steht ? 0.16 + Math.max(0, w * u) * 0.3 * gang : 0.08, 0.05 - Math.cos(p.lauf) * u * 0.42 * gang); }); z.haende.forEach((f, i) => { const u = i ? 1 : -1; f.position.set(u * 0.98, steht ? -0.12 + Math.abs(w) * 0.08 * gang : 0.55, 0.1 + Math.cos(p.lauf) * u * 0.45 * gang); });
        p.schatten.position.set(p.x, grund + 0.045, p.zz); p.schatten.scale.setScalar(Math.max(0.35, 0.95 - (p.y - grund) * 0.07));
        // Aus der Ferne bleibt der Name lesbar, direkt vor der Kamera stört er nicht.
        const weit = kamera.position.distanceTo(z.g.position); const g = Math.min(3.2, Math.max(1, weit / 15)); p.name.scale.set(3.6 * g, 0.675 * g, 1); p.name.position.set(p.x, p.y + 2.75 + 0.34 * g, p.zz); p.name.visible = weit > 3; z.g.visible = weit > 1.6;
        if (p.emoji) p.emoji = zeigeEmoji(p.emoji, p.x, p.y + 3.1 + 0.68 * g, p.zz, dt);
      }
    },
  };
}

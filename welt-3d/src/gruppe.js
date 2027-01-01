// Gemeinsam unterwegs: Gruppe mit Code. Übertragen werden Figur, Name, Platz und die Nummer von Emoji oder Satz.
import { Avatar } from './avatar.js';
import { diff } from './karussell.js';
import { EMOJIS, SAETZE } from './gruppen-daten.js';
export class Gruppe {
  constructor(szene, ich) { this.szene = szene; this.ich = ich; this.andere = new Map(); this.stumm = new Set(); this.orte = new Map(); this.zu = null; this.uhr = 0; this.letzte = ''; this.beiAenderung = () => {}; this.beiSchatz = () => {}; this.versuch = 0; }
  get leute() { return [...this.andere.values()]; }
  async rein(code) {
    this.raus(); const nr = ++this.versuch, aktuell = () => nr === this.versuch, { verbinde } = await import('./gruppen-netz.js').catch(() => { throw new Error('Das hat nicht geklappt. Prüfe bitte die Internetverbindung.'); });
    const w = await verbinde({ code, name: this.ich.name, figur: this.ich.figur, lage: this.ort || [0, 0, 10.6, 3.14, 0, 0, -1],
      beiLeute: (l) => { if (!aktuell()) return; this.warten = l; if (this.zu) this.abgleich(l); },
      beiOrt: (id, o) => { if (!aktuell()) return; this.orte.set(id, o); const p = this.andere.get(id); if (p) { if (!p.soll) p.sofort = true; p.soll = o; } },
      beiRuf: (id, art, n) => { const p = this.andere.get(id); if (p && !this.stumm.has(id)) p.figur.sage((art === 'e' ? EMOJIS : SAETZE)[n], art === 'e'); },
      beiSchatz: (d) => aktuell() && this.beiSchatz(d),
      beiEnde: (t) => { if (aktuell()) { this.raus(true); this.beiAenderung(t); } } });
    if (!aktuell()) { w.weg(); throw new Error('Der Beitritt wurde abgebrochen.'); }
    this.netz = w; this.zu = { code: w.code, id: w.id }; this.letzte = ''; if (this.warten) this.abgleich(this.warten); else this.beiAenderung(); return w.code;
  }
  // Endet die Verbindung, löscht die Datenbank den eigenen Eintrag von selbst
  raus(still) { this.versuch++; if (!still) this.netz?.weg(); this.netz = this.warten = this.zu = null; for (const p of this.andere.values()) p.figur.weg(); this.andere.clear(); this.orte.clear(); this.stumm.clear(); this.beiSchatz(null); this.beiAenderung(); }
  schatz(tu, nr) { return this.netz?.schatz(tu, nr) ? Promise.resolve() : Promise.reject(new Error('Ihr seid in keiner Gruppe.')); }
  abgleich(l) {
    const da = new Set(l.map((p) => p.id)); for (const [id, p] of this.andere) if (!da.has(id)) { p.figur.weg(); this.andere.delete(id); }
    for (const p of l) { if (p.id === this.zu?.id) continue; let a = this.andere.get(p.id); if (!a) { a = { id: p.id, figur: new Avatar(p.figur), soll: this.orte.get(p.id) || null, sofort: true }; a.figur.gruppe.visible = false; this.szene.add(a.figur.gruppe); this.andere.set(p.id, a); } else a.figur.setze(p.figur); a.name = p.name; a.figur.nenne(p.name); }
    this.beiAenderung();
  }
  verstecke(id) { this.stumm.has(id) ? this.stumm.delete(id) : this.stumm.add(id); this.beiAenderung(); }
  rufe(art, nr) { this.ich.sage((art === 'e' ? EMOJIS : SAETZE)[nr], art === 'e'); this.netz?.ruf(art, nr); }
  neu() { this.netz?.ich(this.ich.name, this.ich.figur); }
  bild(dt, sp, tempo, sichtbar) {
    for (const p of this.andere.values()) { const g = p.figur.gruppe, o = p.soll; if (!o) continue; if (p.sofort || Math.hypot(o[0] - g.position.x, o[2] - g.position.z) > 6) { g.position.set(o[0], o[1], o[2]); g.rotation.y = o[3]; p.sofort = false; } const k = 1 - Math.exp(-dt * 7); g.position.x += (o[0] - g.position.x) * k; g.position.y += (o[1] - g.position.y) * k; g.position.z += (o[2] - g.position.z) * k; g.rotation.y += diff(o[3], g.rotation.y) * k;
      p.figur.sitzt = o[5]; if (o[6] >= 0 && p.figur.uebung !== o[6]) p.figur.mach(o[6]); else if (o[6] < 0 && p.figur.uebung !== null) p.figur.lass(); g.visible = !this.stumm.has(p.id) && sichtbar(g.position); p.figur.abstand = this.auge ? g.position.distanceTo(this.auge) : 6; if (g.visible) p.figur.bewege(dt, o[4], false); }
    this.ort = [sp.p.x, sp.p.y, sp.p.z, sp.blick, tempo, this.ich.sitzt || 0, this.ich.uebung ?? -1]; if (!this.netz || (this.uhr -= dt) > 0) return; this.uhr = .1; this.netz.lage(this.ort);
  }
}

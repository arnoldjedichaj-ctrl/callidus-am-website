// Schatzsuche: in jedem der 23 Orte liegt ein Stern mit einer Frage. Allein (Stand bleibt auf dem Gerät) oder gemeinsam in der Gruppe.
import * as THREE from 'three';
import { zeig, schliesse, e } from './inhalte.js';
import { nameRein } from './gruppen-daten.js';
import { glanz, SERIF, SANS } from './bau.js';
// Je Ort drei erreichbare Verstecke [x, z]; mit einer Wegsuche geprüft. Bei neuen Möbeln neu prüfen.
export const ORTE = [[[-8.8, 5.8], [11.6, 5.8], [-10.4, 2.2]], [[7.6, -24.9], [-9.6, -25.3], [2, -25.3]], [[24, -12], [12, -24], [16.8, -19.2]], [[25.3, 4.4], [25.3, -1.6], [14.1, 5.2]], [[18.8, 8.4], [8.4, 18.8], [22.4, 12]], [[-7.2, 18.9], [2.4, 24.9], [-2.4, 24.9]], [[-8.4, 18.4], [-18.4, 8.4], [-21.2, 9.6]], [[-18.9, 7.2], [-18.9, -7.2], [-22.9, 8.8]], [[-22.4, -13.2], [-12.8, -22.8], [-19.2, -16.4]], [[130.8, 6.6], [110.4, 4.2], [132.4, 3.4]], [[126, -24.9], [114.4, -25.3], [111.2, -25.3]], [[142.4, -13.2], [132.8, -22.8], [136, -7.2]], [[144.9, 7.2], [138.1, 6.8], [136.1, -6]], [[143.2, 12.4], [133.2, 22.8], [136, 7.2]], [[120.8, 24.5], [113.6, 25.3], [127.2, 25.3]], [[95.6, 10.8], [102.4, 16.8], [109.2, 24.4]], [[97.9, 4], [97.9, -4], [94.7, 1.2]], [[99.2, -12.4], [107.6, -20.8], [112.8, -16]], [[7.6, 119.6], [-6.8, 115.2], [8.8, 116.8]], [[117.2, 114.4], [126, 114.4], [112.8, 114.4]], [[6.5, 181], [-5.1, 174.6], [3.3, 174.2]], [[113.7, 176.3], [126.1, 180.7], [126.1, 175.9]], [[-126.6, 116.2], [-116.4, 124.2], [-119.2, 115.4]]];
// Frage, richtige Antwort, zwei falsche, Erklärung
const FRAGEN = [
  ['Welcher Stern ist der Erde am nächsten?', 'Die Sonne', 'Der Polarstern', 'Sirius', 'Die Sonne ist ein Stern. Ihr Licht braucht nur gut acht Minuten bis zu uns.'],
  ['Wer führte in Europa um 1450 den Buchdruck mit beweglichen Buchstaben ein?', 'Johannes Gutenberg', 'Johann Wolfgang von Goethe', 'Albert Einstein', 'Vor Gutenberg wurden Bücher in Europa meist von Hand abgeschrieben.'],
  ['Woraus machen grüne Pflanzen ihren Zucker?', 'Aus Wasser, Kohlendioxid und Licht', 'Aus Steinen', 'Aus Honig', 'Dabei geben sie auch Sauerstoff ab, den wir zum Atmen brauchen.'],
  ['Welches Gewürz macht Currypulver gelb?', 'Kurkuma', 'Zimt', 'Pfeffer', 'Der gelbe Farbstoff der Kurkuma heißt Curcumin.'],
  ['Bei einem Gewitter siehst du erst den Blitz und hörst dann den Donner. Warum?', 'Licht ist schneller als Schall', 'Der Donner beginnt später', 'Schall ist schneller als Licht', 'Drei Sekunden zwischen Blitz und Donner bedeuten etwa einen Kilometer Abstand.'],
  ['Was braucht ein Feuer außer Holz und Hitze?', 'Sauerstoff', 'Wasser', 'Sand', 'Deshalb geht eine Kerze unter einem Glas nach kurzer Zeit aus.'],
  ['Mit welchen zwei Zeichen rechnet ein Computer?', '0 und 1', 'A und B', 'Plus und Minus', 'Alle Bilder, Töne und Spiele bestehen im Computer aus Nullen und Einsen.'],
  ['Wie viele Bilder pro Sekunde zeigt ein normaler Kinofilm?', '24', '3', '500', 'Unser Gehirn macht aus den einzelnen Bildern eine Bewegung.'],
  ['Wie viele Beine hat eine Spinne?', 'Acht', 'Sechs', 'Zehn', 'Insekten haben sechs Beine. Spinnen sind also keine Insekten.'],
  ['Woran erkennst du, wie alt ein gefällter Baum war?', 'An den Jahresringen', 'An der Zahl der Blätter', 'An der Farbe der Wurzeln', 'In unseren Breiten wächst meist jedes Jahr ein Ring dazu.'],
  ['In welchem Lebensmittel stecken viele Ballaststoffe?', 'In Linsen', 'In Zucker', 'In Butter', 'Ballaststoffe gibt es nur in Pflanzen, zum Beispiel in Hülsenfrüchten und Vollkorn.'],
  ['Was macht dein Herz, wenn du rennst?', 'Es schlägt schneller', 'Es schlägt langsamer', 'Es macht eine Pause', 'So kommt mehr Blut mit Sauerstoff zu den Muskeln.'],
  ['Welches Organ verbraucht in Ruhe etwa ein Fünftel deiner Energie?', 'Das Gehirn', 'Die Nase', 'Der Blinddarm', 'Dabei wiegt es nur etwa zwei Prozent deines Körpers.'],
  ['Wofür steht die Abkürzung KI?', 'Künstliche Intelligenz', 'Kleine Information', 'Kluge Idee', 'KI kann sich irren. Darum lohnt es sich, wichtige Dinge nachzuprüfen.'],
  ['Bei wie viel Grad kocht Wasser am Meer?', 'Bei 100 Grad', 'Bei 50 Grad', 'Bei 200 Grad', 'Auf hohen Bergen kocht es schon früher, weil der Luftdruck dort niedriger ist.'],
  ['Welcher Muskel gilt als der größte des Menschen?', 'Der große Gesäßmuskel', 'Der Bizeps', 'Die Zunge', 'Du brauchst ihn beim Aufstehen, Treppensteigen und Laufen.'],
  ['Welche Notrufnummer gilt in der ganzen Europäischen Union?', '112', '911', '333', 'Die 112 kostet nichts und geht mit jedem Handy.'],
  ['Welches Passwort ist am sichersten?', 'Ein langes aus vielen zufälligen Wörtern', '123456', 'Dein Vorname', 'Je länger und zufälliger, desto besser. Und nimm für jede Seite ein anderes.'],
  ['Wie viel der Erde ist von Wasser bedeckt?', 'Fast drei Viertel', 'Die Hälfte', 'Ein Viertel', 'Etwa 71 Prozent sind Wasser. Das meiste davon ist salzig.'],
  ['Wie viele Knochen hat ein Erwachsener ungefähr?', '206', '52', '1.000', 'Babys haben mehr. Einige Knochen wachsen später zusammen.'],
  ['Welcher Planet ist für seine großen, hellen Ringe bekannt?', 'Saturn', 'Mars', 'Venus', 'Die Ringe bestehen vor allem aus Eisstücken und Gestein.'],
  ['Von welchem Gas atmest du mehr aus als ein?', 'Von Kohlendioxid', 'Von Sauerstoff', 'Von Helium', 'Dein Körper verbraucht Sauerstoff und gibt dafür Kohlendioxid ab.'],
  ['Woraus machen grüne Pflanzen mit Sonnenlicht ihren Zucker?', 'Aus Wasser und Kohlendioxid', 'Aus Erde und Steinen', 'Aus Sauerstoff und Salz', 'Das heißt Fotosynthese. Dabei gibt die Pflanze Sauerstoff ab.'],
];
const N = FRAGEN.length, $ = (s) => document.querySelector(s), LAGER = 'callidus-welt-schatz';
export class Schatzsuche {
  constructor({ szene, welt, ich, gruppe, spieler, wo }) {
    Object.assign(this, { szene, welt, ich, gruppe, spieler, wo }); this.solo = null; try { const d = JSON.parse(localStorage.getItem(LAGER)); if (d && Number.isInteger(d.wurf) && d.da) this.solo = d; } catch { /* privat */ } this.team = null; this.hier = -1;
    const g = this.stern = new THREE.Group(), form = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .085 : .19; form[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
    this.dreh = new THREE.Mesh(new THREE.ExtrudeGeometry(form, { depth: .05, bevelSize: .018, bevelThickness: .018, bevelSegments: 2 }).translate(0, 0, -.025), new THREE.MeshStandardMaterial({ color: '#ffcf4a', roughness: .3, metalness: .35, emissive: '#c77a10', emissiveIntensity: .75 }));
    this.schein = new THREE.Sprite(new THREE.SpriteMaterial({ map: glanz(), color: '#ffd36a', transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending })); this.schein.scale.setScalar(1); g.add(this.dreh, this.schein); g.visible = false; szene.add(g);
    this.ding = { p: new THREE.Vector3(0, -99, 0), r: .01, name: 'Stern ansehen', auf: () => this.frage(this.hier) }; welt.dinge.push(this.ding); $('#b-schatz').onclick = () => this.zeig(); this.neu();
  }
  get stand() { return this.team || this.solo; } get zahl() { return this.stand ? Object.keys(this.stand.da).length : 0; }
  platz(i) { const l = ORTE[i]; return l[(this.stand.wurf + i * 7) % l.length]; }
  neu() { const k = $('#b-schatz'); k.hidden = !this.stand; k.textContent = `Sterne ${this.zahl}/${N}`; this.hier = -2; }
  merke() { try { this.solo ? localStorage.setItem(LAGER, JSON.stringify(this.solo)) : localStorage.removeItem(LAGER); } catch { /* privat */ } }
  start(gemeinsam) { if (gemeinsam) { this.gruppe.schatz('start').then(() => { this.offen = false; schliesse(); this.sag('Die Suche beginnt!'); }).catch((f) => this.zeig(f.message)); return; } this.solo = { wurf: Math.floor(Math.random() * 999), da: {} }; this.merke(); this.neu(); schliesse(); this.sag('Die Suche beginnt!'); }
  empfang(d) { // Stand der Gruppe vom Server; null = Gruppe verlassen
    const vor = this.team; this.team = d; this.neu(); if (!d) return; if (!vor || vor.wurf !== d.wurf) { if (Object.keys(d.da).length < N) this.sag('Ihr sucht zusammen!'); return; }
    for (const [i, n] of Object.entries(d.da)) if (!vor.da[i] && +i !== this.eben) this.sag(`${n} hat einen Stern!`); if (this.zahl === N && Object.keys(vor.da).length < N) this.fertig();
  }
  bild(t) {
    if (!this.stand) { this.stern.visible = false; this.ding.r = .01; return; } const p = this.spieler(), o = this.wo(p.x, p.z);
    if (o !== this.hier) { this.hier = o; const da = o >= 0 && o < N && !this.stand.da[o]; this.stern.visible = da; this.ding.r = da ? 1.6 : .01; if (da) { const [x, z] = this.platz(o); this.stern.position.set(x, .42, z); this.ding.p.set(x, .5, z); } }
    if (this.stern.visible) { this.dreh.rotation.y = t * 1.6; this.dreh.position.y = Math.sin(t * 2) * .05; this.schein.material.opacity = .4 + .18 * Math.sin(t * 3); }
  }
  frage(i, falsch = [], text = '') {
    if (!this.stand || !FRAGEN[i] || this.stand.da[i]) return; const [f, r, x1, x2] = FRAGEN[i]; if (this.fuer !== i) { this.fuer = i; this.folge = [r, x1, x2].map((a) => [Math.random(), a]).sort((a, b) => a[0] - b[0]).map((a) => a[1]); }
    zeig(`<p class="art">Stern im Raum: ${e(this.welt.orte[i].name)}</p><h2>${e(f)}</h2>${text ? `<p class="hinweis">${e(text)}</p>` : ''}${this.folge.map((a) => `<button type="button" class="antwort" data-tu="a" data-wert="${e(a)}" ${falsch.includes(a) ? 'disabled' : ''}>${e(a)}</button>`).join('')}`, { a: (a) => (a === r ? this.gefunden(i) : this.frage(i, [...falsch, a], 'Das war es noch nicht. Versuch es noch einmal.')) });
  }
  gefunden(i) {
    this.eben = i; if (this.team) { this.team.da[i] = this.ich.name || 'Du'; this.gruppe.schatz('fund', i).catch(() => this.sag('Keine Verbindung zur Gruppe')); } else { this.solo.da[i] = 1; this.merke(); } this.neu(); this.ich.sage?.('⭐', true);
    if (this.zahl === N) return this.fertig(FRAGEN[i][4]); zeig(`<p class="art">Richtig!</p><h2>Stern gefunden</h2><p>${e(FRAGEN[i][4])}</p><p>Du hast ${this.team ? 'mit deiner Gruppe ' : ''}<b>${this.zahl} von ${N}</b> Sternen.</p><div class="taten"><button type="button" class="knopf" data-tu="weiter">Weitersuchen</button><button type="button" class="knopf leise" data-tu="liste">Wo fehlen noch welche?</button></div>`, { weiter: schliesse, liste: () => this.zeig() });
  }
  naehe() { const p = this.spieler(), o = this.wo(p.x, p.z); if (o < 0 || this.stand.da[o]) return 'Den Stern in diesem Raum hast du schon. Geh in einen anderen.'; const [x, z] = this.platz(o), d = Math.hypot(x - p.x, z - p.z); return d < 2.5 ? 'Ganz heiß! Er ist direkt neben dir.' : `${d < 6 ? 'Warm' : 'Kalt'}. Der Stern ist etwa ${Math.round(d)} Meter von dir entfernt.`; }
  zeig(text = '') {
    const s = this.stand, zu = this.gruppe.zu;
    if (!s) { zeig(`<h2>Schatzsuche</h2><p>In jedem der ${N} Räume liegt ein goldener Stern, oft gut versteckt. Zu jedem gehört eine kleine Frage. Hast du alle, bekommst du eine Urkunde.</p>${text ? `<p class="fehler">${e(text)}</p>` : ''}<div class="taten"><button type="button" class="knopf" data-tu="solo">Allein suchen</button>${zu ? '<button type="button" class="knopf" data-tu="team">Mit der Gruppe suchen</button>' : ''}</div>${zu ? '' : '<p class="klein">Zusammen suchen geht auch: Startet zuerst eine Gruppe und öffnet dann wieder die Schatzsuche.</p>'}`, { solo: () => this.start(false), team: () => this.start(true) }); return; }
    zeig(`<h2>Schatzsuche</h2><p>${this.team ? 'Deine Gruppe hat' : 'Du hast'} <b>${this.zahl} von ${N}</b> Sternen gefunden.</p>${text ? `<p class="hinweis">${e(text)}</p>` : ''}<div class="taten">${this.zahl < N ? '<button type="button" class="knopf" data-tu="tipp">Tipp für diesen Raum</button>' : '<button type="button" class="knopf" data-tu="urkunde">Urkunde zeigen</button>'}${zu && !this.team ? '<button type="button" class="knopf leise" data-tu="team">Mit der Gruppe suchen</button>' : ''}<button type="button" class="knopf leise" data-tu="neu">Neu verstecken</button></div>
      <ul class="liste">${this.welt.orte.slice(0, N).map((o, i) => `<li><button type="button" data-tu="hin" data-wert="${i}">${s.da[i] ? '⭐' : '·'} ${e(o.name)}<small>${s.da[i] ? (this.team ? `gefunden von ${e(s.da[i])}` : 'gefunden') : 'noch versteckt, tippen und hingehen'}</small></button></li>`).join('')}</ul>`, { tipp: () => this.zeig(this.naehe()), urkunde: () => this.urkunde(), team: () => this.start(true), hin: (i) => { schliesse(); this.welt.reise(this.welt.orte[+i]); }, neu: () => zeig(`<h2>Neu verstecken?</h2><p>Dann ${this.team ? 'fängt die ganze Gruppe' : 'fängst du'} wieder bei null an.</p><div class="taten"><button type="button" class="knopf" data-tu="ja">Neu anfangen</button><button type="button" class="knopf leise" data-tu="nein">Zurück</button></div>`, { ja: () => this.start(!!this.team), nein: () => this.zeig() }) });
  }
  fertig(text = '') { zeig(`<p class="art">Alle ${N} Sterne gefunden!</p><h2>Du hast es geschafft</h2>${text ? `<p>${e(text)}</p>` : ''}<p>Deine Urkunde ist fertig.</p><div class="taten"><button type="button" class="knopf" data-tu="u">Urkunde zeigen</button></div>`, { u: () => this.urkunde() }); }
  urkunde(name = this.team ? [...new Set(Object.values(this.team.da))].join(', ') : this.ich.name || '') {
    const cv = document.createElement('canvas'); cv.width = 1754; cv.height = 1240; const q = cv.getContext('2d'); q.fillStyle = '#fbf3e2'; q.fillRect(0, 0, 1754, 1240); q.strokeStyle = '#c9973f'; q.lineWidth = 10; q.strokeRect(50, 50, 1654, 1140); q.lineWidth = 2; q.strokeRect(74, 74, 1606, 1092);
    const stern = (x, y, r, f) => { q.fillStyle = f; q.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, k = i % 2 ? r * .44 : r; q.lineTo(x + Math.sin(a) * k, y - Math.cos(a) * k); } q.fill(); }; for (let i = 0; i < N; i++) stern(877 + (i - (N - 1) / 2) * 58, 965 - Math.cos((i - (N - 1) / 2) / N * 3) * 26, 20, '#e0a93c'); stern(877, 215, 82, '#e0a93c');
    q.textAlign = 'center'; q.fillStyle = '#33231a'; q.font = `128px ${SERIF}`; q.fillText('Urkunde', 877, 440); q.font = `42px ${SANS}`; q.fillStyle = '#74604c'; q.fillText(this.team ? 'Gemeinsam gefunden von' : 'für', 877, 530); q.fillStyle = '#33231a'; let g = 92; do q.font = `${g}px ${SERIF}`; while (q.measureText(name || ' ').width > 1450 && (g -= 4) > 30); q.fillText(name, 877, 645, 1500); q.strokeStyle = '#c9b48c'; q.beginPath(); q.moveTo(380, 676); q.lineTo(1374, 676); q.stroke();
    q.font = `44px ${SANS}`; q.fillText(`Alle ${N} Sterne in der callidus Welt gefunden`, 877, 765); q.fillText('und alle Fragen richtig beantwortet.', 877, 825); q.font = `36px ${SANS}`; q.fillStyle = '#74604c'; q.fillText(new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }), 877, 1060); q.font = `40px ${SERIF}`; q.fillStyle = '#33231a'; q.fillText('callidus A&M', 877, 1125);
    const bild = cv.toDataURL('image/png'); zeig(`<h2>Deine Urkunde</h2><img class="bild" style="max-height:none" src="${bild}" alt="Urkunde für ${e(name)}">${this.team ? '' : `<form><label class="feld">Name auf der Urkunde<input name="n" maxlength="12" value="${e(name)}" autocomplete="off"></label><button class="knopf leise">Namen eintragen</button></form>`}<div class="taten"><a class="knopf" href="${bild}" download="urkunde-schatzsuche.png">Als Bild speichern</a><button type="button" class="knopf leise" data-tu="druck">Drucken</button></div>`, { sende: (f) => this.urkunde(nameRein(f.n.value)), druck: () => { const r = document.createElement('iframe'); r.style.cssText = 'position:fixed;width:0;height:0;border:0'; r.srcdoc = `<style>@page{size:A4 landscape;margin:0}body{margin:0}img{width:100%}</style><img src="${bild}" onload="setTimeout(()=>print(),50)">`; document.body.append(r); setTimeout(() => r.remove(), 120000); } });
  }
}

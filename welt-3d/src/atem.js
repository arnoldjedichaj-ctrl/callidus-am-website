// Atemgarten: Übung wählen, mitmachen, Anzeige, Stimme und Rauschen. Allein beginnt der Takt beim Start, in einer Gruppe gilt die Uhrzeit.
import { zeig, schliesse } from './inhalte.js';
import { ATEM, STUFEN, nummer, takt } from './atem-uebungen.js';
const $ = (s) => document.querySelector(s), stimmeDa = 'speechSynthesis' in window, merk = (() => { try { return JSON.parse(localStorage.getItem('callidus-welt-atem') || '{}'); } catch { return {}; } })();
let wahl = 0, tempo = 1, minuten = 3, ab = 0, null0 = 0, ende = 0, von = 0, ton = null, text = '', phase = '', stimme = merk.stimme !== false;
const dauern = () => (ATEM[wahl].art === 'kraft' ? [1, 2, 3, 5] : [1, 3, 5, 10]), jetzt = () => Date.now() / 1000;
const stimmen = () => (stimmeDa ? speechSynthesis.getVoices().find((v) => /^de/i.test(v.lang)) : null); if (stimmeDa) speechSynthesis.getVoices();
function sprich(w) { const v = stimme && stimmen(); if (!v) return; const s = new SpeechSynthesisUtterance(w); s.voice = v; s.lang = v.lang; s.rate = 1; s.volume = .8; speechSynthesis.cancel(); speechSynthesis.speak(s); }
export const atem = {
  start: null, halt: null, gruppe: () => false, // werden vom Raum gesetzt
  get an() { return ab > 0; }, get nr() { return nummer(wahl, tempo); }, get null0() { return null0; },
  wert() { return takt(this.an ? this.nr : nummer(0, 1), Math.max(0, jetzt() - (this.an ? null0 : 0))).w; },
  zeig() {
    zeig(`<h2>Atmen und bewegen</h2><p>Such dir eine Übung aus. Die Figur neben dir macht sie vor, die Blüte zeigt den Atem.</p>${STUFEN.map(([art, n, t]) => `<h3>${n}</h3><p class="klein">${t}</p>${ATEM.map((u, i) => (u.art === art ? `<button type="button" class="antwort" data-tu="wahl" data-wert="${i}"><b>${u.name}</b><small>${u.kurz}</small></button>` : '')).join('')}`).join('')}`, { wahl: (i) => { wahl = +i; tempo = ATEM[wahl].art === 'kraft' ? 0 : 1; if (!dauern().includes(minuten)) minuten = 3; this.zeigEine(); } });
  },
  zeigEine() {
    const u = ATEM[wahl], sek = (n) => String(n).replace('.', ','), wort = u.tempi[0][1].length === 4 ? ['ein', 'halten', 'aus', 'halten'] : ['ein', 'aus'];
    zeig(`<p class="art">${STUFEN.find((s) => s[0] === u.art)[1]}</p><h2>${u.name}</h2><ol>${u.hilfe.map((h) => `<li>${h}</li>`).join('')}</ol>${u.leicht ? `<p class="kurz"><b>Leichter:</b> ${u.leicht}</p>` : ''}
      <h3>Tempo</h3>${u.tempi.map(([n, p], i) => `<button type="button" class="antwort" data-tu="tempo" data-wert="${i}" aria-pressed="${i === tempo}"><b>${n}</b><small>Sekunden: ${p.map((x, j) => `${sek(x)} ${wort[j]}`).join(', ')}</small></button>`).join('')}
      <h3>Dauer</h3><div class="reihe">${dauern().map((m) => `<button type="button" class="form" data-tu="dauer" data-wert="${m}" aria-pressed="${m === minuten}">${m} ${m === 1 ? 'Minute' : 'Minuten'}</button>`).join('')}</div>
      ${stimmen() ? `<h3>Ansage</h3><div class="reihe"><button type="button" class="form" data-tu="stimme" data-wert="1" aria-pressed="${stimme}">Mit Stimme</button><button type="button" class="form" data-tu="stimme" data-wert="0" aria-pressed="${!stimme}">Ohne Stimme</button></div>` : ''}
      <div class="taten"><button type="button" class="knopf" data-tu="los">Mitmachen</button><button type="button" class="knopf leise" data-tu="alle">Andere Übung</button></div>
      <p class="hinweis">${u.art === 'kraft' ? 'Wärm dich kurz auf und hör auf, wenn etwas weh tut oder dir schwindlig wird. Bei Beschwerden, nach Verletzungen oder in der Schwangerschaft frag vorher ärztlich nach.' : 'Atme so, dass es dir angenehm ist, und halte die Luft nicht mit Mühe an. Wird dir schwindlig, hör auf und atme normal weiter.'}</p>`,
    { tempo: (i) => { tempo = +i; this.zeigEine(); }, dauer: (m) => { minuten = +m; this.zeigEine(); }, stimme: (x) => { this.setzeStimme(x === '1'); this.zeigEine(); }, alle: () => this.zeig(), los: () => { schliesse(); this.los(); } });
  },
  setzeStimme(x) { stimme = x; if (!x && stimmeDa) speechSynthesis.cancel(); try { localStorage.setItem('callidus-welt-atem', JSON.stringify({ stimme })); } catch { /* privat */ } },
  los() { ab = jetzt() + 4; null0 = this.gruppe() ? 0 : ab; ende = ab + minuten * 60; von = takt(this.nr, ab - null0).runde; text = phase = ''; $('#atem').hidden = false; document.body.classList.add('im-atem'); this.knoepfe(); sprich('Mach dich bereit'); this.start?.(this.nr, null0); },
  stopp(fertig) {
    if (!this.an) return; const u = ATEM[wahl], n = Math.max(0, takt(this.nr, Math.max(0, Math.min(jetzt(), ende) - null0)).runde - von); ab = 0; if (ton) { ton.c.close(); ton = null; } if (stimmeDa) speechSynthesis.cancel(); $('#atem').hidden = true; document.body.classList.remove('im-atem'); this.halt?.();
    if (fertig) { sprich('Geschafft'); zeig(`<h2>Geschafft</h2><p>${u.name}: ${n} ${u.zahl || 'Atemzüge'} in ${minuten} ${minuten === 1 ? 'Minute' : 'Minuten'}.</p><p>${u.art === 'kraft' ? 'Geh noch ein paar Schritte und trink einen Schluck Wasser.' : 'Bleib noch einen Moment stehen oder setz dich hin, wenn du magst.'}</p><div class="taten"><button type="button" class="knopf" data-tu="neu">Noch einmal</button><button type="button" class="knopf leise" data-tu="alle">Andere Übung</button></div>`, { neu: () => { schliesse(); this.los(); }, alle: () => this.zeig() }); }
  },
  bild() {
    if (!this.an) return; const j = jetzt(), el = $('#atem'), u = ATEM[wahl]; if (j < ab) { const r = Math.ceil(ab - j); if (text !== r) { text = r; el.dataset.wo = 'bereit'; el.querySelector('b').textContent = 'Mach dich bereit'; el.querySelector('i').textContent = r; el.querySelector('small').textContent = u.name; el.querySelector('span').style.transform = 'scaleX(0)'; } return; }
    const t = takt(this.nr, j - null0); if (j >= ende && (t.pause || t.i === 0) || j > ende + 20) { this.stopp(true); return; }
    const p = `${t.pause}${t.i}${t.runde}`; if (p !== phase) { const neu = t.pause !== phase.startsWith('true'); phase = p; if (t.pause && neu) sprich('Pause. Atme ruhig weiter.'); else if (!t.pause) sprich(t.dauer < 2.2 ? { Einatmen: 'Ein', Ausatmen: 'Aus' }[t.wort] || t.wort : t.wort); if (document.body.classList.contains('touch')) navigator.vibrate?.(t.i ? 25 : 45); }
    const z = `${t.wort}${t.sekunde}${t.pausenrest}`; if (z !== text) { text = z; el.dataset.wo = t.pause ? 'pause' : t.wort === 'Einatmen' ? 'ein' : t.wort === 'Halten' ? 'halten' : 'aus'; el.querySelector('b').textContent = t.pause ? 'Pause' : t.wort; el.querySelector('i').textContent = t.pause ? t.pausenrest : t.sekunde; const r = ende - j; el.querySelector('small').textContent = `${t.pause ? 'Atme ruhig weiter' : `${u.zahl ? 'Nummer' : 'Atemzug'} ${t.runde - von + 1}`} · ${r > 60 ? `noch ${Math.ceil(r / 60)} Minuten` : r > 0 ? `noch ${Math.ceil(r)} Sekunden` : 'letztes Mal'}`; }
    el.querySelector('span').style.transform = `scaleX(${t.w.toFixed(3)})`;
    if (ton) { const c = ton.c.currentTime; ton.g.gain.setTargetAtTime(.02 + .075 * t.w, c, .12); ton.f.frequency.setTargetAtTime(260 + 620 * t.w, c, .12); }
  },
  knoepfe() { $('#atem [data-a=ton]').textContent = ton ? 'Rauschen aus' : 'Rauschen an'; const s = $('#atem [data-a=stimme]'); s.hidden = !stimmen(); s.textContent = stimme ? 'Stimme aus' : 'Stimme an'; },
  rauschen() { if (ton) { ton.c.close(); ton = null; } else { const c = new AudioContext(), p = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = p.getChannelData(0); let a = 0; for (let i = 0; i < d.length; i++) { a = a * .97 + (Math.random() * 2 - 1) * .12; d[i] = a; } for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[d.length - 4000 + i] * (1 - i / 4000); const q = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); q.buffer = p; q.loop = true; q.loopEnd = 4 - 4000 / c.sampleRate; f.type = 'lowpass'; g.gain.value = 0; q.connect(f).connect(g).connect(c.destination); q.start(); ton = { c, f, g }; } this.knoepfe(); },
};
$('#atem').addEventListener('click', (e) => { const a = e.target.dataset.a; if (a === 'ende') atem.stopp(); if (a === 'ton') atem.rauschen(); if (a === 'stimme') { atem.setzeStimme(!stimme); atem.knoepfe(); } });

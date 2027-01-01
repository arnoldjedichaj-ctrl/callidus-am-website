// Tafeln für das Gartenhaus: Tagesimpulse, Rezepte, Selbst-Checks, Übungen, Gruppe und Portal.
import impulse from '../../src/data/daily-actions.json';
import checks from '../../src/data/health-checks.json';
import { allArticles } from '../../src/data/all-articles.js';
import { zeig, tafelOffen, schliesse, e, raus, ul, oeffnePfad, titelVon, nameFeld, gehe, hierIst } from './inhalte.js';
import { UEBUNGEN } from './uebungen.js';
import { EMOJIS, SAETZE, PLAETZE } from './gruppen-daten.js';
import { stand, stufe, naechste, wachse } from './pflanze.js';
import { konto, lade, anmelden, mitGoogle, abmelden, kontoName, fehlerText } from './portal.js';

const $ = (s) => document.querySelector(s), offen = (id) => tafelOffen() && !!$(`#inhalt [data-tafel="${id}"]`);
const RAT = '<p class="klein">Allgemeine Information, kein Ersatz für ärztlichen Rat.</p>';
const dazu = (pfade, titel = 'Dazu lesen') => { const l = [...new Set(pfade || [])].map((p) => allArticles.find((a) => a.path === p)).filter(Boolean); return l.length ? `<h3>${titel}</h3><ul class="liste">${l.map((a) => `<li><button type="button" data-tu="pfad" data-wert="${e(a.path)}">${e(titelVon(a))}</button></li>`).join('')}</ul>` : ''; };

/* ---------- Tagesimpulse: dieselbe Regel wie auf der Webseite ---------- */
export const tagesImpulse = impulse.actions, impulsArten = impulse.categories;
export const heuteKey = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date());
export function heute() { const n = Math.round((Date.parse(`${heuteKey()}T12:00:00Z`) - Date.parse(`${impulse.epoch}T12:00:00Z`)) / 86400000), l = tagesImpulse.length; return tagesImpulse[((n % l) + l) % l]; }
const MERK = 'callidus-welt-erledigt'; export const erledigt = () => { try { return localStorage.getItem(MERK) === heuteKey(); } catch { return false; } };
export const beiErledigt = new Set();
export function zeigImpuls(a) {
  const dran = a === heute(), fertig = dran && erledigt();
  zeig(`<p class="art">${dran ? 'Aufgabe für heute · ' : ''}${e(impulsArten[a.category].label)} · ${a.minutes} Min.</p><h2>${e(a.title)}</h2><p class="kurz">${e(a.action)}</p><h3>So geht es</h3>${ul(a.steps)}<h3>Warum</h3><p>${e(a.lesson)}</p>
    <div class="taten">${dran ? `<button type="button" class="knopf" data-tu="ok" ${fertig ? 'disabled' : ''}>${fertig ? 'Heute erledigt ✓' : 'Erledigt'}</button>` : '<button type="button" class="knopf leise" data-tu="heute">Aufgabe von heute</button>'}</div>
    ${fertig ? `<div class="hinweis">${stand.n ? `Deine Pflanze im Gewächshaus: <b>${stufe(stand.n)}</b>.${naechste(stand.n) ? ` Noch ${naechste(stand.n)[0] - stand.n} bis „${naechste(stand.n)[1]}“.` : ' Du kannst einen neuen Samen säen.'}` : 'Im Gewächshaus wartet deine Pflanze.'}</div><div class="taten"><button type="button" class="knopf" data-tu="pflanze">Zu deiner Pflanze</button></div>` : dran ? '<p class="klein">Mit „Erledigt“ wächst deine Pflanze im Gewächshaus ein Stück.</p>' : ''}
    ${dran ? '<p class="klein">Der Haken bleibt nur auf diesem Gerät. Punkte gibt es im echten Portal.</p>' : ''}${RAT}`,
  { heute: () => zeigImpuls(heute()), ok: () => { try { localStorage.setItem(MERK, heuteKey()); } catch { /* privat */ } wachse(heuteKey()); for (const f of beiErledigt) f(); if (hierIst(22)) schliesse(); else zeigImpuls(a); }, pflanze: () => (hierIst(22) ? schliesse() : gehe(22))  });
}

/* ---------- Rezepte ---------- */
const DATEN = `${import.meta.env.BASE_URL}daten/`, bildName = (u) => `${u.split('?')[0].split('/').pop().replace(/\.[a-z]+$/i, '')}.webp`; let bilder = new Set();
const hole = async (u) => { const a = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!a.ok) throw new Error('Rezepte'); return a.json(); };
async function holeRezepte() { const [frisch, abzug] = await Promise.allSettled([hole('https://us-central1-nexus-app-61494.cloudfunctions.net/getPublicFoodContent'), hole(`${DATEN}rezepte.json`)]); bilder = new Set(abzug.value?.bilder); const d = frisch.value || abzug.value?.inhalt; if (!d) throw new Error('Rezepte'); return d; }
let rezepte = null;
export const ladeRezepte = () => (rezepte ||= holeRezepte().then((d) => { const ohne = (l) => { const s = new Set(); return l.filter((r) => r?.title && !s.has(r.title) && s.add(r.title)); }; return { tag: ohne([d.daily, ...(d.dailyHistory || [])]), woche: ohne([d.weekly, ...(d.weeklyHistory || [])]) }; }).catch((f) => { rezepte = null; throw f; }));
// Bilder liegen verkleinert neben der Seite (scripts/welt-daten.mjs); ein ganz neues kommt erst mit dem nächsten Bau dazu
export const rezeptBild = (r) => (r.imageUrl && bilder.has(bildName(r.imageUrl)) ? `${DATEN}rezepte/${bildName(r.imageUrl)}` : null);
export function zeigRezept(r) {
  const n = r.nutrition || {}, q = r.quickAlternative, w = [['calories', 'kcal', ''], ['protein', 'Eiweiß', ' g'], ['carbs', 'Kohlenhydrate', ' g'], ['fat', 'Fett', ' g'], ['fiber', 'Ballaststoffe', ' g']].filter(([k]) => n[k] || n[k] === 0);
  zeig(`<p class="art">${[r.prepTime && `${e(r.prepTime)} Min.`, r.servings && `${e(r.servings)} Portionen`].filter(Boolean).join(' · ')}</p><h2>${e(r.title)}</h2>${rezeptBild(r) ? `<img class="bild" src="${e(rezeptBild(r))}" alt="Serviervorschlag: ${e(r.title)}">` : ''}<p>${e(r.description)}</p>
    <h3>Zutaten</h3>${ul((r.ingredients || []).map((z) => (typeof z === 'string' ? z : `${z.amount || ''} ${z.name || ''}`.trim())))}<h3>Zubereitung</h3><ol>${(r.preparation || []).map((s) => `<li>${e(s)}</li>`).join('')}</ol>
    ${w.length ? `<h3>Nährwerte, ungefähr</h3><table>${w.map(([k, t, x]) => `<tr><td>${t}</td><td>${e(n[k])}${x}</td></tr>`).join('')}</table>` : ''}
    ${q?.title ? `<h3>Wenn es schnell gehen soll</h3><p><b>${e(q.title)}</b>${q.prepTime ? ` (${e(q.prepTime)} Min.)` : ''}</p><p>${e(q.description)}</p>${ul(q.steps || [])}` : ''}
    <div class="taten">${raus('/gesund-geniessen/', 'Rezepte auf der Webseite', true)}</div><p class="klein">Bild als Serviervorschlag. Achte auf deine Allergien und Unverträglichkeiten.</p>`);
}
export const zeigRezeptFehler = () => zeig(`<h2>Die Rezepte sind gerade nicht da</h2><p>Zum Laden braucht die Küche eine Internetverbindung. Versuch es gleich noch einmal oder schau auf der Webseite nach.</p><div class="taten">${raus('/gesund-geniessen/', 'Rezepte auf der Webseite')}</div>`);

/* ---------- Selbst-Checks ---------- */
export const checkName = (id) => checks[id].label;
export function zeigCheck(id, nr = -1, antw = []) {
  const c = checks[id], q = c.questions[nr], opt = q && (c.scale || q.options);
  if (nr < 0) return zeig(`<p class="art">${e(c.eyebrow)}</p><h2>${e(c.headline)}</h2><p>${e(c.lede)}</p><p>${c.questions.length} kurze Fragen. Deine Antworten bleiben in deinem Browser und werden nicht gespeichert.</p><div class="taten"><button type="button" class="knopf" data-tu="los">Starten</button></div><p class="hinweis">${e(c.safetyNote)}</p>`, { los: () => zeigCheck(id, 0) });
  if (q) {
    const mehr = q.type === 'multi', an = new Set(), mal = () => zeig(`<p class="art">${e(c.label)} · Frage ${nr + 1} von ${c.questions.length}</p><h2>${e(q.text)}</h2>${mehr ? '<p>Mehreres ist möglich.</p>' : ''}${opt.map((o, i) => `<button type="button" class="antwort" data-tu="w" data-wert="${i}" ${mehr ? `aria-pressed="${an.has(i)}"` : ''}>${e(o.label)}</button>`).join('')}<div class="taten">${mehr ? `<button type="button" class="knopf" data-tu="weiter" ${an.size ? '' : 'disabled'}>Weiter</button>` : ''}${nr ? '<button type="button" class="knopf leise" data-tu="rueck">Zurück</button>' : ''}</div>`,
      { rueck: () => zeigCheck(id, nr - 1, antw.slice(0, -1)), weiter: () => zeigCheck(id, nr + 1, [...antw, [...an]]), w: (v) => { v = +v; if (!mehr) return zeigCheck(id, nr + 1, [...antw, v]); if (an.has(v)) an.delete(v); else { if (opt[v].exclusive) an.clear(); else for (const x of [...an]) if (opt[x].exclusive) an.delete(x); an.add(v); } mal(); $(`#inhalt [data-wert="${v}"]`)?.focus(); } });
    return mal();
  }
  const profil = (s) => c.profiles.find((p) => s >= p.min && s <= p.max) || c.profiles.at(-1); let kopf, mitte = '', p;
  if (id === 'healthIq') {
    const r = c.questions.map((f, i) => ({ f, ok: antw[i] === f.correctIndex, sel: f.options[antw[i]]?.label, gut: f.options[f.correctIndex].label })), n = r.filter((x) => x.ok).length; p = profil(Math.round(n / r.length * c.maxScore)); kopf = `${n} von ${r.length} richtig`;
    mitte = `<h3>Deine Antworten</h3>${r.map((x) => `<details><summary>${x.ok ? '✓' : '✗'} ${e(x.f.text)}</summary>${x.ok ? '' : `<p>Deine Antwort: ${e(x.sel)}</p>`}<p><b>Richtig:</b> ${e(x.gut)}</p><p>${e(x.f.explanation)}</p></details>`).join('')}`;
  } else if (id === 'micronutrients') {
    const s = Object.fromEntries(Object.keys(c.nutrients).map((k) => [k, 0])); c.questions.forEach((f, i) => { for (const j of [antw[i]].flat()) for (const [k, v] of Object.entries(f.options[j]?.scores || {})) if (k in s) s[k] = Math.max(0, s[k] + Number(v || 0)); });
    p = profil(Object.values(s).reduce((a, x) => a + x, 0)); kopf = c.label; const top = Object.entries(s).sort((a, x) => x[1] - a[1]).filter(([, v]) => v > 0).slice(0, 3).map(([k]) => c.nutrients[k]);
    mitte = top.length ? `<p>Darauf könntest du besonders achten:</p>${top.map((t) => `<h3>${e(t.label)}</h3><p>${e(t.summary)}</p>${ul(t.nextSteps || [])}`).join('')}${dazu(top.flatMap((t) => t.articlePaths || []))}` : '';
  } else { const s = antw.reduce((a, i) => a + (c.scale[i]?.value || 0), 0); p = profil(s); kopf = `${s} von ${c.maxScore} Punkten`; }
  zeig(`<p class="art">${e(kopf)}</p><h2>${e(p.title)}</h2><p class="kurz">${e(p.summary)}</p>${p.nextSteps?.length ? `<h3>Nächste Schritte</h3>${ul(p.nextSteps)}` : ''}${mitte}${dazu(p.articlePaths, 'Passende Artikel')}
    <div class="taten"><button type="button" class="knopf leise" data-tu="neu">Noch einmal</button>${raus('/gesundheits-checks/', 'Mit Quellen auf der Webseite', true)}</div><p class="hinweis"><b>Wichtig:</b> ${e(c.safetyNote)}</p>`, { neu: () => zeigCheck(id, 0), pfad: oeffnePfad });
}

/* ---------- Trainer ---------- */
export function zeigUebung(i, trainer, mitmachen) {
  const u = UEBUNGEN[i], n = UEBUNGEN.length; if (trainer.uebung !== i) trainer.mach(i);
  zeig(`<div data-tafel="uebung"></div><p class="art">${e(u.ziel)}</p><h2>${e(u.name)}</h2><p class="kurz">${e(u.menge)}</p><p>Der Trainer zeigt gerade: <b id="zaehler">Wiederholung 1</b></p>
    <div class="reihe tempo" role="group" aria-label="Tempo">${[[.5, 'Langsam'], [1, 'Normal']].map(([t, x]) => `<button type="button" class="form" data-tu="tempo" data-wert="${t}" aria-pressed="${trainer.eile === t}">${x}</button>`).join('')}</div>
    <ol>${u.schritte.map((s) => `<li>${e(s)}</li>`).join('')}</ol><h3>Achte darauf</h3><p>${e(u.achte)}</p><h3>Leichter</h3><p>${e(u.leicht)}</p>
    <div class="taten"><button type="button" class="knopf" data-tu="mit">Mitmachen</button><button type="button" class="knopf leise" data-tu="vor" data-wert="${(i + n - 1) % n}">Zurück</button><button type="button" class="knopf leise" data-tu="vor" data-wert="${(i + 1) % n}">Nächste Übung</button></div>
    <p class="klein">Allgemeine Anregung, kein Ersatz für ärztlichen Rat oder eine Anleitung vor Ort. Wärm dich auf und hör auf, wenn etwas weh tut. Bei Beschwerden, nach Verletzungen oder in der Schwangerschaft frag vorher ärztlich nach.</p>`,
  { vor: (v) => zeigUebung(+v, trainer, mitmachen), mit: () => mitmachen(i), tempo: (t) => { trainer.eile = +t; zeigUebung(i, trainer, mitmachen); } });
}
export function zaehle(trainer) { const z = $('#zaehler'); if (z) { const u = UEBUNGEN[trainer.uebung], t = `${u?.seiten ? 'Bewegung' : 'Wiederholung'} ${trainer.runde + 1}`; if (z.textContent !== t) z.textContent = t; } }

/* ---------- Gruppe ---------- */
export function zeigGruppe(g, ich, geheZu, fehler = '') {
  const knoepfe = `<h3>Zeig etwas</h3><div class="emojis">${EMOJIS.map((x, i) => `<button type="button" data-tu="emo" data-wert="${i}">${x}</button>`).join('')}</div><div class="reihe saetze">${SAETZE.map((x, i) => `<button type="button" class="form" data-tu="satz" data-wert="${i}">${e(x)}</button>`).join('')}</div>`, ruf = { emo: (i) => g.rufe('e', +i), satz: (i) => g.rufe('s', +i) };
  const warn = `<p class="fehler" role="alert">${e(fehler)}</p>`;
  if (!g.zu) {
    zeig(`<div data-tafel="gruppe"></div><p class="art">Treffpunkt</p><h2>Gemeinsam durch die Welt</h2><p>Starte eine Gruppe und gib den Code weiter. Alle mit dem Code sehen sich im ganzen Haus. Bis zu ${PLAETZE} Personen passen hinein.</p>${warn}
      <form><label class="feld">Dein Name<input id="name3" maxlength="12" autocomplete="off" placeholder="Spitzname" required></label><button class="knopf" value="neu">Neue Gruppe starten</button></form>
      <form><label class="feld">Oder Code eingeben<input name="code" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="z. B. K7M2P" required></label><button class="knopf leise" value="rein">Beitreten</button></form>
      <p class="klein">Ihr könnt euch mit Emojis und fertigen kurzen Sätzen verständigen, freien Text gibt es nicht. Übertragen werden dein Name, deine Figur, wo du stehst und was du zeigst, über eine Datenbank von Google in Belgien. Nimm einen Spitznamen, keinen vollen Namen. Wenn du gehst, wird alles gelöscht. ${raus('/datenschutz/', 'Datenschutz', true)}</p>${knoepfe}`,
    { ...ruf, sende: async (f, was) => { const code = f.elements.code?.value; if (!ich.name) { $('#name3').focus(); return zeigGruppe(g, ich, geheZu, 'Bitte gib zuerst einen Namen ein.'); } for (const b of $('#inhalt').querySelectorAll('form button')) b.disabled = true; try { await g.rein(was === 'rein' ? code : ''); if (offen('gruppe')) zeigGruppe(g, ich, geheZu); } catch (x) { if (offen('gruppe')) zeigGruppe(g, ich, geheZu, x.message); } } });
    return nameFeld($('#name3'), ich);
  }
  const l = g.leute;
  return zeig(`<div data-tafel="gruppe"></div><p class="art">Deine Gruppe</p><h2>Code <span class="code">${e(g.zu.code)}</span></h2><p>Gib diesen Code weiter. Die anderen tippen oben auf „Gruppe“ und geben ihn ein.</p>${warn}
    <h3>Dabei: ${l.length + 1} von ${PLAETZE}</h3><div class="posten"><b>${e(ich.name)} (du)</b></div>${l.map((p) => `<div class="posten"><b>${e(p.name)}</b><button type="button" class="form" data-tu="hin" data-wert="${p.id}">Hingehen</button><button type="button" class="form" data-tu="stumm" data-wert="${p.id}">${g.stumm.has(p.id) ? 'Einblenden' : 'Ausblenden'}</button></div>`).join('')}${l.length ? '' : '<p class="klein">Noch ist niemand da.</p>'}
    ${knoepfe}<div class="taten"><button type="button" class="knopf leise" data-tu="raus">Gruppe verlassen</button></div>`,
  { ...ruf, stumm: (id) => g.verstecke(id), hin: (id) => { const p = g.andere.get(id); if (p) { schliesse(); geheZu(p); } }, raus: () => { g.raus(); zeigGruppe(g, ich, geheZu); } });
}
export const gruppeOffen = () => offen('gruppe');

/* ---------- Portal ---------- */
const zahl = (v, x = '') => (v === null || v === undefined ? 'noch keine Daten' : `${v.toLocaleString('de-DE')}${x}`);
export function zeigPortal(fehler = '') {
  if (!konto.bereit) { zeig('<div data-tafel="portal"></div><h2>Mein Portal</h2><p>Einen Moment, die Anmeldung wird vorbereitet …</p>'); return lade().then(() => offen('portal') && zeigPortal(), () => offen('portal') && zeig(`<h2>Mein Portal</h2><p>Die Anmeldung lässt sich gerade nicht laden. Prüfe bitte deine Internetverbindung.</p><div class="taten">${raus('/portal/', 'Zum Portal auf der Webseite')}</div>`)); }
  if (!konto.nutzer) return zeig(`<div data-tafel="portal"></div><p class="art">Mein Portal</p><h2>Melde dich an</h2><p>Nimm dein normales callidus Konto. Es ist dieselbe Anmeldung wie auf der Webseite.</p><p class="fehler" role="alert">${e(fehler)}</p>
    <form><label class="feld">E-Mail<input name="mail" type="email" autocomplete="username" required></label><label class="feld">Passwort<input name="wort" type="password" autocomplete="current-password" required></label><button class="knopf">Anmelden</button></form>
    <div class="taten"><button type="button" class="knopf leise" data-tu="google">Mit Google anmelden</button></div><p class="klein">Noch kein Konto oder Passwort vergessen? Das geht auf der Webseite.</p><div class="taten">${raus('/portal/', 'Zum Portal auf der Webseite', true)}</div>`,
  { sende: (f) => rein(anmelden(f.elements.mail.value.trim(), f.elements.wort.value)), google: () => rein(mitGoogle()) });
  const w = konto.werte; return zeig(`<div data-tafel="portal"></div><p class="art">Mein Portal</p><h2>Hallo ${e(kontoName())}</h2>${w ? `<table><tr><td>XP</td><td>${zahl(w.xp)}</td></tr><tr><td>VAL</td><td>${w.val === null ? 'im Portal ansehen' : zahl(w.val)}</td></tr></table>
    <h3>NEXUS heute</h3><table><tr><td>Schritte</td><td>${zahl(w.schritte)}</td></tr><tr><td>Mahlzeiten</td><td>${zahl(w.mahlzeiten)}</td></tr></table><h3>MOMUS heute</h3><table><tr><td>Phoenix-Wert</td><td>${zahl(w.phoenix)}</td></tr><tr><td>Energie-Akku</td><td>${zahl(w.akku, ' %')}</td></tr></table><h3>KAIROS</h3><p>${w.kairos ? 'Dein Profil ist verbunden.' : 'Noch kein Profil gefunden.'}</p>` : '<p>Deine Werte werden geladen …</p>'}
    <div class="taten">${raus('/portal/', 'Ganzes Portal öffnen')}<button type="button" class="knopf leise" data-tu="ab">Abmelden</button></div><p class="klein">Hier wird nur angezeigt, nichts geändert. In einer Gruppe sehen die anderen diese Werte nicht.</p>`, { ab: () => abmelden() });
}
async function rein(p) { for (const b of $('#inhalt').querySelectorAll('button')) b.disabled = true; try { await p; } catch (f) { if (offen('portal')) zeigPortal(fehlerText(f)); } }
konto.hoerer.add(() => { if (offen('portal')) zeigPortal(); });
export { konto, kontoName, lade as ladeKonto, zahl };

// Uebertraegt das Buecherregal (src/data/books.js) in die Wissensbasis des Assistenten.
// Nach jeder Aenderung an books.js: node scripts/build-books-knowledge.mjs
// Danach die Funktion askCallidus einspielen, sonst kennt der Assistent den alten Stand.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { books, series, rubriken } from '../src/data/books.js';

const FILE = new URL('../functions/data/callidus-knowledge.json', import.meta.url);

// Alltagswoerter, nach denen gefragt wird. Zaehlen nur, wenn auch nach einem Buch gefragt wird.
const WORDS = {
  'satt-essen-mit-leichteren-tellern': 'essen satt kalorien abnehmen hunger ernährung',
  'zucker-einfach-ersetzen': 'zucker süßes süßigkeiten essen ernährung',
  'salz-einfach-reduzieren': 'salz blutdruck bluthochdruck essen ernährung',
  'fette-einfach-tauschen': 'fett fette butter cholesterin omega essen ernährung',
  'protein-einfach-ersetzen': 'protein eiweiß fleisch vegetarisch essen ernährung',
  'ballaststoffe-einfach-steigern': 'ballaststoffe darm verdauung essen ernährung',
  'reinkarnation-ohne-sterben': 'ki seele reinkarnation wiedergeburt kopie erinnerung spiritualität',
  'dein-feed-ist-dein-karma': 'ki seele feed social spiritualität handy',
  'beichte-bei-der-maschine': 'ki seele beichte glaube spiritualität',
  'die-toten-schreiben-zurueck': 'ki seele tod trauer abschied spiritualität',
  'krafttraining-ohne-bodenuebungen': 'krafttraining sport training übungen stuhl fitness übergewicht',
  'krafttraining-frauen-ab-40-die-naechste-stufe': 'krafttraining sport training hanteln fitness muskeln',
  'krafttraining-frauen-ab-40': 'krafttraining sport training hanteln fitness muskeln anfänger',
  'heute-mal-nicht-ja-sagen': 'nein grenzen people pleasing ja psychologie',
  'heute-mal-nicht-weiterdenken': 'grübeln overthinking gedanken gedankenkarussell psychologie',
  'heute-mal-nicht-alles': 'stress nervensystem anspannung vagus entspannung psychologie',
  'der-falsche-anruf': 'krimi rätsel rätselkrimi betrug telefonbetrug',
  'digitaler-nachlass': 'nachlass todesfall konten erbe angehörige tod',
  'adhs-bei-maennern': 'adhs männer konzentration',
  'callis-gesundheits-kompass': 'kinder kind kinderbuch bilderbuch vorlesen sohn tochter enkel',
};
const soon = (b) => /kürze/i.test(b.status);
const rubrikOf = (b) => b.rubrik || series[b.series]?.rubrik;

export function bookEntries() {
  const de = books.filter((b) => b.lang === 'de');
  const list = rubriken.map((r) => {
    const items = de.filter((b) => rubrikOf(b) === r.key).map((b) => `„${b.title}“${soon(b) ? ' (erscheint in Kürze)' : ''}`);
    return items.length ? `${r.title}: ${items.join(', ')}.` : '';
  }).filter(Boolean);
  return [
    {
      title: 'Bücherregal: alle Bücher von Callidus',
      path: '/buecher/',
      kind: 'book',
      app: 'callidus',
      topics: ['Bücher', 'Ratgeber', 'Bücherregal'],
      alltag: 'buch bücher buecher bücherregal ratgeber ebook kindle taschenbuch lesen'.split(' '),
      text: `Im Bücherregal unter /buecher/ stehen alle Bücher von Callidus nach Rubriken, mit kostenlosen Vordrucken und Materialien. ${list.join(' ')} Englische Ausgaben stehen unter /en/books/. Preise und Bezugsquellen stehen auf der jeweiligen Buchseite.`,
    },
    ...de.map((b) => ({
      title: `Buch: ${b.title}`,
      path: b.href,
      kind: 'book',
      app: 'callidus',
      topics: [rubriken.find((r) => r.key === rubrikOf(b))?.title || 'Bücher'],
      alltag: (WORDS[b.id] || '').split(' ').filter(Boolean),
      text: `„${b.title}“ – ${b.subtitle}. ${b.teaser} ${soon(b) ? 'Das Buch ist laut Buchseite noch nicht erschienen, es erscheint in Kürze.' : 'Das Buch ist erhältlich.'} Preis und Bezugsquelle stehen auf der Buchseite ${b.href}.`,
    })),
  ];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const raw = fs.readFileSync(FILE, 'utf8');
  const data = JSON.parse(raw);
  data.entries = [...data.entries.filter((e) => e.kind !== 'book'), ...bookEntries()];
  const out = JSON.stringify(data, null, 2) + (/\n$/.test(raw) ? '\n' : '');
  fs.writeFileSync(FILE, raw.includes('\r\n') ? out.replace(/\n/g, '\r\n') : out);
  console.log(`${bookEntries().length} Buch-Einträge übernommen`);
}

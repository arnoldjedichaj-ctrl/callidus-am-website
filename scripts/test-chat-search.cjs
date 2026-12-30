const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../functions/index.js'), 'utf8');
const ctx = { callidusKnowledge: require('../functions/data/callidus-knowledge.json') };
vm.createContext(ctx);
for (const [start, end] of [['function cleanString(', 'function cleanEnum('], ['const CHAT_STOPWORDS', 'function sourceKey(']]) {
  const a = source.indexOf(start), b = source.indexOf(end, a);
  assert.ok(a >= 0 && b > a, start);
  vm.runInContext(source.slice(a, b), ctx);
}
const search = (question, page = '/') => ctx.retrieveCallidusKnowledge(question, page);

test('Alltagsfragen finden den passenden Artikel', () => {
  for (const [question, title] of [
    ['Wie kann ich abends besser abschalten?', 'Der Schlaf-Reset'],
    ['Wie kann ich abends besser abschalten?', '3 einfache Atemtechniken'],
    ['Ich kann nicht einschlafen, was hilft?', 'Der Schlaf-Reset'],
    ['Ich wache nachts ständig auf', 'Der Schlaf-Reset'],
    ['Was hilft gegen Stress?', 'Stress Reset'],
    ['Was hilft gegen Stress?', 'Sport als Stress-Killer'],
    ['Ich bin ständig müde', 'Der Schlaf-Reset'],
    ['Ich fühle mich ausgebrannt', 'Stress-Check'],
    ['Meine Gedanken kreisen die ganze Zeit', 'Audio-Raum'],
    ['Wie atme ich richtig?', '3 einfache Atemtechniken'],
    ['Wie kann ich mich besser konzentrieren?', 'Der digitale Detox'],
    ['Wie fange ich mit Sport an?', 'Sport & Energie'],
    ['Wie esse ich gesünder?', 'Callidus Gesundheits-Kompass'],
  ]) assert.ok(search(question).some((e) => e.title.startsWith(title)), `${question} -> ${title}`);
});

test('Fragen zu einem Stoff führen zuerst zur geprüften Wissenskarte', () => {
  for (const [question, name] of [['Wie viel Zink soll ich am Tag nehmen?', 'Zink'], ['Welche Vor- und Nachteile hat Ashwagandha?', 'Ashwagandha'], ['Gibt es ein Video zu Magnesium?', 'Magnesium']]) {
    assert.equal(search(question)[0].title, `Gesundheits-Wissen: ${name}`);
  }
  assert.ok(search('Was bringt Magnesium für den Schlaf?').some((e) => e.title === 'Gesundheits-Wissen: Magnesium'));
});

test('Produkt-, Kurs- und VAL-Fragen bleiben erhalten', () => {
  assert.ok(search('Welches Produkt habt ihr mit Magnesium?').some((e) => e.kind === 'affiliate-product'));
  assert.equal(search('Was kostet der Stress-Reset-Kurs?')[0].title, 'Stress Reset');
  assert.ok(search('Wie funktioniert VALUS?')[0].title.startsWith('Valus'));
  assert.ok(search('Was ist NEXUS?').some((e) => e.title === 'NEXUS App'));
});

test('Füllwörter allein treffen nichts Zufälliges', () => {
  assert.equal(search('Was hilft besser und mehr am Tag?').length, 0);
});

test('Bücherregal: gleicher Stand wie books.js', async () => {
  const { bookEntries } = await import('./build-books-knowledge.mjs');
  const stored = ctx.callidusKnowledge.entries.filter((e) => e.kind === 'book');
  assert.deepEqual(stored, bookEntries(), 'Bitte node scripts/build-books-knowledge.mjs ausführen');
});

test('Buchfragen finden das passende Buch', () => {
  assert.equal(search('Welche Bücher habt ihr?')[0].title, 'Bücherregal: alle Bücher von Callidus');
  for (const [question, title] of [
    ['Habt ihr ein Buch über Grübeln?', 'Heute mal nicht weiterdenken'],
    ['Habt ihr ein Buch zum Abnehmen?', 'Satt essen mit leichteren Tellern'],
    ['Habt ihr ein Buch für Kinder?', 'Callis Gesundheits-Kompass'],
    ['Habt ihr einen Krimi?', 'Der falsche Anruf'],
    ['Wann erscheint Die Toten schreiben zurück?', 'Die Toten schreiben zurück'],
    ['Habt ihr ein Buch zu ADHS?', 'ADHS bei Männern – spät erkannt'],
  ]) assert.ok(search(question).some((e) => e.title === `Buch: ${title}`), `${question} -> ${title}`);
});

test('Ohne Frage nach einem Buch gibt es keine Buchwerbung', () => {
  for (const question of ['Meine Gedanken kreisen die ganze Zeit', 'Was hilft gegen Stress?', 'Ich kann nicht einschlafen', 'Wie kann ich abnehmen?']) {
    assert.ok(!search(question).some((e) => e.kind === 'book'), question);
  }
});

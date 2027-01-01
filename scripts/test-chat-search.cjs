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

test('Notfallantwort kommt ohne Links, auch ohne Produktlinks', async () => {
  const run = { module: {}, exports: {}, callidusKnowledge: ctx.callidusKnowledge, logger: console, ensureArray: (value) => (Array.isArray(value) ? value : []), SOURCE_BY_ID: new Map((ctx.callidusKnowledge.sources || []).map((e) => [e.id, e])),
    onCall: (_options, handler) => handler, enforcePublicChatRate: async () => { throw new Error('Limit darf im Notfall nicht greifen'); } };
  vm.createContext(run);
  const part = (start, end) => { const a = source.indexOf(start), b = source.indexOf(end, a); assert.ok(a >= 0 && b > a, start); return source.slice(a, b); };
  const handler = part('exports.askCallidus = onCall(', '// Öffentliche Rezept-Inhalte');
  // Nur die Einstellungen der Funktion ersetzen, der Ablauf bleibt der echte.
  const body = `exports.askCallidus = onCall({}, ${handler.slice(handler.indexOf('async (request) =>'))}`;
  vm.runInContext([part('function cleanString(', 'function cleanEnum('), part('const CHAT_STOPWORDS', 'function buildCallidusChatPrompt('),
    part('const SELF_HARM_PATTERN', 'function requireAuth('), body].join('\n'), run);
  for (const message of ['Ich habe eine Lähmung im Arm', 'Ich habe starke Schmerzen in der Brust', 'Ich will nicht mehr leben']) {
    const result = await run.exports.askCallidus({ data: { message, sessionId: 'test' } });
    assert.equal(result.provider, 'safety', message);
    assert.match(result.answer, /112/);
    assert.equal(result.sources.length, 0, message);
  }
});

test('VALUS-Wissen passt zu Wallet und VALUS-Seite', () => {
  const entries = search('Kann ich VAL kaufen?');
  const valus = entries.find((e) => e.path === '/valus/');
  assert.ok(valus);
  assert.match(valus.text, /zurzeit nicht erhältlich/);
  const all = ctx.callidusKnowledge.entries.map((e) => `${e.title} ${e.summary || ''} ${e.text}`).join('\n');
  assert.doesNotMatch(all, /VAL-Pakete kaufen|NEXUS-XP (in VAL|im Wallet) umwandeln|auch mit VAL-Guthaben/);
  assert.match(fs.readFileSync(require('node:path').join(__dirname, '../src/pages/valus/index.astro'), 'utf8'), /VAL-Pakete sind zurzeit/,
    'VAL-Pakete wieder im Verkauf? Dann auch die Wissensbasis anpassen.');
});

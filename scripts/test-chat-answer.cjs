const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../functions/index.js'), 'utf8');

// Fuehrt den echten askCallidus-Code mit nachgestellter KI-Antwort aus.
function setup(reply) {
  const warnings = [];
  const requests = [];
  class HttpsError extends Error {}
  const ctx = {
    exports: {}, HttpsError, onCall: (_, fn) => fn, CALLABLE_CORS: [], process: { env: {} }, CHAT_MODEL: source.match(/const CHAT_MODEL = "([^"]+)"/)[1],
    logger: { warn: (m, d) => warnings.push([m, d]), error() {} },
    geminiApiKey: { value: () => 'test' }, enforcePublicChatRate: async () => {}, safetyAnswerFor: () => '',
    sanitizeChatHistory: () => [], retrieveCallidusKnowledge: () => [{ title: 'Magnesium' }],
    collectChatSources: () => [], directVideoAnswer: () => null, buildCallidusChatPrompt: () => 'Frage',
    fallbackChatAnswer: () => 'ERSATZ',
    fetch: async (url, init) => {
      requests.push({ url, ...JSON.parse(init.body) });
      return { ok: reply.ok !== false, status: 500, text: async () => 'Fehler', json: async () => reply };
    },
  };
  vm.createContext(ctx);
  for (const [start, end] of [
    ['function cleanString(', 'function cleanEnum('],
    ['function ensureArray(', 'function normalizePlan('],
    ['async function callGeminiText(', 'const CHAT_STOPWORDS'],
    ['const MAX_CHAT_ANSWER_CHARS', 'function publicChatSessionId('],
    ['exports.askCallidus =', '// Öffentliche Rezept-Inhalte'],
  ]) {
    const a = source.indexOf(start), b = source.indexOf(end, a);
    assert.ok(a >= 0 && b > a, `production segment ${start}`);
    vm.runInContext(source.slice(a, b), ctx);
  }
  return { ask: () => ctx.exports.askCallidus({ data: { message: 'Was bringt Magnesium?' } }), warnings, requests };
}
const gemini = (text, finishReason = 'STOP') => ({ candidates: [{ finishReason, content: { parts: [{ text }] } }] });
const sentence = 'Magnesium unterstützt Muskeln und Nerven und kann abends beim Entspannen helfen. ';

test('normale Antwort über 1000 Zeichen wird gezeigt', async () => {
  const text = sentence.repeat(14).trim();
  assert.ok(text.length > 1000);
  const s = setup(gemini(text));
  const result = await s.ask();
  assert.equal(result.provider, 'gemini');
  assert.equal(result.answer, text);
  assert.ok(s.requests[0].generationConfig.maxOutputTokens >= 2048);
  assert.match(s.requests[0].url, /models\/gemini-3\.5-flash-lite:generateContent/);
  assert.equal(s.requests[0].generationConfig.temperature, undefined);
});

test('vollständige Antworten ohne Schlusspunkt und kurze Antworten zählen', async () => {
  for (const text of [`${sentence}Mehr dazu (siehe Magnesium)`, `${sentence}Sie heißt „Zell-Recycling“`, 'Dazu habe ich keine Angaben.']) {
    assert.equal((await setup(gemini(text)).ask()).answer, text);
  }
});

test('Markdown-Zeichen erscheinen nicht auf der Seite', async () => {
  const result = await setup(gemini('**Vorteile**\n* Hilft beim Entspannen.\n* Gut für **Muskeln**\n### Hinweis\nBitte 5 * 3 beachten.')).ask();
  assert.equal(result.answer, 'Vorteile Hilft beim Entspannen. Gut für Muskeln Hinweis Bitte 5 * 3 beachten.');
});

test('einzelne Sternchen verschwinden, echte Sternchen bleiben', async () => {
  const result = await setup(gemini('Gut zu wissen. *Hinweis:* Lass es _ärztlich_ klären (*wichtig*). 5 * 3 * 2 bleibt, Nutzer*innen und Leser*innen auch.')).ask();
  assert.equal(result.answer, 'Gut zu wissen. Hinweis: Lass es ärztlich klären (wichtig). 5 * 3 * 2 bleibt, Nutzer*innen und Leser*innen auch.');
});

test('Vorgaben an die KI: du, reiner Text, keine Einnahmemengen', () => {
  const a = source.indexOf('function buildCallidusChatPrompt('), b = source.indexOf('function fallbackChatAnswer(', a);
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(source.slice(a, b), ctx);
  const prompt = ctx.buildCallidusChatPrompt({ message: 'Frage', history: [], entries: [], sources: [] });
  assert.match(prompt, /immer mit „du“/);
  assert.match(prompt, /ohne Markdown/);
  assert.match(prompt, /Nenne keine Einnahmemengen/);
  assert.match(prompt, /Nenne Behörden und Institutionen nur, wenn sie im Kontext stehen/);
  assert.ok(!/Loesung|Erklaere/.test(prompt));
  const mitKontext = ctx.buildCallidusChatPrompt({ message: 'Frage', history: [], sources: [], entries: [{ title: 'T', text: 'Inhalt', topics: ['Kortisol senken'] }] });
  assert.ok(!mitKontext.includes('Kortisol senken'));
});

test('Magnesium nennt auf Karte und im Assistenten die BfR-Höchstmenge', () => {
  const card = require('../src/data/supplement-cards.json').find((c) => c.id === 'magnesium');
  const entry = require('../functions/data/callidus-knowledge.json').entries.find((e) => e.title === 'Gesundheits-Wissen: Magnesium');
  assert.match(card.dosierung, /^Höchstens 250 mg/);
  assert.ok(entry.text.includes(card.dosierung));
  assert.ok(!entry.text.includes('300–400 mg'));
});

test('Wissenskarten: amtliche Mengen, keine Krankheitswerbung, gleicher Stand im Assistenten', () => {
  const cards = require('../src/data/supplement-cards.json');
  const entries = require('../functions/data/callidus-knowledge.json').entries;
  const dose = (id) => cards.find((c) => c.id === id).dosierung;
  for (const [id, text] of [['zink', '6,5 mg'], ['vitamin-d3-k2', '20 µg Vitamin D (800 IE)'], ['vitamin-d3-k2', '25 µg Vitamin K2'], ['vitamin-c', '250 mg'], ['vitamin-e', '30 mg'], ['selen', '40 µg'], ['vitamin-b-komplex', '0,9 mg Vitamin B6'], ['omega-3', '1,5 g']]) {
    assert.ok(dose(id).includes(text), `${id}: ${text}`);
  }
  for (const card of cards) {
    const effects = [card.subtitle, card.summary, ...card.wirkung].join(' ');
    assert.ok(!/Metformin(?! oder andere)|Krebspr|Depression|Kortisol|Burnout|Entgiftung|Alzheimer|Insulinresistenz/i.test(effects), card.id);
    const entry = entries.find((e) => e.title === `Gesundheits-Wissen: ${card.name}`);
    if (entry && !['cordyceps', 'kurkuma', 'kreatin', 'l-glutamin', 'kollagen', 'fisetin', 'spermidin'].includes(card.id)) assert.ok(entry.text.includes(card.dosierung) && entry.text.includes(card.summary), card.id);
  }
});

test('abgeschnittene und überlange Antworten enden mit einem ganzen Satz', async () => {
  const cut = await setup(gemini(`${sentence.repeat(3)}Außerdem ist es wich`, 'MAX_TOKENS')).ask();
  assert.equal(cut.answer, sentence.repeat(3).trim());
  const long = await setup(gemini(sentence.repeat(60))).ask();
  assert.ok(long.answer.length <= 2400 && long.answer.endsWith('.'));
});

test('leere, blockierte oder zu früh abgebrochene Antworten führen zur Ersatzantwort mit Protokoll', async () => {
  for (const reply of [gemini('', 'MAX_TOKENS'), gemini('Magnesium ist', 'MAX_TOKENS'), gemini(sentence.repeat(3), 'SAFETY'), { promptFeedback: { blockReason: 'SAFETY' } }, gemini('')]) {
    const s = setup(reply);
    const result = await s.ask();
    assert.equal(result.provider, 'retrieval');
    assert.equal(result.answer, 'ERSATZ');
    assert.equal(s.warnings.length, 1);
    assert.ok(!JSON.stringify(s.warnings).includes('Magnesium'));
  }
});

test('Ausfall der KI führt zur Ersatzantwort', async () => {
  assert.equal((await setup({ ok: false }).ask()).answer, 'ERSATZ');
});

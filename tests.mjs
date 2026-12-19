/*
 * Nova — tests.mjs
 * Run with: node tests.mjs
 * Loads brain.js headlessly (it has a Node export guard) and checks the
 * maths, knowledge, memory, neural training, and that the code contains
 * no network calls or API keys.
 */
import { createRequire } from 'node:module';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const {
  NovaBrain, evaluateMath, research, parseResearchIntent,
  cleanResearchQuery, escapeHtml
} = require(join(here, 'brain.js'));

let passed = 0;
let failed = 0;
function check(name, condition, detail = '') {
  if (condition) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name} ${detail}`);
  }
}

console.log('Maths evaluator');
check('2 + 3 * 4 = 14 (order of operations)', evaluateMath('2+3*4') === 14);
check('(2 + 3) * 4 = 20 (brackets)', evaluateMath('(2+3)*4') === 20);
check('2 ^ 10 = 1024 (power)', evaluateMath('2^10') === 1024);
check('sqrt(144) = 12', evaluateMath('sqrt(144)') === 12);
check('10 / 4 = 2.5', evaluateMath('10/4') === 2.5);
check('division by zero throws', (() => {
  try { evaluateMath('1/0'); return false; } catch { return true; }
})());
check('arbitrary code is rejected', (() => {
  try { evaluateMath('process.exit(1)'); return false; } catch { return true; }
})());

console.log('Knowledge layer');
const brain = new NovaBrain();
check('capital of France is Paris',
  /Paris/.test(brain.reply('What is the capital of France?').text));
check('capital of Japan is Tokyo',
  /Tokyo/.test(brain.reply('capital of Japan').text));
check('greeting works',
  /Nova/.test(brain.reply('hello').text));
check('who are you is honest (no Gemini claim)',
  /tiny/i.test(brain.reply('who are you?').text) &&
  !/I am Gemini/i.test(brain.reply('who are you?').text));
check('what is gravity answered from knowledge',
  brain.reply('what is gravity?').source === 'knowledge');
check('percentage maths via chat',
  /36/.test(brain.reply('what is 15% of 240').text));
check('unit conversion 10 km in miles',
  /6\.21/.test(brain.reply('10 km in miles').text));
check('temperature conversion',
  /212/.test(brain.reply('100 celsius to fahrenheit').text));
check('joke works', brain.reply('tell me a joke').text.length > 10);
check('unknown question admits limits in sync reply (no hallucination)',
  /don.t know/i.test(brain.reply('Who won the football match yesterday?').text));

console.log('Conversation memory');
brain.reply('My name is Noam');
check('remembers the user name',
  /Noam/.test(brain.reply('What is my name?').text));
brain.reply('remember that my dog is Rex');
check('remembers a taught fact',
  /Rex/.test(brain.reply('what is my dog').text));

console.log('Neural language model');
const model = brain.model;
check('vocabulary built', model.vocabSize > 100, `vocab=${model.vocabSize}`);
check('parameter count is small but real',
  model.parameterCount > 5000 && model.parameterCount < 200000,
  `params=${model.parameterCount}`);
const lossBefore = model.trainEpoch();
const lossAfter = model.train(14);
check('training reduces loss', lossAfter < lossBefore,
  `${lossBefore.toFixed(3)} -> ${lossAfter.toFixed(3)}`);
const generated = model.generate('the little robot');
check('generation produces non-empty text',
  typeof generated === 'string' && generated.trim().length > 3,
  JSON.stringify(generated));
const story = brain.reply('write a story about the sea');
check('creative request uses neural network', story.source === 'neural');

console.log('Research-only network / no keys (source scan)');
const sources = ['brain.js', 'app.js', 'index.html', 'styles.css']
  .map((f) => readFileSync(join(here, f), 'utf8')).join('\n');
check('no XMLHttpRequest', !/XMLHttpRequest/.test(sources));
check('no WebSocket', !/WebSocket/.test(sources));
check('no API key patterns',
  !/(api[_-]?key\s*[:=]|apikey\s*[:=]|sk-[a-z0-9]|AIza|Bearer\s)/i.test(sources));
check('no Google/Bing scraping endpoints',
  !/(google\.com\/search|bing\.com\/search|customsearch)/i.test(sources));
const hosts = [...sources.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)]
  .map((m) => m[1].toLowerCase())
  .filter((h) => h !== 'www.w3.org');
const allowedHosts = new Set(['en.wikipedia.org', 'api.duckduckgo.com']);
check('only allowed research hosts in code',
  hosts.length > 0 && hosts.every((h) => allowedHosts.has(h)),
  `hosts=${[...new Set(hosts)].join(',')}`);

console.log('Standalone single file');
const standalonePath = join(here, 'nova-standalone.html');
check('nova-standalone.html exists', existsSync(standalonePath));
if (existsSync(standalonePath)) {
  const standalone = readFileSync(standalonePath, 'utf8');
  check('standalone is non-trivial size', statSync(standalonePath).size > 30000,
    `${statSync(standalonePath).size} bytes`);
  check('standalone inlines the brain', standalone.includes('TinyLanguageModel'));
  check('standalone inlines the CSS', standalone.includes('.composer'));
  check('standalone has no external script/style references',
    !/<script[^>]+src=/.test(standalone) && !/<link[^>]+stylesheet/.test(standalone));
  check('standalone contains research code',
    standalone.includes('api.duckduckgo.com') &&
    standalone.includes('en.wikipedia.org'));
  const sHosts = [...standalone.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)]
    .map((m) => m[1].toLowerCase())
    .filter((h) => h !== 'www.w3.org');
  check('standalone only talks to allowed research hosts',
    sHosts.every((h) => allowedHosts.has(h)),
    `hosts=${[...new Set(sHosts)].join(',')}`);
}


console.log('Web research (mocked fetch)');
function mockResponse(json) {
  return { ok: true, status: 200, json: async () => json };
}
check('research intent: "search for X"',
  parseResearchIntent('search for Marie Curie') === 'Marie Curie');
check('research intent: "google X"',
  parseResearchIntent('google black holes') === 'black holes');
check('research intent: "look up X"',
  parseResearchIntent('look up the Eiffel Tower') === 'Eiffel Tower');
check('no research intent in normal chat',
  parseResearchIntent('tell me a joke') === null);
check('cleanResearchQuery strips question words',
  cleanResearchQuery('Who was Marie Curie?') === 'Marie Curie');
check('escapeHtml neutralises markup in source titles',
  escapeHtml('<img src=x onerror="pwn">') ===
    '&lt;img src=x onerror=&quot;pwn&quot;&gt;');

const wikiFetch = async (url) => {
  if (url.includes('list=search')) {
    return mockResponse({ query: { search: [{ title: 'Marie Curie' }] } });
  }
  if (url.includes('/page/summary/')) {
    return mockResponse({
      type: 'standard',
      title: 'Marie Curie',
      extract: 'Marie Curie was a physicist and chemist. ' +
        'She pioneered research on radioactivity. ' +
        'She won two Nobel Prizes. A fourth sentence is trimmed away.',
      content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Marie_Curie' } }
    });
  }
  throw new Error('unexpected url ' + url);
};
const wikiResult = await research('Marie Curie', wikiFetch);
check('Wikipedia research returns shaped answer',
  !!wikiResult && /radioactivity/.test(wikiResult.answer) &&
  wikiResult.sourceName === 'Wikipedia');
check('Wikipedia research returns source link',
  wikiResult.sources[0].url === 'https://en.wikipedia.org/wiki/Marie_Curie' &&
  wikiResult.sources[0].title === 'Marie Curie');
check('extract is trimmed to ~3 sentences',
  !/fourth sentence/.test(wikiResult.answer));

const ddgFetch = async (url) => {
  if (url.includes('en.wikipedia.org')) {
    return mockResponse({ query: { search: [] } });
  }
  return mockResponse({
    Heading: 'Mount Everest',
    AbstractText: 'Mount Everest is the highest mountain on Earth.',
    AbstractURL: 'https://en.wikipedia.org/wiki/Mount_Everest'
  });
};
const ddgResult = await research('Mount Everest', ddgFetch);
check('DuckDuckGo fallback when Wikipedia has nothing',
  !!ddgResult && ddgResult.sourceName === 'DuckDuckGo' &&
  /highest mountain/.test(ddgResult.answer));

const deadFetch = async () => { throw new Error('network down'); };
check('network failure resolves to null (no throw)',
  (await research('anything', deadFetch)) === null);

let fetchCalls = 0;
const countingFetch = async (url) => { fetchCalls++; return wikiFetch(url); };
const researchBrain = new NovaBrain({ fetch: countingFetch });
const knownReply = await researchBrain.replyAsync('capital of France');
check('known question answered locally without fetch',
  /Paris/.test(knownReply.text) && fetchCalls === 0);
const unknownReply = await researchBrain.replyAsync('Who was Marie Curie?');
check('unknown factual question routes to research',
  unknownReply.source === 'research' &&
  /From Wikipedia/.test(unknownReply.text) && fetchCalls > 0);
check('first research answer carries privacy note',
  /your question was sent there/.test(unknownReply.text));
const explicitReply = await researchBrain.replyAsync('search for Marie Curie');
check('explicit research works even for known topics, note only once',
  explicitReply.source === 'research' &&
  !/your question was sent there/.test(explicitReply.text));

const offlineBrain = new NovaBrain({ fetch: deadFetch });
const offlineReply = await offlineBrain.replyAsync('search for Marie Curie');
check('explicit research offline gives graceful message',
  /couldn.t reach the web/i.test(offlineReply.text));
const offlineUnknown = await offlineBrain.replyAsync('Who was Marie Curie?');
check('unknown question offline admits limits honestly',
  /don.t know/i.test(offlineUnknown.text));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);

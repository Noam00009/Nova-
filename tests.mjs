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
  NovaBrain, FUN_FACTS, evaluateMath, research, parseResearchIntent,
  cleanResearchQuery, escapeHtml, isPlaceQuestion, parseFollowUp,
  isHebrewText, scoreResearchCandidate, shapeResearchAnswer,
  parseWeatherIntent, describeWeatherCode, weatherLookup
} = require(join(here, 'brain.js'));

let passed = 0;
let failed = 0;
function check(name, condition, detail = '') {
  if (condition) {
    passed++;
    console.log(`  PASS ${name}`);
  } else {
    failed++;
    console.log(`  FAIL ${name} ${detail}`);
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
const sources = ['brain.js', 'app.js', 'v2.js', 'voice.js', 'benchmark.js',
  'benchmark.html', 'index.html', 'styles.css']
  .map((f) => readFileSync(join(here, f), 'utf8')).join('\n');
check('no XMLHttpRequest', !/XMLHttpRequest/.test(sources));
check('no WebSocket', !/WebSocket/.test(sources));
check('no API key patterns',
  !/(api[_-]?key\s*[:=]|apikey\s*[:=]|\bsk-[a-z0-9]{8,}|AIza|Bearer\s+[A-Za-z0-9])/i.test(sources));
check('no Google/Bing scraping endpoints',
  !/(google\.com\/search|bing\.com\/search|customsearch)/i.test(sources));
const hosts = [...sources.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)]
  .map((m) => m[1].toLowerCase())
  .filter((h) => h !== 'www.w3.org');
const allowedHosts = new Set(['en.wikipedia.org', 'api.duckduckgo.com',
  'cdn.jsdelivr.net', 'huggingface.co', 'open-meteo.com',
  'geocoding-api.open-meteo.com', 'api.open-meteo.com']);
check('only allowed hosts in code (research + weather + model/library CDN)',
  hosts.length > 0 && hosts.every((h) => allowedHosts.has(h)),
  `hosts=${[...new Set(hosts)].join(',')}`);

console.log('No emojis anywhere in the shipped app');
const emojiPattern = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{FE0F}\u{200D}]/u;
const shippedFiles = ['index.html', 'benchmark.html', 'styles.css', 'app.js',
  'brain.js', 'v2.js', 'voice.js', 'benchmark.js', 'README.md',
  'nova-standalone.html'];
for (const file of shippedFiles) {
  const content = readFileSync(join(here, file), 'utf8');
  const found = content.match(emojiPattern);
  check(`no emojis in ${file}`, !found,
    found ? `found U+${found[0].codePointAt(0).toString(16).toUpperCase()}` : '');
}
check('UI icons are inline SVG, not an icon CDN',
  sources.includes('<svg') && !/font-awesome|lucide|material-icons/i.test(sources));

console.log('Warm Muse-inspired theme + living orb');
check('cream background and coral accent in CSS',
  sources.includes('--bg: #faf6f0') && sources.includes('#ff7a59'));
check('animated orb markup in header and benchmark',
  sources.includes('id="topOrb"') && sources.includes('id="benchOrb"') &&
  sources.includes('orb-ring') && sources.includes('orb-spark'));
check('orb has idle/thinking/speaking/downloading animation states',
  ['orb-morph', 'orb-breathe', 'orb-speak', 'orb-spark-spin',
   'data-orb="thinking"', 'data-orb="speaking"',
   'data-orb="downloading"'].every((s) => sources.includes(s)));
check('orb animation respects reduced motion',
  /prefers-reduced-motion[\s\S]*\.orb[\s\S]*animation: none/.test(sources));
check('app drives orb states (thinking/speaking/downloading/progress)',
  sources.includes("setOrb('thinking', true)") &&
  sources.includes("setOrb('speaking', speaking)") &&
  sources.includes("setOrb('downloading', true)") &&
  sources.includes('setOrbProgress'));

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
  check('standalone inlines the JARVIS-style voice',
    standalone.includes('NovaVoice') &&
    standalone.includes('JARVIS-style'));
  const sHosts = [...standalone.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)]
    .map((m) => m[1].toLowerCase())
    .filter((h) => h !== 'www.w3.org');
  check('standalone only talks to allowed hosts',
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
check('explicit research offline gives honest not-found message',
  offlineReply.source === 'research' &&
  /couldn.t find a good match/i.test(offlineReply.text) &&
  /won.t guess/i.test(offlineReply.text));
const offlineUnknown = await offlineBrain.replyAsync('Who was Marie Curie?');
check('unknown question offline admits limits honestly',
  offlineUnknown.source === 'research' &&
  /couldn.t find a good match/i.test(offlineUnknown.text));



console.log('Research quality: place preference, shaping, follow-ups');
// Mocked Wikipedia for Noam's real test: "Where is frankford" used to
// return the Frankford Yellow Jackets football team.
const frankfordPages = {
  'Frankford': { type: 'disambiguation', title: 'Frankford',
    extract: 'Frankford may refer to several places.' },
  'Frankford Yellow Jackets': { type: 'standard',
    title: 'Frankford Yellow Jackets',
    description: 'American professional football team, part of the NFL from 1924-1931',
    extract: 'The Frankford Yellow Jackets were a professional American ' +
      'football team, part of the National Football League from 1924 ' +
      'to 1931. The team played its home games in Frankford, ' +
      'Philadelphia. They won the NFL championship in 1926.',
    content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Frankford_Yellow_Jackets' } } },
  'Frankford, Philadelphia': { type: 'standard',
    title: 'Frankford, Philadelphia',
    description: 'Former Borough in Pennsylvania, United States',
    extract: 'Frankford is a neighborhood in the Northeast section of ' +
      'Philadelphia, about six miles northeast of Center City. Its ' +
      'borders are vaguely defined. The area grew around Frankford ' +
      'Creek and the old King\'s Highway, and it later became a busy ' +
      'shopping district with trolley lines, factories and row houses ' +
      'stretching for many blocks in every direction.',
    content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Frankford,_Philadelphia' } } },
  'Frankfurt': { type: 'standard', title: 'Frankfurt',
    description: 'Largest city in Hesse, Germany',
    extract: 'Frankfurt am Main, usually shortened to Frankfurt, is ' +
      'the most populous city in the German state of Hesse. It is a ' +
      'major financial centre on the river Main.',
    content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Frankfurt' } } }
};
const frankfordFetch = async (url) => {
  const decoded = decodeURIComponent(url);
  if (decoded.includes('list=search')) {
    if (/srsearch=frankfurt(&|$)/i.test(decoded)) {
      return mockResponse({ query: { search: [{ title: 'Frankfurt' }] } });
    }
    if (decoded.includes('~')) {
      return mockResponse({ query: { search: [
        { title: 'Frankfurt' }, { title: 'Frankford' }] } });
    }
    return mockResponse({ query: { search: [
      { title: 'Frankford' },
      { title: 'Frankford Yellow Jackets' },
      { title: 'Frankford, Philadelphia' }] } });
  }
  if (url.includes('/page/summary/')) {
    const title = decodeURIComponent(
      url.split('/page/summary/')[1]).replace(/_/g, ' ');
    if (frankfordPages[title]) return mockResponse(frankfordPages[title]);
    return { ok: false, status: 404, json: async () => ({}) };
  }
  throw new Error('unexpected url ' + url);
};
check('isPlaceQuestion detects "where is X"',
  isPlaceQuestion('Where is frankford') &&
  !isPlaceQuestion('Who was Marie Curie?'));
check('place candidate outscores football team for place question',
  scoreResearchCandidate('frankford', frankfordPages['Frankford, Philadelphia'], 2, true) >
  scoreResearchCandidate('frankford', frankfordPages['Frankford Yellow Jackets'], 1, true));
const frankfordResult = await research('Where is frankford', frankfordFetch);
check('where-is research picks the place, not the team',
  !!frankfordResult &&
  frankfordResult.sources[0].title === 'Frankford, Philadelphia' &&
  /neighborhood in the Northeast section of Philadelphia/.test(frankfordResult.answer) &&
  !/Yellow Jackets/.test(frankfordResult.answer.split('Did you mean')[0]));
check('place answer leads with location and stays short',
  frankfordResult.answer.startsWith('Frankford is a neighborhood') &&
  frankfordResult.answer.split('Did you mean')[0].trim().length <= 380);
check('close-spelling prominent place noted as alternative',
  /Did you mean Frankfurt/.test(frankfordResult.answer) &&
  frankfordResult.alternative.title === 'Frankfurt');
check('shapeResearchAnswer leads with location sentence',
  shapeResearchAnswer(
    'It was founded in 1682. Springfield is a city in Illinois. ' +
    'It is the state capital. Extra detail here. More detail.',
    { place: true }).startsWith('Springfield is a city in Illinois.'));
check('parseFollowUp recognises clarifications',
  parseFollowUp('The place').kind === 'place' &&
  parseFollowUp('the other one').kind === 'other' &&
  parseFollowUp('tell me more').kind === 'expand' &&
  parseFollowUp('hello') === null);

const frankfordBrain = new NovaBrain({ fetch: frankfordFetch });
const whereReply = await frankfordBrain.replyAsync('Where is frankford');
check('chat: where-is answer is the place with source',
  whereReply.source === 'research' &&
  /neighborhood/.test(whereReply.text) &&
  whereReply.sources[0].title === 'Frankford, Philadelphia');
const placeReply = await frankfordBrain.replyAsync('The place');
check('chat: "the place" follow-up re-researches, no word salad',
  placeReply.source === 'research' &&
  /neighborhood/.test(placeReply.text) &&
  !/Made from bread/.test(placeReply.text));
const otherReply = await frankfordBrain.replyAsync('the other one');
check('chat: "the other one" researches the Frankfurt alternative',
  otherReply.source === 'research' &&
  /Frankfurt/.test(otherReply.text) &&
  otherReply.sources[0].title === 'Frankfurt');
const moreReply = await frankfordBrain.replyAsync('tell me more');
check('chat: "tell me more" expands last topic via research',
  moreReply.source === 'research' && /More about/.test(moreReply.text));
const noContextBrain = new NovaBrain({ fetch: frankfordFetch });
const noContextReply = await noContextBrain.replyAsync('the place');
check('follow-up with no context asks for a topic, not neural',
  noContextReply.source === 'chat' &&
  /don.t have a topic/.test(noContextReply.text));

const guardBrain = new NovaBrain({ fetch: deadFetch });
const guardReply = await guardBrain.replyAsync('Where is Atlantis?');
check('factual unknown + research failure -> honest not-found',
  guardReply.source === 'research' &&
  /couldn.t find a good match/i.test(guardReply.text) &&
  /won.t guess/i.test(guardReply.text));
check('sync clarification never uses neural net',
  guardBrain.reply('the place').source === 'knowledge');
check('sync random fragment never uses neural net',
  guardBrain.reply('banana hammock quantum').source === 'knowledge' &&
  /don.t know/i.test(guardBrain.reply('banana hammock quantum').text));
check('explicit creative request still uses Classic neural net',
  guardBrain.reply('write a poem about rain').source === 'neural');
const guardCreative = await guardBrain.replyAsync('tell me a story about a cat');
check('async creative request still uses Classic when v2 not loaded',
  guardCreative.source === 'neural');

console.log('Nova v2 (mocked model — nothing downloaded)');
const V2 = require(join(here, 'v2.js'));
check('v2 model is Qwen2.5-0.5B Apache-2.0',
  V2.MODEL_NAME === 'Qwen2.5-0.5B-Instruct' &&
  V2.MODEL_LICENCE === 'Apache-2.0');
check('device plan: WebGPU+f16 -> q4f16',
  V2.planDevice({ webgpu: true, shaderF16: true, wasm: true }).dtype === 'q4f16');
check('device plan: WebGPU no f16 -> q8',
  V2.planDevice({ webgpu: true, shaderF16: false, wasm: true }).dtype === 'q8');
check('device plan: WASM fallback is supported but slow',
  V2.planDevice({ webgpu: false, wasm: true }).speed === 'slow');
check('device plan: nothing -> unsupported, Classic still works',
  V2.planDevice({ webgpu: false, wasm: false }).supported === false);
check('benchmark has 6 Trace tasks', V2.BENCHMARK_TASKS.length === 6);
check('sample transcript is a real lesson (600+ words, friction+homework)',
  V2.SAMPLE_TRANSCRIPT.split(/\s+/).length > 600 &&
  /friction/i.test(V2.SAMPLE_TRANSCRIPT) &&
  /homework/i.test(V2.SAMPLE_TRANSCRIPT));
const benchMsgs = V2.buildBenchmarkMessages(V2.BENCHMARK_TASKS[2]);
check('benchmark prompt embeds instruction + transcript, grounded',
  /exactly 5 flashcards/i.test(benchMsgs[1].content) &&
  benchMsgs[1].content.includes('circular motion') &&
  /only/i.test(benchMsgs[0].content));
const sampleCards = [1,2,3,4,5].map((i) =>
  `Q: Question ${i}?\nA: Answer ${i} about centripetal force.`).join('\n');
check('flashcard parser reads 5 Q/A cards',
  V2.parseFlashcards(sampleCards).length === 5);
check('flashcard checks pass on good output',
  V2.checkBenchmarkOutput('flashcards', sampleCards)
    .every((c) => c.pass));
check('flashcard checks fail on 2 cards',
  !V2.checkBenchmarkOutput('flashcards',
    'Q: One?\nA: Yes.\nQ: Two?\nA: No.').every((c) => c.pass));
const sampleQuiz = '1. What is centripetal acceleration?\n' +
  'Answer: v squared divided by r.\n' +
  '2. What provides the force for a turning car?\n' +
  'Answer: Friction between tyres and road.\n' +
  '3. What is the period?\nAnswer: Time for one revolution.';
check('quiz parser reads 3 questions + 3 answers',
  V2.parseQuiz(sampleQuiz).questionCount === 3 &&
  V2.parseQuiz(sampleQuiz).answerCount === 3);
check('quiz checks pass on good output',
  V2.checkBenchmarkOutput('quiz', sampleQuiz).every((c) => c.pass));
check('homework check catches invented page numbers',
  !V2.checkBenchmarkOutput('ask-homework',
    'Do questions 3, 4 and 5 on page 999 for Thursday.')
    .every((c) => c.pass));
check('homework check passes on the real homework',
  V2.checkBenchmarkOutput('ask-homework',
    'Questions 3, 4 and 5 on page 112, plus a paragraph about ' +
    'skidding on an icy road, for Thursday.').every((c) => c.pass));
check('friction check passes on grounded answer',
  V2.checkBenchmarkOutput('ask-friction',
    'Friction between the tyres and road provides the centripetal ' +
    'force for turning; on ice there is too little friction and ' +
    'the car slides.').every((c) => c.pass));
check('classic baseline quotes friction/homework, admits flashcards limit',
  /friction/i.test(V2.classicBaseline('ask-friction')) &&
  /page 112/.test(V2.classicBaseline('ask-homework')) &&
  /cannot/i.test(V2.classicBaseline('flashcards')));
const score = V2.scoreBenchmark([
  { taskId: 'flashcards', text: sampleCards },
  { taskId: 'quiz', text: sampleQuiz }
]);
check('scoreBenchmark totals checks', score.passed === score.total &&
  score.total > 0, JSON.stringify(score));

// Routing with a mocked v2 engine
let v2Calls = 0;
const mockV2 = {
  SYSTEM_PROMPT: V2.SYSTEM_PROMPT,
  loaded: false,
  isLoaded() { return this.loaded; },
  async generate(messages, opts) {
    v2Calls++;
    const text = 'Mock v2 answer about ' +
      messages[messages.length - 1].content;
    if (opts && opts.onToken) opts.onToken(text, text);
    return { text, tokens: 10, seconds: 0.1, tokensPerSecond: 100 };
  }
};
const v2Brain = new NovaBrain({ fetch: deadFetch, v2: mockV2 });
const classicChat = await v2Brain.replyAsync('hello there friend');
check('v2 not loaded -> Classic behaviour, v2 untouched',
  classicChat.source !== 'v2' && v2Calls === 0);
mockV2.loaded = true;
const v2Chat = await v2Brain.replyAsync('Explain photosynthesis simply');
check('unknown factual offline + v2 loaded -> v2 answers',
  v2Chat.source === 'v2' && v2Calls === 1);
const v2Creative = await v2Brain.replyAsync('Write a story about a cat');
check('creative request + v2 loaded -> v2, not tiny neural net',
  v2Creative.source === 'v2');
const v2Known = await v2Brain.replyAsync('capital of France');
check('known fact still instant Classic even with v2 loaded',
  /Paris/.test(v2Known.text) && v2Known.source === 'knowledge');
const v2Maths = await v2Brain.replyAsync('what is 15% of 240');
check('maths still exact Classic even with v2 loaded',
  /36/.test(v2Maths.text) && v2Maths.source === 'knowledge');
let streamed = '';
await v2Brain.replyAsync('Tell me about the moon please',
  { onToken: (piece, full) => { streamed = full; } });
check('v2 streaming callback receives tokens', /Mock v2/.test(streamed));
const brokenV2 = {
  SYSTEM_PROMPT: V2.SYSTEM_PROMPT,
  isLoaded: () => true,
  generate: async () => { throw new Error('gpu exploded'); }
};
const brokenBrain = new NovaBrain({ fetch: deadFetch, v2: brokenV2 });
const fallback = await brokenBrain.replyAsync('Write a poem about rain');
check('v2 failure falls back to Classic instead of crashing',
  !!fallback.text && fallback.source !== 'v2');

console.log('JARVIS-style voice (mocked speechSynthesis)');
const Voice = require(join(here, 'voice.js'));
const fakeVoices = [
  { name: 'Samantha', lang: 'en-US', localService: true },
  { name: 'Serena', lang: 'en-GB', localService: true },
  { name: 'Daniel', lang: 'en-GB', localService: true },
  { name: 'Google UK English Male', lang: 'en-GB', localService: false },
  { name: 'Amelie', lang: 'fr-FR', localService: true },
  { name: 'Microsoft Ryan Online (Natural) - English (United Kingdom)',
    lang: 'en-GB', localService: false }
];
check('voice scoring prefers en-GB male (Daniel) over en-GB female/US',
  Voice.pickVoice(fakeVoices.slice(0, 5)).name === 'Daniel');
check('enhanced/natural en-GB male can outrank plain Daniel',
  /Ryan/.test(Voice.pickVoice(fakeVoices).name));
check('en-GB beats en-US even for female voice',
  Voice.scoreVoice(fakeVoices[1]) > Voice.scoreVoice(fakeVoices[0]));
check('non-English voice scores below English',
  Voice.scoreVoice(fakeVoices[4]) < Voice.scoreVoice(fakeVoices[0]));
check('pickVoice handles empty list', Voice.pickVoice([]) === null);

check('cleanForSpeech strips emoji, markdown, labels and URLs',
  Voice.cleanForSpeech(
    'From Wikipedia: **Paris** is the capital of France. ' +
    'See https://en.wikipedia.org/wiki/Paris') ===
    'Paris is the capital of France. See');
check('cleanForSpeech strips headings, bullets and code',
  !/[#*`]/.test(Voice.cleanForSpeech(
    '# Title\n- one\n- two\nUse `code` here')));
check('cleanForSpeech expands percent and degrees',
  /15 percent/.test(Voice.cleanForSpeech('That is 15% of it')) &&
  /degrees Celsius/.test(Voice.cleanForSpeech('It is 20°C today')));
const longSpeech = Voice.cleanForSpeech(
  'This is a fairly long sentence about the history of the city. '.repeat(30));
check('cleanForSpeech caps length and notes details on screen',
  longSpeech.length <= Voice.MAX_SPEAK_CHARS + 40 &&
  /rest is on your screen/.test(longSpeech));

check('greeting by hour: morning/afternoon/evening',
  Voice.greetingForHour(8) === 'Good morning' &&
  Voice.greetingForHour(14) === 'Good afternoon' &&
  Voice.greetingForHour(21) === 'Good evening' &&
  Voice.greetingForHour(2) === 'Good evening');
check('preview line is JARVIS-style and time-aware',
  Voice.previewLine(new Date(2026, 11, 19, 9, 0)) ===
    'Good morning. Nova at your service. How may I assist you today?');
check('butlerWrap adds opener to short replies only',
  /^Certainly\. /.test(Voice.butlerWrap('Paris is the capital.', 0)) &&
  Voice.butlerWrap('x'.repeat(300), 0).length === 300 &&
  Voice.butlerWrap('Certainly. Already polite.', 1) ===
    'Certainly. Already polite.');

// Settings persistence with a fake localStorage
const fakeStorage = {
  data: {},
  getItem(k) { return this.data[k] ?? null; },
  setItem(k, v) { this.data[k] = v; }
};
check('voice settings default off',
  Voice.loadSettings(fakeStorage).voiceOn === false);
Voice.saveSettings(fakeStorage, { voiceOn: true, butler: true });
check('voice settings persist and reload',
  Voice.loadSettings(fakeStorage).voiceOn === true &&
  Voice.loadSettings(fakeStorage).butler === true);
check('corrupt settings fall back to defaults',
  Voice.loadSettings({ getItem: () => 'not json{' }).voiceOn === false);

// Controller with mocked synth + utterance
let spokenUtterances = [];
let cancelCalls = 0;
let speakingStates = [];
const mockSynth = {
  getVoices: () => fakeVoices.slice(0, 5),
  speak(u) { spokenUtterances.push(u); if (u.onstart) u.onstart(); },
  cancel() { cancelCalls++; },
  resume() {},
  addEventListener() {}
};
const voiceCtl = Voice.createVoiceController({
  synth: mockSynth,
  storage: fakeStorage,
  createUtterance: (text) => ({ text }),
  onState: (speaking) => speakingStates.push(speaking)
});
check('controller picks Daniel and reports voice name',
  voiceCtl.voiceName() === 'Daniel');
check('speakReply speaks when voice is on (persisted setting)',
  voiceCtl.speakReply('From Wikipedia: **Paris** is in France.') === true &&
  spokenUtterances.length === 1 &&
  !/From Wikipedia|\*\*/.test(spokenUtterances[0].text));
check('utterance uses butler rate/pitch and en-GB',
  spokenUtterances[0].rate === Voice.VOICE_RATE &&
  spokenUtterances[0].pitch === Voice.VOICE_PITCH &&
  spokenUtterances[0].lang === 'en-GB' &&
  spokenUtterances[0].voice.name === 'Daniel');
check('butler phrasing wraps spoken reply when enabled',
  /^(Certainly|Right away|Of course)\. /.test(spokenUtterances[0].text));
voiceCtl.setVoiceOn(false);
check('speakReply is silent when voice is off',
  voiceCtl.speakReply('Hello again') === false &&
  spokenUtterances.length === 1);
check('turning voice off stops speech (cancel called)',
  cancelCalls > 0);
check('preview speaks even when toggle is off',
  voiceCtl.preview() === true &&
  /Nova at your service/.test(spokenUtterances[1].text));
voiceCtl.stop();
check('stop clears speaking state',
  voiceCtl.isSpeaking() === false &&
  speakingStates[speakingStates.length - 1] === false);
const noSynthCtl = Voice.createVoiceController({
  synth: null, storage: null, createUtterance: (t) => ({ text: t })
});
check('unsupported browser: controller reports unsupported, no crash',
  noSynthCtl.supported() === false && noSynthCtl.speak('hi') === false);

check('recognition unsupported detection',
  Voice.recognitionSupported({}) === false &&
  Voice.recognitionSupported({ webkitSpeechRecognition: function () {} }) === true &&
  Voice.recognitionSupported({ SpeechRecognition: function () {} }) === true);


console.log('Actual-AI routing: conversation first, research last');
{
  const { conversationalReply, isFactualQuestion, isGeneralQuestion,
    isRelevantResearchResult } = require(join(here, 'brain.js'));
  let routeFetchCalls = 0;
  const routeFetch = async (url) => { routeFetchCalls++; return wikiFetch(url); };
  const routeBrain = new NovaBrain({ fetch: routeFetch });

  const whatsUp = await routeBrain.replyAsync("What's up");
  check('"What\'s up" is conversation, not Wikipedia (the screenshot bug)',
    whatsUp.source === 'chat' && !/Wikipedia|sketch/i.test(whatsUp.text) &&
    routeFetchCalls === 0, JSON.stringify(whatsUp));
  for (const phrase of ['hi', 'how are you?', 'thanks', 'bye', 'cool',
      'who are you?', 'what can you do?', 'how\'s it going',
      'what is your favourite colour', 'do you like football',
      'I am bored', 'you are smart']) {
    const before = routeFetchCalls;
    const r = await routeBrain.replyAsync(phrase);
    check(`smalltalk "${phrase}" -> chat, no fetch`,
      r.source === 'chat' && routeFetchCalls === before,
      JSON.stringify(r));
  }
  check('conversational variants rotate',
    conversationalReply("what's up", { counters: {} }).text !==
    (() => { const st = { counters: {} };
      conversationalReply("what's up", st);
      return conversationalReply("what's up", st).text; })());
  check('conversational reply uses known name',
    /Noam/.test(conversationalReply("what's up",
      { name: 'Noam', counters: {} }).text));

  const gravity = await routeBrain.replyAsync('Explain gravity simply');
  check('"explain gravity" -> knowledge/v2, never Wikipedia',
    gravity.source !== 'research' && routeFetchCalls === 0);
  const sky = await routeBrain.replyAsync('Why is the sky blue?');
  check('"why is the sky blue" -> known explanation, no fetch',
    /scatter/i.test(sky.text) && routeFetchCalls === 0);
  const advice = await routeBrain.replyAsync('Should I study tonight?');
  check('advice question without v2 -> honest chat, no research',
    advice.source === 'chat' && /real AI brain/.test(advice.text) && !/download Nova v2/i.test(advice.text) &&
    routeFetchCalls === 0);
  const coding = await routeBrain.replyAsync('Write code for a todo app');
  check('coding request without v2 -> honest chat, no research',
    coding.source === 'chat' && routeFetchCalls === 0);
  check('isFactualQuestion rejects chat/explain/advice',
    !isFactualQuestion("What's up?") &&
    !isFactualQuestion('Explain gravity?') &&
    !isFactualQuestion('Should I study?') &&
    !isFactualQuestion('How are you?'));
  check('isFactualQuestion accepts entity lookups',
    isFactualQuestion('Who was Nikola Tesla?') &&
    isFactualQuestion('Where is Frankfurt?') &&
    isFactualQuestion('capital of Bhutan') &&
    isFactualQuestion('When did World War 2 end?'));
  check('isGeneralQuestion catches explain/advice/coding',
    isGeneralQuestion('explain gravity') &&
    isGeneralQuestion('should I study') &&
    isGeneralQuestion('write code for a game'));

  const searched = await routeBrain.replyAsync('search for Marie Curie');
  check('"search for Marie Curie" still researches with sources',
    searched.source === 'research' && routeFetchCalls > 0);
  const teslaBrain = new NovaBrain({ fetch: wikiFetch });
  const tesla = await teslaBrain.replyAsync('Who was Marie Curie?');
  check('who-was entity lookup researches when v2 not loaded',
    tesla.source === 'research');

  // Junk relevance guard: SNL sketch must never answer "what's up"
  check('relevance guard discards SNL sketch for generic phrase',
    !isRelevantResearchResult("what's up", {
      title: 'What Up with That?',
      description: 'Recurring sketch on Saturday Night Live',
      extract: '"What Up with That?" is a recurring sketch on the NBC ' +
        'television series Saturday Night Live.' }));
  check('relevance guard keeps real entity result',
    isRelevantResearchResult('Marie Curie', {
      title: 'Marie Curie', description: 'Physicist and chemist',
      extract: 'Marie Curie was a physicist.' }));
  check('relevance guard discards unrelated title',
    !isRelevantResearchResult('quantum entanglement', {
      title: 'Banana bread', description: 'Type of bread',
      extract: 'Banana bread is a type of bread.' }));
  const junkFetch = async (url) => {
    if (url.includes('list=search')) {
      return mockResponse({ query: { search: [{ title: 'What Up with That?' }] } });
    }
    if (url.includes('/page/summary/')) {
      return mockResponse({ type: 'standard', title: 'What Up with That?',
        description: 'Recurring sketch on Saturday Night Live',
        extract: '"What Up with That?" is a recurring sketch on the NBC television series Saturday Night Live.',
        content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/What_Up_with_That%3F' } } });
    }
    return mockResponse({ Heading: '', AbstractText: '' });
  };
  check('research() returns null for junk-only results',
    (await research("what's up", junkFetch)) === null);

  // v2 loaded: general chat + explain go to v2, smalltalk stays instant
  let seenMessages = null;
  const histV2 = {
    SYSTEM_PROMPT: V2.SYSTEM_PROMPT,
    isLoaded: () => true,
    generate: async (messages) => {
      seenMessages = messages;
      return { text: 'v2 reply', tokens: 2, seconds: 0.1, tokensPerSecond: 20 };
    }
  };
  let histFetch = 0;
  const histBrain = new NovaBrain({
    fetch: async (u) => { histFetch++; return wikiFetch(u); }, v2: histV2 });
  await histBrain.replyAsync("What's up");
  check('smalltalk stays instant chat even with v2 loaded',
    histFetch === 0);
  const explainV2 = await histBrain.replyAsync('Explain quantum entanglement');
  check('explain question + v2 loaded -> v2, no Wikipedia',
    explainV2.source === 'v2' && histFetch === 0);
  await histBrain.replyAsync('And why does that matter?');
  check('v2 receives recent chat history as context',
    seenMessages.some((m) => /quantum entanglement/i.test(m.content)) &&
    seenMessages.some((m) => /what's up/i.test(m.content)) &&
    seenMessages[0].role === 'system');
  const longHistory = Array.from({ length: 30 }, (_, i) =>
    ({ role: i % 2 ? 'assistant' : 'user', content: 'turn ' + i }));
  const built = V2.chatMessages(longHistory, 'latest');
  check('chatMessages keeps last 8 turns (16 messages) + system + user',
    built.length === 18 && built[1].content === 'turn 14' &&
    built[built.length - 1].content === 'latest');
  check('system prompt: friendly, honest, not Gemini/Muse/human',
    /not Gemini/i.test(V2.SYSTEM_PROMPT) &&
    /not human/i.test(V2.SYSTEM_PROMPT) &&
    /concise/i.test(V2.SYSTEM_PROMPT));

  // Model choice: smaller SmolLM on mobile, Qwen on desktop
  const mobilePlan = V2.planDevice(
    { webgpu: true, shaderF16: true, wasm: true, mobile: true });
  const desktopPlan = V2.planDevice(
    { webgpu: true, shaderF16: true, wasm: true, mobile: false });
  check('mobile plan uses tiny SmolLM2-135M q4f16 (~115 MB)',
    mobilePlan.modelId === 'HuggingFaceTB/SmolLM2-135M-Instruct' &&
    mobilePlan.dtype === 'q4f16' && mobilePlan.downloadMB === 115);
  check('desktop plan keeps Qwen2.5-0.5B q4f16 (~495 MB)',
    desktopPlan.modelId === 'onnx-community/Qwen2.5-0.5B-Instruct' &&
    desktopPlan.downloadMB === 495);
  check('mobile WASM plan uses q8 SmolLM2-135M (~134 MB)',
    V2.planDevice({ wasm: true, mobile: true }).downloadMB === 134);
  check('system prompt names the loaded model',
    /SmolLM2-135M/.test(V2.systemPromptFor(mobilePlan.modelName)));

  // iOS plan: tiny model, safest backend, memory caps — even with WebGPU
  const iosPlan = V2.planDevice(
    { webgpu: true, shaderF16: true, wasm: true, mobile: true, ios: true });
  check('iOS plan: SmolLM2-135M, single-thread WASM q8, never WebGPU',
    iosPlan.modelId === 'HuggingFaceTB/SmolLM2-135M-Instruct' &&
    iosPlan.device === 'wasm' && iosPlan.dtype === 'q8' &&
    iosPlan.wasmThreads === 1 && iosPlan.downloadMB === 134);
  check('iOS plan caps generation (160) and history (8 messages)',
    iosPlan.maxNewTokens === 160 && iosPlan.historyMessages === 8);
  check('desktop plan keeps 320-token cap and 16 history messages',
    desktopPlan.maxNewTokens === 320 &&
    desktopPlan.historyMessages === 16);
  check('iOS without WASM is unsupported, not a crash',
    V2.planDevice({ ios: true, mobile: true, wasm: false })
      .supported === false);

  // Crash-loop guard: marker lifecycle with mocked storage
  const crashStorage = {
    data: {},
    getItem(k) { return this.data[k] ?? null; },
    setItem(k, v) { this.data[k] = v; },
    removeItem(k) { delete this.data[k]; }
  };
  check('boot with no marker: no crash recorded, auto-load allowed',
    V2.checkCrashMarker(crashStorage) === false &&
    V2.shouldAutoLoad(crashStorage) === true);
  V2.beginLoadAttempt(crashStorage, 1234567890);
  check('load marker written with timestamp before loading',
    V2.readLoadMarker(crashStorage).startedAt === 1234567890);
  // Simulate OOM kill: tab dies, marker remains, next boot checks.
  check('boot with stale marker: crash detected, no auto-load again',
    V2.checkCrashMarker(crashStorage) === true &&
    V2.autoLoadState(crashStorage) === 'failed' &&
    V2.shouldAutoLoad(crashStorage) === false &&
    V2.readLoadMarker(crashStorage) === null);
  check('crash check is one-shot (next boot is clean, still failed pref)',
    V2.checkCrashMarker(crashStorage) === false &&
    V2.autoLoadState(crashStorage) === 'failed');
  // Success path clears the marker.
  V2.beginLoadAttempt(crashStorage);
  V2.clearLoadAttempt(crashStorage);
  check('successful/handled load clears marker: no false crash',
    V2.checkCrashMarker(crashStorage) === false);
  check('crash guard survives broken storage',
    V2.checkCrashMarker(null) === false &&
    V2.checkCrashMarker({ getItem() { throw new Error('x'); } }) === false);

  // Generation cap enforced even if caller asks for more (benchmark 420)
  let seenGenOpts = null;
  V2._setGeneratorForTests(async (messages, opts) => {
    seenGenOpts = opts;
    return [{ generated_text: [...messages,
      { role: 'assistant', content: 'ok' }] }];
  });
  // No plan set in test hook -> uncapped default; set plan via load path
  // is browser-only, so assert the cap logic through plan + source.
  const v2Src = readFileSync(join(here, 'v2.js'), 'utf8');
  check('generate() caps max_new_tokens by plan (phone memory)',
    v2Src.includes('Math.min(maxNew, cap)') &&
    v2Src.includes('plan.wasmThreads') &&
    v2Src.includes('numThreads'));
  check('crash marker wired into load/cancel paths',
    v2Src.includes('beginLoadAttempt(store)') &&
    (v2Src.match(/clearLoadAttempt/g) || []).length >= 4);
  V2._setGeneratorForTests(null);

  // De-canned Classic: facts bank rotation, no repeats, no nagging
  const factBrain = new NovaBrain({ fetch: async () => { throw new Error('no'); } });
  const seenFacts = new Set();
  let factRepeat = false;
  for (let i = 0; i < 12; i++) {
    const r = await factBrain.replyAsync(
      i === 0 ? 'What can you tell me' : 'tell me something');
    if (seenFacts.has(r.text)) factRepeat = true;
    seenFacts.add(r.text);
  }
  check('facts bank: 12 asks, no repeated fact', !factRepeat &&
    seenFacts.size === 12);
  check('facts bank is large', FUN_FACTS.length >= 24);
  const howBrain = new NovaBrain({});
  const howReplies = [];
  for (let i = 0; i < 5; i++) {
    howReplies.push((await howBrain.replyAsync('How are you')).text);
  }
  check('how-are-you replies vary, never same twice in a row',
    new Set(howReplies).size >= 4 &&
    howReplies.every((t, i) => i === 0 || t !== howReplies[i - 1]));
  const brainSrc = readFileSync(join(here, 'brain.js'), 'utf8');
  check('Classic replies no longer nag to download Nova v2',
    !/download Nova v2/i.test(brainSrc));

  // Auto-load preference with mocked storage
  const fakeStorage = {
    data: {},
    getItem(k) { return this.data[k] ?? null; },
    setItem(k, v) { this.data[k] = v; }
  };
  check('auto-load ON by default (fresh user, no button hunt)',
    V2.shouldAutoLoad(fakeStorage) === true &&
    V2.autoLoadState(fakeStorage) === null);
  V2.setAutoLoadPreference(fakeStorage, true);
  check('auto-load remembered after download',
    V2.shouldAutoLoad(fakeStorage) === true);
  V2.setAutoLoadPreference(fakeStorage, false);
  check('turning v2 off / cancelling stops auto-load (opt-out)',
    V2.shouldAutoLoad(fakeStorage) === false &&
    V2.autoLoadState(fakeStorage) === 'off');
  V2.recordLoadFailure(fakeStorage);
  check('failed load recorded: no retry-loop on next visit',
    V2.shouldAutoLoad(fakeStorage) === false &&
    V2.autoLoadState(fakeStorage) === 'failed');
  V2.setAutoLoadPreference(fakeStorage, true);
  check('manual successful load re-enables auto-load after failure',
    V2.shouldAutoLoad(fakeStorage) === true);
  check('auto-load survives broken storage (defaults on, no crash)',
    V2.shouldAutoLoad(null) === true &&
    V2.shouldAutoLoad({ getItem() { throw new Error('x'); } }) === true &&
    V2.autoLoadState(null) === null);

  // First-run card + mode pill present in shipped UI
  const indexHtml = readFileSync(join(here, 'index.html'), 'utf8');
  const appJs = readFileSync(join(here, 'app.js'), 'utf8');
  check('first-run real-brain card says it loads by itself',
    appJs.includes('brain-card') &&
    appJs.includes('Nova’s real AI brain') &&
    appJs.includes('v2HeroBtn') &&
    appJs.includes('loading by') &&
    appJs.includes('135 MB'));
  check('header mode pill shows Classic vs v2 loaded',
    indexHtml.includes('id="modePill"') &&
    appJs.includes('Nova v2 loaded') &&
    appJs.includes('Classic mode'));
  check('auto-load wired on page open (fresh + return visits)',
    appJs.includes('autoLoadState') && appJs.includes('loadV2(true)') &&
    appJs.includes('recordLoadFailure') &&
    appJs.includes('v2StripCancel'));
  check('crash guard checked at boot in app + benchmark',
    appJs.includes('checkCrashMarker(bootStorage())') &&
    appJs.includes('too heavy for this browser') &&
    readFileSync(join(here, 'benchmark.js'), 'utf8')
      .includes('checkCrashMarker(storage())'));
  check('auto-load is gentle: idle + visible tab only',
    appJs.includes('requestIdleCallback') &&
    appJs.includes('visibilityState'));
  check('Classic training deferred on mobile (no simultaneous load)',
    appJs.includes('startClassicTraining') &&
    appJs.includes('isMobileDevice'));
  check('slim progress strip with cancel in header area',
    indexHtml.includes('id="v2Strip"') &&
    indexHtml.includes('id="v2StripBar"') &&
    indexHtml.includes('id="v2StripCancel"'));
}

console.log('Search routing + v2 gibberish guard (screenshot regression)');
{
  // Polite/explicit search variants extract a clean query.
  check('"Can you search trace v4 app" -> "trace v4 app"',
    parseResearchIntent('Can you search trace v4 app') === 'trace v4 app');
  check('"could you look up Marie Curie" -> query',
    parseResearchIntent('could you look up Marie Curie') === 'Marie Curie');
  check('"find information about black holes" -> query',
    parseResearchIntent('find information about black holes') ===
      'black holes');
  check('"please google the Eiffel Tower" -> query',
    parseResearchIntent('please google the Eiffel Tower') ===
      'Eiffel Tower');
  check('"look Marie Curie up" -> query',
    parseResearchIntent('look Marie Curie up') === 'Marie Curie');
  check('cleanResearchQuery strips polite search prefix',
    cleanResearchQuery('Can you search for trace v4 app?') ===
      'trace v4 app');
  check('normal chat is not a search intent',
    parseResearchIntent("What's up") === null &&
    parseResearchIntent('explain gravity') === null);

  // Explicit search with v2 LOADED still researches; v2 never called.
  // Fetch returns only irrelevant Wikipedia hits (like the real
  // "trace v4 app" search: DeepSeek/Telegram/HTTP) + empty DDG.
  let searchV2Calls = 0;
  const gibberishV2 = {
    SYSTEM_PROMPT: V2.SYSTEM_PROMPT,
    systemPromptFor: V2.systemPromptFor,
    isCoherentReply: V2.isCoherentReply,
    getPlan: () => ({ mobile: true, ios: true,
      modelName: 'SmolLM2-135M-Instruct', historyMessages: 8 }),
    isLoaded: () => true,
    generate: async () => {
      searchV2Calls++;
      return { text: "I'm running 4479, I'm so ready for a chat. " +
        "You're my assistant, and I'm here to help you.",
        tokens: 20, seconds: 0.1, tokensPerSecond: 200 };
    }
  };
  const irrelevantFetch = async (url) => {
    if (url.includes('list=search')) {
      return mockResponse({ query: { search: [
        { title: 'DeepSeek (AI)' }, { title: 'Telegram (software)' },
        { title: 'HTTP' }] } });
    }
    if (url.includes('/page/summary/')) {
      return mockResponse({ type: 'standard', title: 'DeepSeek (AI)',
        description: 'AI company',
        extract: 'DeepSeek released V4 in 2026.',
        content_urls: { desktop: {
          page: 'https://en.wikipedia.org/wiki/DeepSeek_(AI)' } } });
    }
    return mockResponse({ Heading: '', AbstractText: '' });
  };
  const searchBrain = new NovaBrain(
    { fetch: irrelevantFetch, v2: gibberishV2 });
  const traceReply = await searchBrain.replyAsync(
    'Can you search trace v4 app');
  check('explicit search + v2 loaded -> research, v2 NOT called',
    searchV2Calls === 0 && traceReply.source === 'research',
    JSON.stringify(traceReply));
  check('not-found answer is honest, no gibberish shown',
    /couldn.t find a good match/i.test(traceReply.text) &&
    /trace v4 app/.test(traceReply.text) &&
    !/4479|my assistant/.test(traceReply.text));
  const factualBrain = new NovaBrain(
    { fetch: irrelevantFetch, v2: gibberishV2 });
  const factualReply = await factualBrain.replyAsync(
    'Who was Zxqwv Unexistium?');
  check('factual lookup not-found -> honest, v2 not handed the query',
    factualReply.source === 'research' && searchV2Calls === 0 &&
    /couldn.t find/i.test(factualReply.text));

  // Phone prompt is drastically shorter than desktop prompt.
  const phonePrompt = V2.systemPromptFor('SmolLM2-135M-Instruct');
  check('phone system prompt is short and names the model',
    phonePrompt.length < 220 &&
    /SmolLM2-135M/.test(phonePrompt) &&
    /never invent facts/i.test(phonePrompt),
    phonePrompt);
  check('desktop system prompt stays detailed',
    V2.systemPromptFor('Qwen2.5-0.5B-Instruct').length > 300);

  // Sampling: phones clamped even if creativity slider is wild.
  const phoneParams = V2.generationParams({ mobile: true }, 1.2);
  check('phone sampling clamped: temp<=0.65, top_p 0.85, rep penalty',
    phoneParams.temperature <= 0.65 && phoneParams.top_p === 0.85 &&
    phoneParams.repetition_penalty >= 1.1 &&
    phoneParams.top_k === 40);
  const desktopParams = V2.generationParams({ mobile: false }, 0.7);
  check('desktop sampling: temp 0.7, top_p 0.9, rep penalty',
    desktopParams.temperature === 0.7 &&
    desktopParams.top_p === 0.9 &&
    desktopParams.repetition_penalty >= 1.1);

  // Sanity guard: screenshot gibberish rejected, normal replies pass.
  check('guard rejects screenshot gibberish',
    !V2.isCoherentReply(
      "I'm running 4479, I'm so ready for a chat. You're my " +
      "assistant, and I'm here to help you with whatever you have " +
      "to say or do.", 'Can you search trace v4 app'));
  check('guard rejects role confusion and leaked tokens',
    !V2.isCoherentReply('You are my assistant, tell me your problem.',
      'hi') &&
    !V2.isCoherentReply('<|im_start|>assistant\nHello there friend.',
      'hi') &&
    !V2.isCoherentReply('assistant: Hello there, how can I help?',
      'hi'));
  check('guard rejects repetition loops',
    !V2.isCoherentReply(
      'The cat sat. The cat sat. The cat sat. The cat sat.', 'story'));
  check('guard accepts normal, short and creative replies',
    V2.isCoherentReply(
      'Gravity is the force that pulls objects toward each other.',
      'explain gravity') &&
    V2.isCoherentReply('Yes.', 'is the sky blue?') &&
    V2.isCoherentReply(
      'Once there was a small boat that sailed across the sea ' +
      'toward a lighthouse made of moonlight and shells.',
      'write a story'));

  // Retry: first reply gibberish, cooler retry coherent -> shown.
  let retryCalls = 0;
  const retryTemps = [];
  const retryV2 = {
    systemPromptFor: V2.systemPromptFor,
    isCoherentReply: V2.isCoherentReply,
    getPlan: () => ({ mobile: true, ios: true,
      modelName: 'SmolLM2-135M-Instruct', historyMessages: 8 }),
    isLoaded: () => true,
    generate: async (messages, opts) => {
      retryCalls++;
      retryTemps.push(opts && opts.temperature);
      return { text: retryCalls === 1
        ? "I'm running 4479. You're my assistant."
        : 'Photosynthesis is how plants turn sunlight, water and ' +
          'air into food and oxygen.',
        tokens: 10, seconds: 0.1, tokensPerSecond: 100 };
    }
  };
  const retryBrain = new NovaBrain({ fetch: deadFetch, v2: retryV2 });
  const retryReply = await retryBrain.replyAsync(
    'Explain photosynthesis simply');
  check('gibberish triggers one cooler retry, coherent answer shown',
    retryReply.source === 'v2' &&
    /Photosynthesis/.test(retryReply.text) &&
    retryCalls === 2 && retryTemps[1] === 0.25);

  // Still gibberish after retry -> honest Classic fallback, no salad.
  const alwaysBadV2 = {
    systemPromptFor: V2.systemPromptFor,
    isCoherentReply: V2.isCoherentReply,
    getPlan: () => ({ mobile: true, ios: true,
      modelName: 'SmolLM2-135M-Instruct', historyMessages: 8 }),
    isLoaded: () => true,
    generate: async () => ({ text: "I'm running 4479. " +
      "You're my assistant, tell me your problem.",
      tokens: 10, seconds: 0.1, tokensPerSecond: 100 })
  };
  const badBrain = new NovaBrain({ fetch: deadFetch, v2: alwaysBadV2 });
  const badReply = await badBrain.replyAsync(
    'Explain quantum entanglement');
  check('persistent gibberish -> honest fallback, never shown',
    badReply.source !== 'v2' && !/4479/.test(badReply.text) &&
    badReply.text.length > 10);
}

console.log('English-only by design (Hebrew out of scope)');
{
  const hebrewQ = 'מה שלומך היום?';
  check('Hebrew script is detected, English is not',
    isHebrewText(hebrewQ) && isHebrewText('שלום, מה קורה?') &&
    !isHebrewText('How are you today?') &&
    !isHebrewText('What is Hebrew?'));
  const syncReply = new NovaBrain().reply(hebrewQ);
  check('Hebrew input gets a polite English-only note (sync)',
    /English only by design/.test(syncReply.text) &&
    /ask me in English/i.test(syncReply.text) &&
    !/[\u0590-\u05FF]/.test(syncReply.text));
  check('English question about Hebrew still answered in English',
    /Semitic language/.test(
      new NovaBrain().reply('what is hebrew?').text));

  let hebrewFetchCalls = 0;
  let hebrewV2Calls = 0;
  const hebrewBrain = new NovaBrain({
    fetch: async () => { hebrewFetchCalls++; throw new Error('offline'); },
    v2: {
      isLoaded: () => true,
      generate: async () => {
        hebrewV2Calls++;
        return { text: 'broken hebrew guess', tokens: 1, seconds: 0.1 };
      }
    }
  });
  const asyncReply = await hebrewBrain.replyAsync(hebrewQ);
  check('Hebrew input never researches or calls v2 (async)',
    /English only by design/.test(asyncReply.text) &&
    hebrewFetchCalls === 0 && hebrewV2Calls === 0);

  check('both v2 system prompts require English replies',
    /Always reply in English/.test(
      V2.systemPromptFor('SmolLM2-135M-Instruct')) &&
    /Always reply in English/.test(
      V2.systemPromptFor('Qwen2.5-0.5B-Instruct')) &&
    /English-only by design/.test(
      V2.systemPromptFor('Qwen2.5-0.5B-Instruct')));

  const benchHtml = readFileSync(join(here, 'benchmark.html'), 'utf8');
  const readme = readFileSync(join(here, 'README.md'), 'utf8');
  check('benchmark rubric is English-only, Hebrew out of scope',
    /English-only/.test(benchHtml) &&
    /Hebrew is out of scope/.test(benchHtml) &&
    /accuracy, completeness and format in English/.test(benchHtml) &&
    !/in English <em>and<\/em> Hebrew/.test(benchHtml) &&
    !/repeat with a\s+Hebrew lesson/.test(benchHtml));
  check('README replacement rule is English-only',
    /Gemini comparison protocol \(English-only\)/.test(readme) &&
    /Hebrew is out of scope/.test(readme) &&
    /accuracy, completeness\s+and format in English/.test(readme) &&
    !/Hebrew is much/.test(readme));
  const indexHtml = readFileSync(join(here, 'index.html'), 'utf8');
  check('UI copy says English-only by design, no Hebrew-weak caveat',
    /English-only by design/.test(indexHtml) &&
    !/Hebrew is much weaker/.test(indexHtml + readme));
}


console.log('Real weather via Open-Meteo (mocked fetch)');
{
  // Intent parsing variants.
  const w1 = parseWeatherIntent("What's the weather in Israel today");
  check('weather intent: Israel today',
    w1 && w1.place === 'Israel' && w1.when === 'today' && !w1.rain);
  const w2 = parseWeatherIntent('will it rain in Haifa tomorrow');
  check('weather intent: rain tomorrow in Haifa',
    w2 && w2.place === 'Haifa' && w2.when === 'tomorrow' && w2.rain);
  const w3 = parseWeatherIntent('temperature in London');
  check('weather intent: temperature in London',
    w3 && w3.place === 'London' && w3.when === 'today');
  const w4 = parseWeatherIntent('forecast for Paris');
  check('weather intent: forecast for Paris is the week',
    w4 && w4.place === 'Paris' && w4.when === 'week');
  const w5 = parseWeatherIntent("what's the weather");
  check('weather intent: no place asks which city',
    w5 && w5.place === null);
  check('weather definition is not live weather',
    parseWeatherIntent('what is weather') === null &&
    parseWeatherIntent('explain gravity') === null);
  check('WMO codes map to plain English',
    describeWeatherCode(0) === 'clear sky' &&
    describeWeatherCode(3) === 'overcast' &&
    describeWeatherCode(61) === 'light rain' &&
    describeWeatherCode(95) === 'thunderstorms');

  // Mocked Open-Meteo: geocoding + forecast per city.
  const geoData = {
    Jerusalem: { name: 'Jerusalem', country: 'Israel',
      latitude: 31.769, longitude: 35.216, population: 971800 },
    'Tel Aviv': { name: 'Tel Aviv', country: 'Israel',
      latitude: 32.081, longitude: 34.781, population: 432892 },
    Haifa: { name: 'Haifa', country: 'Israel',
      latitude: 32.813, longitude: 34.999, population: 285316 },
    Paris: { name: 'Paris', country: 'France',
      latitude: 48.857, longitude: 2.352, population: 2138551 }
  };
  const fcData = {
    '31.769': { current: { temperature_2m: 10.6, weather_code: 1,
        wind_speed_10m: 13 },
      daily: { time: ['2026-12-19', '2026-12-20', '2026-12-21',
          '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25'],
        temperature_2m_max: [10.8, 12, 12.7, 15, 16.5, 20.4, 21.9],
        temperature_2m_min: [4.3, 6.2, 6.2, 7.6, 10.9, 14, 14.9],
        precipitation_probability_max: [0, 0, 10, 20, 0, 0, 0],
        weather_code: [3, 3, 2, 1, 0, 0, 1] } },
    '32.081': { current: { temperature_2m: 18.2, weather_code: 2,
        wind_speed_10m: 3.7 },
      daily: { time: ['2026-12-19', '2026-12-20'],
        temperature_2m_max: [18.8, 19.1],
        temperature_2m_min: [6.4, 5.1],
        precipitation_probability_max: [0, 0],
        weather_code: [3, 3] } },
    '32.813': { current: { temperature_2m: 16.1, weather_code: 2,
        wind_speed_10m: 14 },
      daily: { time: ['2026-12-19', '2026-12-20'],
        temperature_2m_max: [16.4, 17],
        temperature_2m_min: [7.2, 6],
        precipitation_probability_max: [5, 80],
        weather_code: [2, 61] } },
    '48.857': { current: { temperature_2m: 12.1, weather_code: 80,
        wind_speed_10m: 18 },
      daily: { time: ['2026-12-19', '2026-12-20'],
        temperature_2m_max: [12.4, 11],
        temperature_2m_min: [8.1, 7],
        precipitation_probability_max: [100, 60],
        weather_code: [80, 61] } }
  };
  const weatherFetch = async (url) => {
    const u = String(url);
    if (u.includes('geocoding-api.open-meteo.com')) {
      const name = decodeURIComponent(
        (u.match(/[?&]name=([^&]+)/) || [])[1] || '');
      const hit = geoData[name];
      return mockResponse(hit ? { results: [hit] } : {});
    }
    if (u.includes('api.open-meteo.com')) {
      const lat = (u.match(/[?&]latitude=([^&]+)/) || [])[1];
      const hit = fcData[lat];
      if (!hit) throw new Error('no forecast mock for ' + lat);
      return mockResponse(hit);
    }
    throw new Error('unexpected weather fetch: ' + u);
  };

  const israel = await weatherLookup(
    { place: 'Israel', when: 'today', rain: false }, weatherFetch);
  check('Israel today: three cities, real-shaped answer, source chip',
    israel.source === 'weather' &&
    /three cities/.test(israel.text) &&
    /In Jerusalem, Israel today: 11°C and mainly clear, high 11°C, low 4°C, wind 13 km\/h, rain chance 0%\./.test(israel.text) &&
    /In Tel Aviv, Israel today: 18°C and partly cloudy/.test(israel.text) &&
    /In Haifa, Israel today: 16°C/.test(israel.text) &&
    israel.sources[0].title === 'Open-Meteo' &&
    israel.sources[0].url === 'https://open-meteo.com/',
    israel.text);

  const tomorrow = await weatherLookup(
    { place: 'Haifa', when: 'tomorrow', rain: true }, weatherFetch);
  check('rain tomorrow: likely, with chance and conditions',
    /Rain is likely in Haifa tomorrow \(80% chance\)/.test(tomorrow.text) &&
    /light rain, high 17°C, low 6°C/.test(tomorrow.text),
    tomorrow.text);

  const france = await weatherLookup(
    { place: 'France', when: 'today', rain: false }, weatherFetch);
  check('country query uses capital and says so',
    /Showing Paris, the capital of France/.test(france.text) &&
    /In Paris, France today: 12°C and light rain showers/.test(france.text),
    france.text);

  const week = await weatherLookup(
    { place: 'Jerusalem', when: 'week', rain: false }, weatherFetch);
  check('week forecast lists days with high/low/rain chance',
    /Forecast for Jerusalem, Israel this week:/.test(week.text) &&
    /Sat: overcast, high 11°C, low 4°C, rain chance 0%/.test(week.text) &&
    /Thu: clear sky, high 20°C/.test(week.text),
    week.text);

  const unknown = await weatherLookup(
    { place: 'Zzzqqqville', when: 'today', rain: false }, weatherFetch);
  check('unknown place: honest not-found, no invented weather',
    /couldn't find a place called "Zzzqqqville"/.test(unknown.text) &&
    /won't guess/.test(unknown.text));

  const dead = await weatherLookup(
    { place: 'Jerusalem', when: 'today', rain: false },
    async () => { throw new Error('offline'); });
  check('network failure: honest, never invented',
    /couldn't reach the weather service/.test(dead.text) &&
    /won't make it up/.test(dead.text));

  // Routing: weather never reaches v2, even when v2 is loaded.
  let weatherV2Calls = 0;
  const weatherBrain = new NovaBrain({
    fetch: weatherFetch,
    v2: {
      isLoaded: () => true,
      generate: async () => {
        weatherV2Calls++;
        return { text: 'we were all born in Israel 6 years ago',
          tokens: 1, seconds: 0.1 };
      }
    }
  });
  const routed = await weatherBrain.replyAsync(
    "What's the weather in Israel today");
  check('weather routing beats v2 (screenshot regression)',
    routed.source === 'weather' && weatherV2Calls === 0 &&
    /Jerusalem/.test(routed.text) && !/born in Israel/.test(routed.text));
  const noPlace = await new NovaBrain({ fetch: weatherFetch })
    .replyAsync("what's the weather");
  check('weather with no place asks which city',
    /Which city/.test(noPlace.text) && noPlace.source === 'weather');
  const homeBrain = new NovaBrain({ fetch: weatherFetch });
  homeBrain.reply('I live in Haifa');
  const homeWeather = await homeBrain.replyAsync("what's the weather");
  check('remembered home place is used for weather',
    /In Haifa, Israel today/.test(homeWeather.text), homeWeather.text);
  const lastPlace = await weatherBrain.replyAsync(
    'will it rain tomorrow');
  check('last weather place is reused',
    /Jerusalem|Tel Aviv|Haifa|Israel/.test(lastPlace.text) &&
    lastPlace.source === 'weather', lastPlace.text);

  // Sanity guard: the exact screenshot ramble is rejected.
  const screenshotRamble =
    "That's another question that needs doing because we don't have " +
    'our own weather systems yet but then again we were all born in ' +
    'Israel 6 years ago instead of yesterday, so if someone doesn\'t ' +
    'ask what the weather is going on ... well let me see, if we ' +
    'asked last night why did he get sick at the beach... maybe ' +
    'next week I\'ll find out whether his illness was due to an ' +
    'allergy or something else entirely.... And yes, it does look ' +
    'like rain tomorrow... kinda reminds us of when one day ' +
    'suddenly everything goes white. So even though it may sound ' +
    'crazy, it actually happened—but since we didn\'t ask the AI ' +
    'the correct answer, it would never know.';
  const V2mod = require(join(here, 'v2.js'));
  check('guard rejects weather screenshot ramble',
    !V2mod.isCoherentReply(screenshotRamble,
      "What's the weather in Israel today"));
  check('guard still accepts a long creative reply when asked',
    V2mod.isCoherentReply(
      ('Mira untied the little boat before dawn and pushed away ' +
      'from the wooden pier while gulls circled overhead crying ' +
      'softly. Salt spray stung her cheeks as canvas filled with ' +
      'a steady northern breeze carrying smells of pine, tar and ' +
      'distant rain. She steered between black rocks, watched ' +
      'silver fish leap beside the hull, and laughed when a seal ' +
      'surfaced near the stern. By noon the lighthouse stood tall ' +
      'ahead, its lamp dark, gulls nesting along iron railings. ' +
      'Mira ate bread and plums, drank cold water, checked the ' +
      'compass, then trimmed the sail for the long reach home. ' +
      'Clouds gathered purple over the hills, thunder muttered far ' +
      'away, yet the harbour lights soon appeared through dusk, ' +
      'guiding her safely between bobbing buoys toward family ' +
      'waiting on the quay with lanterns, blankets and hot soup.'),
      'write a story about a boat'));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
